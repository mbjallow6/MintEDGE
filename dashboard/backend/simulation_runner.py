"""Run MintEDGE simulations for the dashboard and stream KPI updates."""

import asyncio
import logging
import os
import sys
from pathlib import Path
from typing import Awaitable, Callable, Optional

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

logger = logging.getLogger(__name__)

KPICallback = Callable[[dict], Awaitable[None]]


def _create_mobility_manager(env, mintedge_module, random_routes: bool):
    """Create a mobility manager without the libsumo-closing finalizer.

    MintEDGE's MobilityManager.__del__ calls libsumo.close(). Objects from a
    finished run can be garbage-collected during a later run, which would
    close that run's active libsumo session. The runner closes libsumo
    explicitly when each run ends, so the finalizer is disabled here.

    Args:
        env (Environment): SimPy environment.
        mintedge_module (module): Imported mintedge package.
        random_routes (bool): Use RandomMobilityManager when True.

    Returns:
        MobilityManager: Mobility manager for the simulation.
    """
    base_class = (
        mintedge_module.RandomMobilityManager
        if random_routes
        else mintedge_module.MobilityManager
    )

    class _DashboardMobilityManager(base_class):
        def __del__(self) -> None:
            pass

    return _DashboardMobilityManager(env)


class DashboardSimulationRunner:
    """Run a MintEDGE simulation one simulated second at a time."""

    __slots__ = ["kpi_callback", "is_running", "is_paused"]

    def __init__(self, kpi_callback: Optional[KPICallback] = None) -> None:
        """Initialize the runner.

        Args:
            kpi_callback (Callable | None): Async callback invoked with each
                KPI sample.
        """
        self.kpi_callback = kpi_callback
        self.is_running = False
        self.is_paused = False

    async def run_simulation(
        self,
        simulation_time: int,
        seed: int,
        output_file: str,
    ) -> None:
        """Run a MintEDGE simulation and stream KPI updates.

        Args:
            simulation_time (int): Simulated duration in seconds.
            seed (int): Random seed.
            output_file (str): Path to the CSV results file.
        """
        try:
            import mintedge
            from simpy.core import Environment
        except ImportError as error:
            raise ImportError(
                f"MintEDGE dependencies are not installed: {error}. "
                "Install them with: pip install -r requirements.txt"
            ) from error

        self.is_running = True
        self.is_paused = False

        original_cwd = os.getcwd()
        os.chdir(PROJECT_ROOT)

        try:
            import settings

            sim = mintedge.Simulation(simulation_time, output_file, seed)
            env = Environment()

            # MobilityManager starts libsumo, which create_infrastructure needs.
            mobility_manager = _create_mobility_manager(
                env, mintedge, settings.RANDOM_ROUTES
            )
            infrastructure = sim.create_infrastructure(env)
            orchestrator = mintedge.Orchestrator(
                infrastructure,
                mobility_manager,
                env,
                Path(output_file),
            )

            env.process(mobility_manager.run(env, infrastructure))
            env.process(orchestrator.run(env))

            logger.info(
                "Simulation started (%s seconds, seed %s)", simulation_time, seed
            )

            for until in range(1, simulation_time + 2):
                if not self.is_running:
                    break

                while self.is_paused and self.is_running:
                    await asyncio.sleep(0.1)

                if not self.is_running:
                    break

                env.run(until=until)

                if self.kpi_callback and len(orchestrator.latest_kpis) > 0:
                    await self.kpi_callback(self._extract_kpis(orchestrator.latest_kpis))

                await asyncio.sleep(0.01)

            logger.info("Simulation finished")
        finally:
            self.is_running = False
            self.is_paused = False

            try:
                import libsumo

                libsumo.close()
            except Exception as cleanup_error:
                logger.warning("Could not close libsumo: %s", cleanup_error)

            os.chdir(original_cwd)

    @staticmethod
    def _extract_kpis(kpis: pd.DataFrame) -> dict:
        """Extract the latest KPI row as a dictionary.

        Args:
            kpis (pd.DataFrame): DataFrame containing at least one KPI row.

        Returns:
            dict: Latest KPI values.
        """
        latest = kpis.iloc[-1]
        return {
            "time": float(latest.get("time", 0)),
            "active_users": int(latest.get("active_users", 0)),
            "dynamic_W_servers": float(latest.get("dynamic_W_servers", 0)),
            "idle_W_servers": float(latest.get("idle_W_servers", 0)),
            "W_links": float(latest.get("W_links", 0)),
            "total_requests": int(latest.get("total_requests", 0)),
            "total_rejected": int(latest.get("total_rejected", 0)),
        }

    def stop(self) -> None:
        """Stop the simulation after the current simulated second."""
        self.is_running = False

    def pause(self) -> None:
        """Pause the simulation after the current simulated second."""
        self.is_paused = True

    def resume(self) -> None:
        """Resume a paused simulation."""
        self.is_paused = False
