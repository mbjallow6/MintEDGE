#!/usr/bin/env python3
"""Verify the dashboard WebSocket endpoint."""

import asyncio
import json

import websockets

URI = "ws://localhost:8000/ws/simulation"


async def test_websocket() -> None:
    print(f"Connecting to {URI}...")

    async with websockets.connect(URI) as websocket:
        message = await websocket.recv()
        data = json.loads(message)
        print(f"Received: {data['type']} - {data['data']['message']}")

        await websocket.send(json.dumps({"type": "ping"}))
        print("Sent ping")

        message = await websocket.recv()
        data = json.loads(message)
        print(f"Received: {data['type']}")

    print("WebSocket test successful.")
    print("To see live data, run: curl -X POST http://localhost:8000/api/demo/stream")


if __name__ == "__main__":
    asyncio.run(test_websocket())
