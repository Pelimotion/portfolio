#!/usr/bin/env python3
"""Teste da zona morta (roadmap 8.3): compara quadros consecutivos do hero rolado em passos de 40 px.
Falha se a diferença ficar abaixo do limiar em mais de 2 passos seguidos.
  python3 -P scripts/qa/dead-zone.py [/tmp/plm-qa/dead] [limiar=0.004]"""
import sys, os
import numpy as np
from PIL import Image

d = sys.argv[1] if len(sys.argv) > 1 else '/tmp/plm-qa/dead'
thr = float(sys.argv[2]) if len(sys.argv) > 2 else 0.004
files = sorted(f for f in os.listdir(d) if f.endswith('.jpg'))
prev, run, worst, dead = None, 0, 0, []
for k, f in enumerate(files):
    a = np.asarray(Image.open(os.path.join(d, f)).convert('L').resize((360, 225)), dtype=np.float32) / 255
    if prev is not None:
        diff = float(np.mean(np.abs(a - prev)))
        run = run + 1 if diff < thr else 0
        if run > 2: dead.append(k / max(1, len(files) - 1))
        worst = max(worst, run)
    prev = a
print({'frames': len(files), 'worstRun': worst, 'pass': worst <= 2, 'deadAtT': [round(t, 3) for t in dead[:15]]})
