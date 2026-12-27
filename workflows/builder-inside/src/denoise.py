"""denoise.py <in.wav> <out.wav> <model folder>: MossFormer2 speech enhancement (48 kHz mono), on Apple silicon through mlx-audio.
Run by audio.mjs with: uv run --with mlx-audio==0.6.13"""
import sys
import random
import mlx.core as mx
import numpy as np
from mlx_audio.sts.models.mossformer2_se import MossFormer2SEModel, save_audio
src, dst, model = sys.argv[1:4]
# on the processor, with fixed seeds: the same voice in, the same voice out. The graphics chip is four times quicker and rounds a few samples differently each time
mx.set_default_device(mx.cpu); random.seed(0); np.random.seed(0); mx.random.seed(0)
save_audio(MossFormer2SEModel.from_pretrained(model).enhance(src, chunked=True), dst, 48000)
