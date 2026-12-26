"""FastAPI backend for the MintEDGE dashboard."""

import asyncio
import json
import logging
import random
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Literal, Optional, Set

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

if __package__:
    from .simulation_runner import DashboardSimulationRunner
else:
    from simulation_runner import DashboardSimulationRunner

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

API_VERSION = "1.0.0"
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
RESULTS_DIR = (PROJECT_ROOT / "results").resolve()

DEFAULT_SIMULATION_TIME = 3600
DEFAULT_SEED = 42
DEFAULT_OUTPUT_FILE = "results/simulation_output.csv"
DEMO_STREAM_SAMPLES = 60
DEMO_STREAM_INTERVAL_SECONDS = 1.0
WEBSOCKET_IDLE_TIMEOUT_SECONDS = 30.0
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

SimulationStatus = Literal[
    "idle", "running", "paused", "completed", "stopped", "error"
]
ACTIVE_STATUSES = {"running", "paused"}

app = FastAPI(
    title="MintEDGE Dashboard API",
    description="Real-time edge computing simulation visualization",
    version=API_VERSION,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SimulationRequest(BaseModel):
    """Request body for starting a simulation."""

    simulation_time: int = Field(default=DEFAULT_SIMULATION_TIME, gt=0)
    seed: int = DEFAULT_SEED
    output_file: str = DEFAULT_OUTPUT_FILE


@dataclass
class SimulationState:
    """Current state of the simulation controlled by the dashboard."""

    status: SimulationStatus = "idle"
    current_time: float = 0
    total_time: float = 0


class ConnectionManager:
    """Track connected WebSocket clients and broadcast messages to them."""

    def __init__(self) -> None:
        self.active_connections: Set[WebSocket] = set()

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        self.active_connections.add(websocket)
        logger.info(
            "Client connected. Total connections: %s", len(self.active_connections)
        )

    def disconnect(self, websocket: WebSocket) -> None:
        self.active_connections.discard(websocket)
        logger.info(
            "Client disconnected. Total connections: %s",
            len(self.active_connections),
        )

    async def broadcast(self, message: dict) -> None:
        """Send a JSON message to every connected client.

        Args:
            message (dict): Message to send to each client.
        """
        disconnected = set()
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception as error:
                logger.error("Error sending to client: %s", error)
                disconnected.add(connection)

        for connection in disconnected:
            self.disconnect(connection)


manager = ConnectionManager()
simulation_state = SimulationState()
simulation_runner: Optional[DashboardSimulationRunner] = None
simulation_task: Optional[asyncio.Task] = None
demo_stream_active = False


def resolve_output_path(output_file: str) -> Path:
    """Resolve an output path and ensure it stays inside the results folder.

    Args:
        output_file (str): Output path from the request.

    Returns:
        Path: Absolute path inside the results directory.

    Raises:
        HTTPException: If the path is outside the results directory.
    """
    path = Path(output_file)
    if not path.is_absolute():
        path = PROJECT_ROOT / path
    path = path.resolve()

    if path != RESULTS_DIR and RESULTS_DIR not in path.parents:
        raise HTTPException(
            status_code=400,
            detail="output_file must be inside the results directory",
        )

    return path


async def broadcast_status(status: SimulationStatus, message: str) -> None:
    """Broadcast a simulation status change to all clients."""
    await manager.broadcast(
        {"type": "simulation_status", "data": {"status": status, "message": message}}
    )


@app.get("/")
async def root() -> dict:
    return {
        "service": "MintEDGE Dashboard API",
        "status": "running",
        "version": API_VERSION,
        "timestamp": datetime.now().isoformat(),
    }


@app.get("/api/health")
async def health_check() -> dict:
    return {
        "status": "healthy",
        "active_connections": len(manager.active_connections),
        "simulation_status": simulation_state.status,
        "timestamp": datetime.now().isoformat(),
    }


@app.get("/api/simulation/status")
async def get_simulation_status() -> dict:
    progress = (
        simulation_state.current_time / simulation_state.total_time * 100
        if simulation_state.total_time > 0
        else 0
    )
    return {
        "status": simulation_state.status,
        "current_time": simulation_state.current_time,
        "total_time": simulation_state.total_time,
        "progress": progress,
    }


@app.get("/api/simulation/config")
async def get_simulation_config() -> dict:
    """Return the default simulation start parameters."""
    return SimulationRequest().model_dump()


@app.post("/api/simulation/start")
async def start_simulation(config: Optional[SimulationRequest] = None) -> dict:
    """Start a MintEDGE simulation and stream its KPI updates over WebSocket.

    Args:
        config (SimulationRequest | None): Optional start parameters.

    Returns:
        dict: Confirmation with the applied configuration.

    Raises:
        HTTPException: If a simulation or demo stream is already active.
    """
    global simulation_runner, simulation_task

    if simulation_state.status in ACTIVE_STATUSES:
        raise HTTPException(status_code=400, detail="Simulation already running")
    if demo_stream_active:
        raise HTTPException(status_code=400, detail="Demo stream is running")

    request = config or SimulationRequest()
    output_path = resolve_output_path(request.output_file)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    simulation_state.status = "running"
    simulation_state.current_time = 0
    simulation_state.total_time = request.simulation_time

    async def kpi_callback(kpi_data: dict) -> None:
        await manager.broadcast({"type": "kpi_update", "data": kpi_data})
        simulation_state.current_time = kpi_data.get("time", 0)

    runner = DashboardSimulationRunner(kpi_callback=kpi_callback)
    simulation_runner = runner

    async def run_simulation() -> None:
        try:
            await runner.run_simulation(
                request.simulation_time,
                request.seed,
                str(output_path),
            )
            simulation_state.status = "completed"
            await broadcast_status("completed", "Simulation completed")
        except ImportError as error:
            logger.error("Missing dependencies: %s", error)
            simulation_state.status = "error"
            await broadcast_status("error", str(error))
        except Exception as error:
            logger.error("Simulation error: %s", error)
            simulation_state.status = "error"
            await broadcast_status("error", f"Simulation error: {error}")

    simulation_task = asyncio.create_task(run_simulation())

    await broadcast_status("running", "Simulation started")

    return {
        "status": "success",
        "message": "Simulation started",
        "simulation_id": datetime.now().strftime("%Y%m%d_%H%M%S"),
        "config": {
            "simulation_time": request.simulation_time,
            "seed": request.seed,
            "output_file": str(output_path),
        },
    }


@app.post("/api/simulation/stop")
async def stop_simulation() -> dict:
    """Stop the running simulation."""
    if simulation_state.status not in ACTIVE_STATUSES:
        raise HTTPException(status_code=400, detail="No simulation running")

    if simulation_runner:
        simulation_runner.stop()

    if simulation_task and not simulation_task.done():
        simulation_task.cancel()
        try:
            await simulation_task
        except asyncio.CancelledError:
            pass

    simulation_state.status = "idle"
    logger.info("Simulation stopped")
    await broadcast_status("stopped", "Simulation stopped")
    return {"status": "success", "message": "Simulation stopped"}


@app.post("/api/simulation/pause")
async def pause_simulation() -> dict:
    """Pause the running simulation."""
    if simulation_state.status != "running":
        raise HTTPException(status_code=400, detail="No simulation running")

    if simulation_runner:
        simulation_runner.pause()

    simulation_state.status = "paused"
    logger.info("Simulation paused")
    await broadcast_status("paused", "Simulation paused")
    return {"status": "success", "message": "Simulation paused"}


@app.post("/api/simulation/resume")
async def resume_simulation() -> dict:
    """Resume a paused simulation."""
    if simulation_state.status != "paused":
        raise HTTPException(status_code=400, detail="Simulation not paused")

    if simulation_runner:
        simulation_runner.resume()

    simulation_state.status = "running"
    logger.info("Simulation resumed")
    await broadcast_status("running", "Simulation resumed")
    return {"status": "success", "message": "Simulation resumed"}


@app.websocket("/ws/simulation")
async def websocket_endpoint(websocket: WebSocket) -> None:
    """WebSocket endpoint for real-time simulation data."""
    await manager.connect(websocket)

    try:
        await websocket.send_json(
            {
                "type": "connection",
                "data": {
                    "status": "connected",
                    "message": "Connected to MintEDGE Dashboard",
                    "timestamp": datetime.now().isoformat(),
                },
            }
        )

        while True:
            try:
                data = await asyncio.wait_for(
                    websocket.receive_text(),
                    timeout=WEBSOCKET_IDLE_TIMEOUT_SECONDS,
                )
            except asyncio.TimeoutError:
                try:
                    await websocket.send_json(
                        {"type": "keepalive", "timestamp": datetime.now().isoformat()}
                    )
                except Exception:
                    break
                continue

            try:
                message = json.loads(data)
            except json.JSONDecodeError:
                logger.warning("Invalid JSON received: %s", data)
                continue

            if isinstance(message, dict) and message.get("type") == "ping":
                await websocket.send_json(
                    {"type": "pong", "timestamp": datetime.now().isoformat()}
                )

    except WebSocketDisconnect:
        logger.info("Client disconnected normally")
    except Exception as error:
        logger.error("WebSocket error: %s", error)
    finally:
        manager.disconnect(websocket)


@app.post("/api/demo/stream")
async def demo_stream() -> dict:
    """Stream 60 seconds of generated KPI samples.

    Raises:
        HTTPException: If a simulation or another demo stream is active.
    """
    global demo_stream_active

    if simulation_state.status in ACTIVE_STATUSES:
        raise HTTPException(status_code=400, detail="A simulation is running")
    if demo_stream_active:
        raise HTTPException(status_code=400, detail="Demo stream is already running")

    demo_stream_active = True
    try:
        for index in range(DEMO_STREAM_SAMPLES):
            kpi_data = {
                "type": "kpi_update",
                "data": {
                    "timestamp": index,
                    "time": index,
                    "active_users": random.randint(50, 150),
                    "dynamic_W_servers": random.uniform(5000, 15000),
                    "idle_W_servers": random.uniform(2000, 5000),
                    "W_links": random.uniform(1000, 3000),
                    "total_requests": random.randint(100, 500),
                    "total_rejected": random.randint(0, 50),
                },
            }

            await manager.broadcast(kpi_data)
            await asyncio.sleep(DEMO_STREAM_INTERVAL_SECONDS)
    finally:
        demo_stream_active = False

    return {"status": "success", "message": "Demo stream completed"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True, log_level="info")
