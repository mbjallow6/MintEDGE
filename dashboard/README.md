# MintEDGE Dashboard

Local web interface for observing MintEDGE simulations in real time. A FastAPI backend drives a simulation one simulated second at a time and streams key metrics over WebSocket; a React frontend displays summary cards and charts.

## Requirements

- Linux with a working MintEDGE installation (see the root [README](../README.md) for Python, SUMO, and dependencies)
- Node.js 20.19+ or 22.12+ and npm

## Running locally

Run the backend and frontend from two terminals.

Backend:

```bash
source .venv/bin/activate
cd dashboard/backend
python main.py
```

The API listens on `http://localhost:8000`; interactive documentation is at `http://localhost:8000/docs`.

Frontend:

```bash
cd dashboard/frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The frontend connects to `ws://localhost:8000/ws/simulation` by default.

## Usage

- **Demo Stream (60s)** sends generated KPI samples without running the simulator.
- **Start Simulation (60s)** runs MintEDGE for 60 simulated seconds with seed 42 and streams each KPI sample as it is produced.
- **Stop** stops the running simulation.
- **Reset** reloads the page.

Simulation results are written to `results/simulation_output.csv` in the repository root. The first real run may download map data from OpenStreetMap; MintEDGE caches it in `maps/` (see the root README).

## Configuration

The backend accepts these fields when starting a simulation:

| Field | Default | Description |
| --- | --- | --- |
| `simulation_time` | `3600` | Simulated duration in seconds |
| `seed` | `42` | Random seed |
| `output_file` | `results/simulation_output.csv` | Output CSV path, must be inside `results/` |

The frontend reads `VITE_API_URL` and `VITE_WS_URL` from `dashboard/frontend/.env.development`.

```bash
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000/ws/simulation
```

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/` | Service status |
| GET | `/api/health` | Health status and WebSocket connection count |
| GET | `/api/simulation/status` | Simulation status and progress |
| GET | `/api/simulation/config` | Default simulation start parameters |
| POST | `/api/simulation/start` | Start a simulation |
| POST | `/api/simulation/stop` | Stop the running simulation |
| POST | `/api/simulation/pause` | Pause the running simulation |
| POST | `/api/simulation/resume` | Resume a paused simulation |
| POST | `/api/demo/stream` | Stream 60 seconds of generated KPI data |
| WS | `/ws/simulation` | KPI and status stream |

Example:

```bash
curl -X POST http://localhost:8000/api/simulation/start \
  -H "Content-Type: application/json" \
  -d '{"simulation_time": 60, "seed": 42}'
```

### WebSocket messages

Server to client:

- `connection`: sent when the client connects. `data.status` is `connected`.
- `kpi_update`: one sample with `time`, `active_users`, `dynamic_W_servers`, `idle_W_servers`, `W_links`, `total_requests`, `total_rejected`.
- `simulation_status`: status changes (`running`, `paused`, `stopped`, `completed`, `error`).
- `keepalive`: sent every 30 seconds while the client is idle.

Client to server:

```json
{"type": "ping"}
```

The server responds with `{"type": "pong"}`.

## Tests

Run these from the repository root with the project virtual environment active:

```bash
source .venv/bin/activate
python dashboard/tests/test_simulation.py
python dashboard/tests/test_dashboard_integration.py
```

With the backend running, verify the WebSocket endpoint:

```bash
python dashboard/tests/test_websocket.py
```

`scripts/test-dashboard.sh` checks that both local services are up and streams demo data. `scripts/start-dashboard.sh` starts the backend and frontend with Docker Compose.

## Layout

```text
dashboard/
├── backend/
│   ├── main.py               # FastAPI app, REST endpoints, WebSocket
│   ├── simulation_runner.py  # Runs MintEDGE and emits KPI updates
│   └── requirements.txt
├── frontend/
│   ├── src/components/       # Header, connection status, controls, charts
│   ├── src/hooks/            # WebSocket hook
│   ├── src/store/            # Dashboard state
│   ├── src/api.ts            # Backend URL and error helper
│   └── package.json
└── tests/                    # Simulation, runner and WebSocket checks
```
