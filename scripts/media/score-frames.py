"""Pontua quadros candidatos a capa e monta a prancha top 12 (uso: score-frames.py <dir> <aspect> <slug>).
nitidez = variância do Laplaciano · exposição = % > 250 e % < 5 · cor = colorfulness (Hasler & Süsstrunk)
repetição = penaliza quadro quase igual a um já escolhido."""
import sys, os, glob, json
import numpy as np
from PIL import Image, ImageDraw

d, aspect, slug = sys.argv[1], sys.argv[2], sys.argv[3]
files = sorted(glob.glob(os.path.join(d, 'f', '*.jpg')))
rows = []
for f in files:
    im = Image.open(f).convert('RGB')
    a = np.asarray(im, dtype=np.float32)
    g = a @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    lap = g[1:-1, 1:-1] * -4 + g[:-2, 1:-1] + g[2:, 1:-1] + g[1:-1, :-2] + g[1:-1, 2:]
    sharp = float(lap.var())
    hi = float((g > 250).mean()); lo = float((g < 5).mean())
    rg = a[..., 0] - a[..., 1]; yb = 0.5 * (a[..., 0] + a[..., 1]) - a[..., 2]
    color = float(np.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + yb.mean() ** 2))
    contrast = float(g.std())
    small = np.asarray(im.resize((16, 16)).convert('L'), dtype=np.float32)
    t = float(os.path.basename(f)[1:-4])
    rows.append(dict(f=f, t=t, sharp=sharp, hi=hi, lo=lo, color=color, contrast=contrast, sig=small))

if not rows:
    sys.exit('sem quadros')
def norm(k):
    v = np.array([r[k] for r in rows]); v = np.log1p(v) if k == 'sharp' else v
    lo, hi = np.percentile(v, 5), np.percentile(v, 95)
    for r, x in zip(rows, v): r[k + '_n'] = float(np.clip((x - lo) / (hi - lo + 1e-9), 0, 1))
for k in ('sharp', 'color', 'contrast'): norm(k)
for r in rows:
    expo = max(0.0, r['hi'] - 0.15) * 3 + max(0.0, r['lo'] - 0.35) * 2
    r['score'] = 0.5 * r['sharp_n'] + 0.25 * r['color_n'] + 0.25 * r['contrast_n'] - expo

ranked = sorted(rows, key=lambda r: -r['score'])
picked = []
for r in ranked:
    if any(np.abs(r['sig'] - p['sig']).mean() < 10 or abs(r['t'] - p['t']) < 1.0 for p in picked):
        continue
    picked.append(r)
    if len(picked) == 12: break
picked.sort(key=lambda r: r['t'])

tw, th = (320, 180) if aspect == '16:9' else (180, 320)
cols = 4 if aspect == '16:9' else 6
rws = (len(picked) + cols - 1) // cols
sheet = Image.new('RGB', (cols * tw, rws * (th + 22)), (17, 17, 17))
dr = ImageDraw.Draw(sheet)
for i, r in enumerate(picked):
    x, y = (i % cols) * tw, (i // cols) * (th + 22)
    sheet.paste(Image.open(r['f']).convert('RGB').resize((tw, th)), (x, y))
    dr.text((x + 4, y + th + 4), f"#{i+1}  {r['t']:.2f}s  s{r['score']:.2f}", fill=(220, 220, 220))
sheet.save(os.path.join(d, 'sheet.jpg'), quality=85)
json.dump([{k: v for k, v in r.items() if k != 'sig'} for r in picked], open(os.path.join(d, 'top.json'), 'w'), indent=1)
