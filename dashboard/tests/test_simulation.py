#!/usr/bin/env python3
"""Run a short MintEDGE simulation as a smoke test."""

import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT))

import mintedge

SIMULATION_TIME = 60
OUTPUT_FILE = "test_output.csv"
SEED = 42


def main() -> None:
    """Run a short simulation from the project root."""
    os.chdir(PROJECT_ROOT)
    print(f"Running a {SIMULATION_TIME}-second MintEDGE simulation...")
    sim = mintedge.Simulation(
        simulation_time=SIMULATION_TIME,
        output_file=OUTPUT_FILE,
        seed=SEED,
    )
    sim.run()
    print(f"Simulation completed. Results are saved to {OUTPUT_FILE}.")


if __name__ == "__main__":
    main()
