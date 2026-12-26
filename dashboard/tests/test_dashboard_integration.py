#!/usr/bin/env python3
"""Verify that the dashboard simulation runner can stream KPI updates."""

import asyncio
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT))

from dashboard.backend.simulation_runner import DashboardSimulationRunner

SIMULATION_TIME = 60
SEED = 42


async def test_simulation() -> None:
    print("Testing MintEDGE simulation runner...")

    kpi_count = 0

    async def kpi_callback(kpi_data: dict) -> None:
        nonlocal kpi_count
        kpi_count += 1
        if kpi_count % 10 == 0:
            print(
                f"KPI update #{kpi_count}: time={kpi_data.get('time', 0)}s, "
                f"users={kpi_data.get('active_users', 0)}, "
                f"power={kpi_data.get('dynamic_W_servers', 0):.0f}W"
            )

    runner = DashboardSimulationRunner(kpi_callback=kpi_callback)

    try:
        await runner.run_simulation(
            simulation_time=SIMULATION_TIME,
            seed=SEED,
            output_file=str(PROJECT_ROOT / "results" / "test_dashboard.csv"),
        )
        print(f"Simulation completed. Received {kpi_count} KPI updates.")
    except Exception as error:
        print(f"Error: {error}")
        raise


if __name__ == "__main__":
    asyncio.run(test_simulation())
