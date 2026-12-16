"""Traços de caneta do símbolo PLM (o gesto), para o trim path do Compasso no hero.
Rasteriza MARK_D (assets/js/mark.js) -> afina (Zhang-Suen) -> corta o esqueleto nas junções -> em cada junção
emenda os dois ramos de continuação mais reta (o terceiro termina ali: o traço encostou nele mesmo) ->
encadeia em traços, da esquerda para a direita -> suaviza -> reamostra por comprimento de arco.
Mede a meia espessura local (distância ao contorno) e valida reconstruindo os tubos (IoU contra o símbolo).
Saída: assets/js/film/mark-centerline.js (coordenadas normalizadas como targets.js: largura = 1, centro = 0, y para cima)
e /tmp/plm-mark/compare.png.  Só numpy + Pillow (roda na máquina; não entra no build).
  python3 -P scripts/media/mark-centerline.py
"""
import os, re, math
from collections import deque
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SRC = open(os.path.join(ROOT, 'assets/js/mark.js'), encoding='utf-8').read()
D = re.search(r"MARK_D = '([^']+)'", SRC).group(1)
MX, MY, MW, MH = [float(v) for v in re.search(r'MARK = \{ x: ([\d.]+), y: ([\d.]+), w: ([\d.]+), h: ([\d.]+) \}', SRC).groups()]
OUT = '/tmp/plm-mark'; os.makedirs(OUT, exist_ok=True)
SC = 3.0          # px de raster por unidade do path
N = 480           # pontos da linha de centro

# ── contorno (M/L/C absolutos) achatado ──
tok = re.findall(r'[MCLZ]|-?\d*\.?\d+', D, re.I)
pts, i, cmd, px, py = [], 0, 'M', 0.0, 0.0
def num():
    global i
    v = float(tok[i]); i += 1; return v
while i < len(tok):
    if re.match(r'[A-Za-z]', tok[i]):
        cmd = tok[i].upper(); i += 1
        if cmd == 'Z': continue
    if cmd == 'M': px, py = num(), num(); pts.append((px, py)); cmd = 'L'
    elif cmd == 'L': px, py = num(), num(); pts.append((px, py))
    elif cmd == 'C':
        x1, y1, x2, y2, x3, y3 = [num() for _ in range(6)]
        for k in range(1, 25):
            t = k / 24; u = 1 - t
            pts.append((u*u*u*px + 3*u*u*t*x1 + 3*u*t*t*x2 + t*t*t*x3, u*u*u*py + 3*u*u*t*y1 + 3*u*t*t*y2 + t*t*t*y3))
        px, py = x3, y3
    else: i += 1
outline = np.array(pts)

PAD = 10
W, H = int((MW + 2 * PAD) * SC), int((MH + 2 * PAD) * SC)
toR = lambda p: ((p[0] - MX + PAD) * SC, (p[1] - MY + PAD) * SC)
im = Image.new('L', (W, H), 0)
ImageDraw.Draw(im).polygon([toR(p) for p in pts], fill=255)
mask = np.asarray(im) > 127

def thin(m):
    m = np.pad(m.astype(np.uint8), 1)
    while True:
        changed = False
        for step in (0, 1):
            P2 = m[:-2, 1:-1]; P3 = m[:-2, 2:]; P4 = m[1:-1, 2:]; P5 = m[2:, 2:]
            P6 = m[2:, 1:-1]; P7 = m[2:, :-2]; P8 = m[1:-1, :-2]; P9 = m[:-2, :-2]
            seq = [P2, P3, P4, P5, P6, P7, P8, P9, P2]
            B = sum(seq[:8])
            A = sum(((seq[k] == 0) & (seq[k + 1] == 1)).astype(np.uint8) for k in range(8))
            c = m[1:-1, 1:-1] == 1
            if step == 0: cond = c & (B >= 2) & (B <= 6) & (A == 1) & (P2 * P4 * P6 == 0) & (P4 * P6 * P8 == 0)
            else: cond = c & (B >= 2) & (B <= 6) & (A == 1) & (P2 * P4 * P8 == 0) & (P2 * P6 * P8 == 0)
            if cond.any(): m[1:-1, 1:-1][cond] = 0; changed = True
        if not changed: return m[1:-1, 1:-1].astype(bool)

sk = thin(mask)
N8 = [(-1, 0), (0, 1), (1, 0), (0, -1), (-1, -1), (-1, 1), (1, 1), (1, -1)]
q = np.pad(sk.astype(np.uint8), 1)
ring = [q[:-2, 1:-1], q[:-2, 2:], q[1:-1, 2:], q[2:, 2:], q[2:, 1:-1], q[2:, :-2], q[1:-1, :-2], q[:-2, :-2]]
A = sum(((ring[k] == 0) & (ring[(k + 1) % 8] == 1)).astype(np.uint8) for k in range(8))
jp = list(zip(*np.nonzero(sk & (A >= 3))))
# junções próximas viram uma só
J = []
for y, x in jp:
    for c in J:
        if math.hypot(c[0] - y, c[1] - x) < 8 * SC / 3: c[2].append((y, x)); break
    else: J.append([y, x, [(y, x)]])
J = [(float(np.mean([p[0] for p in c[2]])), float(np.mean([p[1] for p in c[2]]))) for c in J]
R0 = 4
cut = sk.copy()
for jy, jx in J: cut[max(0, int(jy) - R0):int(jy) + R0 + 1, max(0, int(jx) - R0):int(jx) + R0 + 1] = False
seen = np.zeros_like(cut)
def trace(y0, x0):
    path = [(y0, x0)]; seen[y0, x0] = True; y, x = y0, x0
    while True:
        nxt = None
        for dy, dx in N8:
            yy, xx = y + dy, x + dx
            if 0 <= yy < H and 0 <= xx < W and cut[yy, xx] and not seen[yy, xx]: nxt = (yy, xx); break
        if nxt is None: return path
        seen[nxt] = True; path.append(nxt); y, x = nxt
Pc = np.pad(cut.astype(np.uint8), 1)
deg = sum(np.roll(np.roll(Pc, dy, 0), dx, 1) for dy, dx in N8)[1:-1, 1:-1] * cut
segs = [trace(y, x) for y, x in zip(*np.nonzero((deg == 1) & cut)) if not seen[y, x]]
segs = [np.array([((x + 0.5) / SC - PAD + MX, (y + 0.5) / SC - PAD + MY) for y, x in s_]) for s_ in segs if len(s_) > 3 * SC]
Ju = [((jx + 0.5) / SC - PAD + MX, (jy + 0.5) / SC - PAD + MY) for jy, jx in J]
# cada ponta de ramo: junção (índice) ou ponta livre (None) + direção saindo da junção
ends = {}
for si, s_ in enumerate(segs):
    for e in (0, 1):
        p0 = s_[0] if e == 0 else s_[-1]
        dj = [math.dist(p0, j) for j in Ju]
        jn = int(np.argmin(dj)) if dj and min(dj) < 9 else None
        inner = s_[min(len(s_) - 1, 12)] if e == 0 else s_[max(0, len(s_) - 13)]
        d = np.array(inner) - np.array(p0); d /= np.hypot(*d)
        ends[(si, e)] = (jn, d)
pair = {}
for jn in range(len(Ju)):
    inc = [k for k, v in ends.items() if v[0] == jn]
    best = None
    for a_ in range(len(inc)):
        for b_ in range(a_ + 1, len(inc)):
            dot = float(np.dot(ends[inc[a_]][1], ends[inc[b_]][1]))
            if best is None or dot < best[0]: best = (dot, inc[a_], inc[b_])
    if best: pair[best[1]] = best[2]; pair[best[2]] = best[1]
used = set(); strokes = []
def walk(si, e):   # entra no ramo si pela ponta e
    pts = []
    if ends[(si, e)][0] is not None: pts.append(Ju[ends[(si, e)][0]])   # nasce de dentro de outro traço
    while True:
        used.add(si)
        s_ = segs[si] if e == 0 else segs[si][::-1]
        pts += [tuple(p) for p in s_]
        out = (si, 1 - e)
        if out not in pair:
            if ends[out][0] is not None: pts.append(Ju[ends[out][0]])        # termina encostando em outro traço
            return pts
        nsi, ne = pair[out]
        if nsi in used: return pts
        pts.append(Ju[ends[out][0]])
        si, e = nsi, ne
starts = [k for k in ends if k not in pair]
starts.sort(key=lambda k: (segs[k[0]][0] if k[1] == 0 else segs[k[0]][-1])[0])
for si, e in starts:
    if si in used: continue
    strokes.append(np.array(walk(si, e)))

def resample(Q, n):
    seg = np.hypot(*np.diff(Q, axis=0).T); s = np.concatenate([[0], np.cumsum(seg)])
    t = np.linspace(0, s[-1], n)
    return np.stack([np.interp(t, s, Q[:, 0]), np.interp(t, s, Q[:, 1])], 1)
def smooth(Q, k=6, it=3):
    Q = Q.copy()
    for _ in range(it):
        R = Q.copy()
        for j in range(1, len(Q) - 1):
            lo, hi = max(0, j - k), min(len(Q), j + k + 1)
            R[j] = Q[lo:hi].mean(0)
        Q = R
    return Q
halfw = lambda Q: np.array([np.min(np.hypot(*(outline - q).T)) for q in Q])
lens = [float(np.hypot(*np.diff(s_, axis=0).T).sum()) for s_ in strokes]
out = []
rec = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(rec)
cmp_ = np.zeros((H, W, 3), np.uint8)
for s_, L in zip(strokes, lens):
    n = max(24, int(round(N * L / sum(lens))))
    P = smooth(resample(s_, n * 2))
    P = resample(P, n)
    HW = halfw(P)
    HW = np.convolve(np.pad(HW, 4, mode='edge'), np.ones(9) / 9, mode='valid')
    out.append((P, HW))
    for qq, r in zip(P, HW):
        x, y = toR(qq); r *= SC
        dr.ellipse((x - r, y - r, x + r, y + r), fill=255)
Rm = np.asarray(rec) > 127
iou = (Rm & mask).sum() / (Rm | mask).sum()
cmp_[mask] = (90, 90, 90); cmp_[Rm & ~mask] = (232, 69, 42); cmp_[mask & ~Rm] = (40, 120, 220)
cim = Image.fromarray(cmp_); d2 = ImageDraw.Draw(cim)
cols = [(255, 255, 255), (255, 220, 0), (0, 230, 160), (255, 120, 220), (120, 200, 255), (255, 150, 60)]
for k, (P, _) in enumerate(out):
    d2.line([toR(qq) for qq in P], fill=cols[k % 6], width=4)
    x, y = toR(P[0]); d2.ellipse((x - 9, y - 9, x + 9, y + 9), fill=cols[k % 6])
cim.save(os.path.join(OUT, 'compare.png'))
print(f'{len(J)} junções · {len(segs)} ramos · {len(out)} traços · comprimentos {[round(l) for l in lens]} · IoU {iou:.3f}')

cx, cy = MX + MW / 2, MY + MH / 2
rows = []
for P, HW in out:
    flat = []
    for (x, y), r in zip(P, HW): flat += [round((x - cx) / MW, 5), round(-(y - cy) / MW, 5), round(r / MW, 5)]
    rows.append('  new Float32Array([' + ','.join(str(v) for v in flat) + ']),')
js = ('/** Traços de caneta do símbolo PLM (gerado por scripts/media/mark-centerline.py; não editar).\n'
      ' *  Cada traço: [x, y, meia espessura] × n, normalizados como targets.js (largura = 1, centro = 0, y para cima),\n'
      ' *  igualmente espaçados por comprimento de arco, na ordem em que o gesto acontece (da esquerda para a direita).\n'
      f' *  {len(out)} traços · IoU dos tubos contra o símbolo: {iou:.3f} */\n'
      'export const MARK_STROKES = [\n' + '\n'.join(rows) + '\n];\n')
open(os.path.join(ROOT, 'assets/js/film/mark-centerline.js'), 'w', encoding='utf-8').write(js)
print('ok → assets/js/film/mark-centerline.js')
