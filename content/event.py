"""The event's confirmed facts (content/event.json), for the Python scripts: from event import EVENT (with content/ on sys.path)."""
import json
from pathlib import Path

EVENT = json.loads((Path(__file__).with_name("event.json")).read_text(encoding="utf-8"))
