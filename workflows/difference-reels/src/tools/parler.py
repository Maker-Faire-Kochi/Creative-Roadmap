# Indic Parler-TTS (AI4Bharat, Apache 2.0: huggingface.co/ai4bharat/indic-parler-tts) for the difference reels.
# Voices a batch of lines in one model load. usage: python parler.py jobs.json
#   jobs.json: [{ "text": "...", "description": "Anjali speaks with ...", "out": "/abs/raw.wav", "seed": 0 }, ...]
# Run with the cache venv's python (src/voice.mjs finds it): parler-tts, torch, soundfile from PyPI.
import json
import os
import sys

import soundfile as sf
import torch
from parler_tts import ParlerTTSForConditionalGeneration
from transformers import AutoTokenizer

MODEL = "ai4bharat/indic-parler-tts"
jobs = [j for j in json.load(open(sys.argv[1], encoding="utf-8")) if not os.path.exists(j["out"])]
if not jobs:
    sys.exit(0)
device = os.environ.get("MFK_PARLER_DEVICE") or ("mps" if torch.backends.mps.is_available() else "cpu")
model = ParlerTTSForConditionalGeneration.from_pretrained(MODEL).to(device)
tok = AutoTokenizer.from_pretrained(MODEL)
desc_tok = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path)
for i, j in enumerate(jobs, 1):
    torch.manual_seed(j.get("seed", 0))
    d = desc_tok(j["description"], return_tensors="pt").to(device)
    p = tok(j["text"], return_tensors="pt").to(device)
    audio = model.generate(input_ids=d.input_ids, attention_mask=d.attention_mask,
                           prompt_input_ids=p.input_ids, prompt_attention_mask=p.attention_mask)
    sf.write(j["out"], audio.cpu().float().numpy().squeeze(), model.config.sampling_rate)
    print(f"parler {i}/{len(jobs)} {os.path.basename(j['out'])}", flush=True)
