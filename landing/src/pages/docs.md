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

The library is not on PyPI yet, so `pip install praxis-device` does not work.

The library and Praxis need the same version. Update Praxis first, and then the library.

## Send your first values

Save this program as `main.py`. It simulates a tank pressure and a valve, so you can run it without hardware.

```python
import logging
import math
import time

from praxis_device import Device

logging.basicConfig(level=logging.INFO)

with Device(2000000001) as device:
    device.create_channel("tank_pressure", unit="bar", data_type=float)
    device.create_channel("fill_valve_state", data_type=bool)

    while True:
        device.push(
            {
                "tank_pressure": 4 + 0.5 * math.sin(time.monotonic()),
                "fill_valve_state": True,
            }
        )
        time.sleep(0.05)
```

Run it with `uv run main.py`, or with `python main.py` if you use pip. The terminal prints `Connected`. In Praxis, open Channels on the left to see both channels with their live values. Press Ctrl+C to stop the program.

The number `2000000001` is the device ID. It has 10 digits and does not start with 0. Pick any number that no other device uses. Praxis adds the device when it connects for the first time.

The shorter examples on this page belong inside the `with` block.

### Connect to another computer

Without a second argument, `Device` connects to Praxis on the same computer. To connect to another one, take the address that you open in the browser and add `/api/v1/ws/ingest`:

```python
with Device(2000000001, "wss://praxis.example.com/api/v1/ws/ingest") as device:
    ...
```

Use `wss://` if the address in the browser starts with `https://`, and `ws://` if it starts with `http://`. `ws://` sends the API key without encryption, so use it only on a network that you trust.

### Check the connection before a test

`Device` connects in the background, and your program continues without a connection. To stop a test from starting without Praxis, wait for the connection first:

```python
device.wait_until_connected(timeout=10)
```

This raises `ConnectionError` with the reason if there is no connection after 10 seconds. During the test, `device.is_connected` tells you whether the connection is up, and `device.last_error` has the last problem as a text.

## Channels

A channel is one named value that changes over time. Create each channel once, before you push to it. A second channel with the same name raises `ValueError`. Channel names are shared by all devices, and only one connected device can send a channel at a time.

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

A data acquisition card measures on its own and returns many readings at once. Send them with `push_batch`, and pass the time of each reading in Unix nanoseconds:

```python
PERIOD_NS = 1_000_000  # The card measures 1000 times per second.

start_ns = time.time_ns()  # Read this when the card starts to measure.
while True:
    pressures = card.read(100)
    end_ns = start_ns + len(pressures) * PERIOD_NS
    times = range(start_ns, end_ns, PERIOD_NS)
    device.push_batch({"tank_pressure": pressures}, timestamps_ns=times)
    start_ns = end_ns
```

- A batch can have several channels. Each one needs one value for every time.
- The times go from old to new and are at least 1 microsecond apart.
- Convert a NumPy array with `.tolist()` first.
- The clock of the card drifts away from the clock of the computer. Praxis raises an alert when the times that you send are off by 1 second.

For a single reading with its own time, use `push` with `timestamp_ns`.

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

A command lets an operator call a function in your program. Create it with the type of value that it takes:

```python
import threading
import time

from praxis_device import Device

lock = threading.Lock()
valve_open = False


def set_valve(is_open: bool) -> None:
    global valve_open
    with lock:
        valve_open = is_open  # Move the real valve here.


with Device(2000000001) as device:
    device.create_channel("fill_valve_state", data_type=bool)
    device.create_command("fill_valve_cmd", data_type=bool, handler=set_valve)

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
- Several devices can create the same command, such as `abort_cmd`. Praxis sends it to all of them at once. If one of them is not connected, the others still run it, and Praxis reports the command as failed. Archive a device that you no longer use.

Every new command has normal priority. To change it, right-click the command in Channels and choose Edit.

## When the connection drops

The library connects again by itself, once per second. It keeps the values that Praxis has not stored yet and sends them after it reconnects, with their original times.

### Put the hardware in a safe state

Nobody can send a command while the connection is down. Pass a function that makes the hardware safe:

```python
with Device(2000000001, on_connection_lost=close_all_valves) as device:
    ...
```

- The library calls the function when the connection drops and when your program ends. It connects again after the function has returned.
- Commands that have not started are discarded. If a command is still running, the library calls the function again when that command ends, because the command may have moved a valve.
- The library does not call the function if it never connected. Start with the hardware in a safe state.
- If the network fails silently, it can take 10 seconds until the library notices. Use a local watchdog when that is too long.
- Nothing runs when the process is killed or the computer loses power. Use valves that return to a safe position by themselves.

### Keep values after a crash

Unsent values wait in memory, up to 100 MB. That is about 9 hours of the first example. A crash loses them. Pass a folder to keep them in a file instead, up to 1 GB:

```python
with Device(2000000001, buffer_folder="buffer") as device:
    ...
```

After a crash, start the program again with the same device ID, and the library sends the rest. A power cut can still lose the last moments. You can also set the folder with the environment variable `PRAXIS_BUFFER_FOLDER`.

Only one program at a time can use the file of a device. When the memory or the file is full, the library drops the oldest values.

## End your program

At the end of the `with` block, the library waits until Praxis has stored everything, for up to 5 seconds. Then it disconnects and calls `on_connection_lost`. This also happens after an error and after Ctrl+C. If a valve has to close sooner, close it yourself before the block ends.

If you cannot use `with`, call `device.close()` at the end.

`docker stop` and systemd end a Python program without any of this. Add this line at the start of your program, and import `signal` and `sys`:

```python
signal.signal(signal.SIGTERM, lambda *_: sys.exit())
```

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
| `The API does not accept the API key` | The key is missing or wrong. Set `PRAXIS_API_KEY` in the same terminal, or create a new key. |
| `Not connected`, with a refused connection | Praxis is not running, or the address is wrong. |
| `device … is sending this channel already` | Another connected device uses this channel name. Rename one of the channels. |
| `another program may be using it` | A program with the same device ID already uses the buffer folder. Stop it, or use another device ID. |
| `The API has been unavailable for too long` | The library is dropping the oldest values. Bring Praxis back. |

If the last values are missing, check that your program uses `with` or calls `device.close()`. Without them, a program that ends loses the values that are still on their way.
