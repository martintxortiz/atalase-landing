---
layout: ../layouts/Docs.astro
title: Connect a device
description: Install the Praxis device library for Python, send telemetry from your hardware, raise alerts and receive commands.
---

The device library connects your hardware to Praxis. You write a Python program that reads your sensors, and the library sends the values. Praxis stores every value, shows it live in the browser, and sends commands back to your program.

Praxis must not be your only safety system. Use a hardware stop that works when every computer is off.

## Before you start

You need [Python 3.13](https://www.python.org/downloads/) or newer, and a running Praxis. If your team already has one, continue with the API key.

To run Praxis on your own computer, install [Docker](https://docs.docker.com/get-started/get-docker/) and Git, and then:

1. Download Praxis and copy the settings file.

   ```sh
   git clone https://github.com/martintxortiz/praxis.git
   cd praxis
   cp .env.example .env
   ```

2. Open `.env` and set `POSTGRES_PASSWORD` to a password of your choice.

3. Start Praxis. The first start builds everything and takes several minutes.

   ```sh
   docker compose -f docker-compose.yml -f docker-compose.local.yml up --build -d
   ```

4. Open [localhost:3000](http://localhost:3000) and log in as `admin` with the password `admin`.

### Create an API key

A device needs an API key to connect. One key works for any number of devices, so you need one for each computer and not one for each device.

1. Log in as `admin` and click Settings at the bottom left.
2. Open API keys and click Create API key.
3. Name the key after the computer, such as `Stand PC`.
4. Copy the key. Praxis shows it only once.

Set the key as `PRAXIS_API_KEY` in the terminal that will run your program. On Linux and macOS:

```sh
export PRAXIS_API_KEY="praxis_..."
```

In PowerShell on Windows:

```powershell
$env:PRAXIS_API_KEY = "praxis_..."
```

## Install the library

Create a project with [uv](https://docs.astral.sh/uv/) and add the library from GitHub:

```sh
uv init --bare --python 3.13 stand
cd stand
uv add "git+https://github.com/martintxortiz/praxis#subdirectory=device"
```

If you use pip, run this in a virtual environment:

```sh
pip install "git+https://github.com/martintxortiz/praxis#subdirectory=device"
```

Do not run `pip install device`. That installs an unrelated package with the same name.

## Send your first values

Save this program as `main.py`. It simulates a tank pressure and a valve, so you can run it without hardware.

```python
import logging
import math
import time

from device import Device

logging.basicConfig(level=logging.INFO)

device = Device(2000000001)
device.create_channel("tank_pressure", unit="bar", type=float)
device.create_channel("fill_valve_state", type=bool)

while True:
    device.push(
        {
            "tank_pressure": 4 + 0.5 * math.sin(time.monotonic()),
            "fill_valve_state": True,
        }
    )
    time.sleep(0.05)
```

Run it with `uv run main.py`, or with `python main.py` if you use pip. The terminal prints `Connected`. In Praxis, open Channels on the left to see both channels with their live values.

The number `2000000001` is the device ID. It has 10 digits and does not start with 0. Pick any number that no other device uses. Praxis adds the device when it connects for the first time.

### Connect to another computer

Without a second argument, `Device` connects to Praxis on the same computer. To connect to another one, take the address that you open in the browser and add `/api/v1/ws/ingest`:

```python
device = Device(2000000001, "wss://praxis.example.com/api/v1/ws/ingest")
```

Use `wss://` if the address in the browser starts with `https://`, and `ws://` if it starts with `http://`. `ws://` sends the API key without encryption, so use it only on a network that you trust.

## Channels

A channel is one named value that changes over time. Create each channel once, before you push to it. Channel names are shared by all devices, and only one connected device can send a channel at a time.

| Type | Python values | Example |
| --- | --- | --- |
| `float` | `float` and `int` | A pressure |
| `int` | `int` | A cycle count |
| `bool` | `True` and `False` | A valve position |
| `str` | `str` | The phase of a test |

`push` takes any number of channels, so slow sensors do not need a value every time. It checks the values, returns immediately and never waits for the network. You can call it from several threads.

Push `None` when a sensor has no valid reading. The library also turns `nan` and `inf` into `None`. Praxis shows `--` for these.

```python
device.push({"tank_pressure": None})
```

`push` raises `ValueError` for a channel that does not exist and `TypeError` for a value of the wrong type.

### Use the time of the hardware

`push` stamps the values with the clock of your computer. That is right when you read a sensor once per loop.

A data acquisition card measures on its own and returns many readings at once. Pass `timestamp_ns` with the time of each reading, in Unix nanoseconds:

```python
PERIOD_NS = 1_000_000  # The card measures 1000 times per second.

start_ns = time.time_ns()  # Read this when the card starts to measure.
count = 0
while True:
    for pressure in card.read(100):
        time_ns = start_ns + count * PERIOD_NS
        device.push({"tank_pressure": pressure}, timestamp_ns=time_ns)
        count += 1
```

- Push the readings of a channel from old to new. Praxis shows the one that arrived last as the live value.
- Praxis stores whole microseconds, with one value per channel in each microsecond.
- The clock of the card drifts away from the clock of the computer. Praxis raises an alert when the times that you send are off by 1 second.

## Events and alerts

An event is a `bool` channel with a text. It starts when you push `True` and ends when you push `False`. Praxis shows it in the event bar and records both times.

```python
device.create_event(
    "tank_overpressure",
    system="Propulsion",
    level="critical",
    text="The tank pressure is above 40 bar",
)

too_high = False
while True:
    pressure = read_pressure()
    too_high = pressure > (38 if too_high else 40)
    device.push({"tank_pressure": pressure, "tank_overpressure": too_high})
    time.sleep(0.05)
```

This event starts above 40 bar and ends at 38 bar. The gap keeps sensor noise around 40 bar from starting a new event with every reading.

- `level` is `"info"`, `"warning"` or `"critical"`. Praxis treats the last two as alerts.
- `system` is the tab of the event bar that shows the event. Several devices can use the same one.
- Push `None` when you cannot tell. The event then stays as it is.

## Commands

A command lets an operator call a function in your program. Register it with the type of value that it takes:

```python
import threading
import time

from device import Device

lock = threading.Lock()
valve_open = False


def set_valve(is_open: bool) -> None:
    global valve_open
    with lock:
        valve_open = is_open  # Move the real valve here.


device = Device(2000000001)
device.create_channel("fill_valve_state", type=bool)
device.register_command("fill_valve_cmd", type=bool, handler=set_valve)

while True:
    with lock:
        state = valve_open
    device.push({"fill_valve_state": state})
    time.sleep(0.05)
```

The command appears in Channels. Right-click it and choose Send command to test it. It succeeds when the function returns. It fails when the function raises an exception, and Praxis shows the text of the exception to the operator.

A command that succeeded only proves that your function returned. Push a channel with the position that you measure on the hardware. When you name the command `fill_valve_cmd` and the channel `fill_valve_state`, Praxis shows them together.

### When commands run

- Commands run on threads of their own, beside your loop. Use a lock for everything that both of them change.
- Normal and high commands run one at a time, high ones first. A long function delays the others.
- Critical commands have a separate thread, so an abort does not wait for a slow command. It does not stop that command either. Check for the abort in your long functions.
- A command that cannot start within 3 seconds never runs. Praxis reports it as failed.
- After 5 seconds without an answer, Praxis reports the outcome as unknown. Your function may still be running.
- Several devices can register the same command, such as `abort_cmd`. Praxis sends it to all of them at once.

Every new command has normal priority. To change it, right-click the command in Channels and choose Edit.

## When the connection drops

The library connects again by itself, once per second. It keeps the values that Praxis has not stored yet and sends them after it reconnects, with their original times.

It keeps the last 100,000 pushes. That is 83 minutes at 20 pushes per second, and 100 seconds at 1000 per second. After that it drops the oldest ones. The values are only in memory, so they are lost when your program ends.

### Put the hardware in a safe state

Nobody can send a command while the connection is down. Pass a function that makes the hardware safe:

```python
device = Device(2000000001, on_connection_lost=close_all_valves)

try:
    run(device)
finally:
    close_all_valves()
```

- The library calls `on_connection_lost` after a connection drops, and connects again when the function has returned. Queued commands are discarded.
- It does not call the function before the first connection. Start with the hardware in a safe state.
- If the network fails silently, it can take 10 seconds until the library notices. Use a local watchdog when that is too long.
- It does not call the function when your own program ends. The `finally` block covers an error and Ctrl+C.
- Neither one runs when the computer loses power. Use valves that return to a safe position by themselves.

## Limits

| What | Limit |
| --- | --- |
| Channel and command names | 128 letters, digits and underscores |
| Unit | 32 characters |
| `str` value | 1024 characters |
| `int` value | Less than 2<sup>53</sup>, positive or negative |
| Event system | 32 characters |
| Event text | 200 characters |

## Fix a problem

The library reports problems with the `logging` module of Python. Keep the `logging.basicConfig` line in your program to see them.

| Message | What to do |
| --- | --- |
| `HTTP 401` | The API key is missing or wrong. Set `PRAXIS_API_KEY` in the same terminal, or create a new key. |
| `Not connected`, with a refused connection | Praxis is not running, or the address is wrong. |
| `device … is sending this channel already` | Another connected device uses this channel name. Rename one of the channels. |
| `The API has been unavailable for too long` | The library is dropping the oldest values. Bring Praxis back. |

If nothing arrives and there is no message, check that your program keeps running. A program that pushes once and ends right away does not have time to send the value.
