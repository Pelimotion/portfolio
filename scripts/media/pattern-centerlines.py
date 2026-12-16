"""Fase 2.1 — linhas de centro do pattern da marca (assets/patterns/PLM_PATTERN01.jpeg).
Binariza -> afina (Zhang-Suen, numpy) -> corta nas junções -> segue cada traço em polilinha ->
poda ramos curtos -> simplifica (RDP) -> reamostra por comprimento -> normaliza.
Valida reconstruindo os tubos com a espessura medida e comparando com o original (IoU).
Saída: assets/js/film/pattern-data.js (+ pattern-svg.js) e /tmp/plm-pattern/compare.png.
Só numpy + Pillow (roda na máquina; não entra no build).
  python3 -P scripts/media/pattern-centerlines.py [arquivo] [escala]
"""
import sys, os, json, base64, math
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/patterns/PLM_PATTERN01.jpeg')
SCALE = float(sys.argv[2]) if len(sys.argv) > 2 else 0.5
OUT = '/tmp/plm-pattern'; os.makedirs(OUT, exist_ok=True)

im = Image.open(SRC).convert('L')
W, H = int(im.width * SCALE), int(im.height * SCALE)
im = im.resize((W, H), Image.LANCZOS)
g = np.asarray(im, dtype=np.float32)
mask = g < 128

# ── afinamento Zhang-Suen ──
def thin(m):
    m = np.pad(m.astype(np.uint8), 1)
    while True:
        changed = False
        for step in (0, 1):
            P2 = m[:-2, 1:-1]; P3 = m[:-2, 2:]; P4 = m[1:-1, 2:]; P5 = m[2:, 2:]
            P6 = m[2:, 1:-1]; P7 = m[2:, :-2]; P8 = m[1:-1, :-2]; P9 = m[:-2, :-2]
            seq = [P2, P3, P4, P5, P6, P7, P8, P9, P2]
            B = sum(seq[:8])
            A = sum(((seq[i] == 0) & (seq[i + 1] == 1)).astype(np.uint8) for i in range(8))
            c = m[1:-1, 1:-1] == 1
            if step == 0:
                cond = c & (B >= 2) & (B <= 6) & (A == 1) & (P2 * P4 * P6 == 0) & (P4 * P6 * P8 == 0)
            else:
                cond = c & (B >= 2) & (B <= 6) & (A == 1) & (P2 * P4 * P8 == 0) & (P2 * P6 * P8 == 0)
            if cond.any():
                m[1:-1, 1:-1][cond] = 0; changed = True
        if not changed:
            return m[1:-1, 1:-1].astype(bool)

sk = thin(mask)
N8 = [(-1, 0), (0, 1), (1, 0), (0, -1), (-1, -1), (-1, 1), (1, 1), (1, -1)]   # 4-vizinhos primeiro
def nb(y, x, s):
    for dy, dx in N8:
        yy, xx = y + dy, x + dx
        if 0 <= yy < H and 0 <= xx < W and s[yy, xx]:
            yield yy, xx

# junção = número de cruzamento (transições 0→1 na vizinhança) ≥ 3 — o grau sozinho marca
# falsamente os "degraus" diagonais do esqueleto
def crossing(m):
    q = np.pad(m.astype(np.uint8), 1)
    ring = [q[:-2, 1:-1], q[:-2, 2:], q[1:-1, 2:], q[2:, 2:], q[2:, 1:-1], q[2:, :-2], q[1:-1, :-2], q[:-2, :-2]]
    A = sum(((ring[i] == 0) & (ring[(i + 1) % 8] == 1)).astype(np.uint8) for i in range(8))
    return A
A = crossing(sk)
junction = (A >= 3) & sk
J = np.pad(junction, 1)
Jd = J.copy()
for dy, dx in N8: Jd |= np.roll(np.roll(J, dy, 0), dx, 1)
cut = sk & ~Jd[1:-1, 1:-1]
seen = np.zeros_like(cut)
def trace(y0, x0):
    path = [(y0, x0)]; seen[y0, x0] = True
    y, x = y0, x0
    while True:
        nxt = None
        for yy, xx in nb(y, x, cut):
            if not seen[yy, xx]:
                nxt = (yy, xx); break
        if nxt is None: return path
        seen[nxt] = True; path.append(nxt); y, x = nxt

Pc = np.pad(cut.astype(np.uint8), 1)
degc = sum(np.roll(np.roll(Pc, dy, 0), dx, 1) for dy, dx in N8)[1:-1, 1:-1] * cut
paths = []
for y, x in zip(*np.nonzero((degc == 1) & cut)):
    if not seen[y, x]: paths.append(trace(y, x))
for y, x in zip(*np.nonzero(cut)):               # laços fechados
    if not seen[y, x]: paths.append(trace(y, x))

# espessura média: área / comprimento do esqueleto
skel_len = sum(len(p) for p in paths)
width = float(mask.sum()) / max(1, sk.sum())

def rdp(pts, eps):
    if len(pts) < 3: return pts
    a, b = np.array(pts[0], float), np.array(pts[-1], float)
    ab = b - a; L = np.hypot(*ab)
    P_ = np.array(pts, float)
    q = P_ - a
    d = np.abs(ab[0] * q[:, 1] - ab[1] * q[:, 0]) / L if L > 1e-9 else np.hypot(q[:, 0], q[:, 1])
    i = int(d.argmax())
    if d[i] > eps:
        return rdp(pts[:i + 1], eps)[:-1] + rdp(pts[i:], eps)
    return [pts[0], pts[-1]]

def resample(pts, step):
    P_ = np.array(pts, float)
    seg = np.hypot(*np.diff(P_, axis=0).T); L = seg.sum()
    if L < step: return P_[[0, -1]]
    n = max(2, int(round(L / step)) + 1)
    s = np.concatenate([[0], np.cumsum(seg)])
    t = np.linspace(0, L, n)
    return np.stack([np.interp(t, s, P_[:, 0]), np.interp(t, s, P_[:, 1])], 1)

MIN_LEN = width * 0.9      # ramos menores que ~1 espessura são espúrios das junções
STEP = max(3.0, width * 0.28)
strokes = []
for p in paths:
    pts = [(x + 0.5, y + 0.5) for y, x in p]
    if len(pts) < 2: continue
    L = sum(math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1))
    if L < MIN_LEN: continue
    s = resample(rdp(pts, 0.6), STEP)
    strokes.append(s)

# o afinamento encurta cada ponta em ~meia espessura: estende pela tangente
def extend(s, k):
    s = s.copy()
    if len(s) >= 2:
        for a, b in ((0, 1), (-1, -2)):
            t = s[a] - s[b]; n = np.hypot(*t)
            if n > 1e-6: s[a] = s[a] + t / n * k
    return s

def render(strokes, wd):
    rec = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(rec)
    r = wd / 2
    for s in strokes:
        pts = [tuple(p) for p in s]
        dr.line(pts, fill=255, width=int(round(wd)), joint='curve')
        for x, y in (pts[0], pts[-1]): dr.ellipse((x - r, y - r, x + r, y + r), fill=255)
    return np.asarray(rec) > 127

# ── validação: reconstrói tubos e escolhe espessura/extensão com maior IoU ──
best = None
for kw in (1.0, 1.06, 1.12, 1.18, 1.24):
    for ke in (0.0, 0.25, 0.4):
        st = [extend(s, width * kw * ke) for s in strokes]
        recm = render(st, width * kw)
        iou = (recm & mask).sum() / max(1, (recm | mask).sum())
        if best is None or iou > best[0]: best = (iou, kw, ke, st, recm)
iou, kw, ke, strokes, recm = best
width *= kw
cmp_ = np.zeros((H, W, 3), np.uint8)
cmp_[mask & recm] = (235, 230, 220); cmp_[mask & ~recm] = (230, 60, 50); cmp_[~mask & recm] = (60, 140, 230)
Image.fromarray(cmp_).save(os.path.join(OUT, 'compare.png'))
ov = Image.fromarray((~mask * 255).astype(np.uint8)).convert('RGB'); d2 = ImageDraw.Draw(ov)
for s in strokes: d2.line([tuple(p) for p in s], fill=(220, 40, 30), width=2)
ov.save(os.path.join(OUT, 'centerlines.png'))

# cruzamentos entre traços diferentes (amostra por grade)
grid = {}
cross = 0
for i, s in enumerate(strokes):
    for x, y in s[::2]:
        k = (int(x // 4), int(y // 4))
        o = grid.setdefault(k, i)
        if o != i: cross += 1

# ── exporta: início de cada traço em uint16 + deltas int8 (unidade = lado maior / 4096) ──
U = 4096 / max(W, H)
starts, deltas, offs = [], [], [0]
for s_ in strokes:
    q = np.round(s_ * U).astype(int)
    q[:, 0] = np.clip(q[:, 0], 0, 65535); q[:, 1] = np.clip(q[:, 1], 0, 65535)
    starts += [int(q[0, 0]), int(q[0, 1])]
    x, y = q[0]
    for qx, qy in q[1:]:
        dx, dy = int(qx - x), int(qy - y)
        while abs(dx) > 127 or abs(dy) > 127:          # passo grande demais: quebra em pedaços
            sx, sy = max(-127, min(127, dx)), max(-127, min(127, dy))
            deltas += [sx, sy]; x += sx; y += sy; dx -= sx; dy -= sy; offs[-1] += 0
        deltas += [dx, dy]; x += dx; y += dy
    offs.append(len(deltas) // 2 + len(offs))      # total de pontos até aqui (1 início + n deltas por traço)
st_b = np.array(starts, dtype='<u2').tobytes()
de_b = np.array(deltas, dtype='i1').tobytes()
of_b = np.array(offs, dtype='<u4').tobytes()
js = f"""/* gerado por scripts/media/pattern-centerlines.py a partir de {os.path.basename(SRC)} — não editar à mão
   Traços do pattern da marca (linhas de centro). Coordenadas normalizadas: x ∈ [0, w], y ∈ [0, h], lado maior = 1.
   PATTERN.strokes: lista de Float32Array [x0, y0, x1, y1, …]; width = espessura do tubo. */
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const starts = new Uint16Array(b64('{base64.b64encode(st_b).decode()}'));
const deltas = new Int8Array(b64('{base64.b64encode(de_b).decode()}'));
const offs = new Uint32Array(b64('{base64.b64encode(of_b).decode()}'));
const strokes = [];
for (let i = 0, d = 0; i < offs.length - 1; i++) {{
  const n = offs[i + 1] - offs[i];
  const a = new Float32Array(n * 2);
  let x = starts[i * 2], y = starts[i * 2 + 1];
  a[0] = x / 4096; a[1] = y / 4096;
  for (let k = 1; k < n; k++, d++) {{ x += deltas[d * 2]; y += deltas[d * 2 + 1]; a[k * 2] = x / 4096; a[k * 2 + 1] = y / 4096; }}
  strokes.push(a);
}}
export const PATTERN = {{ w: {W / max(W, H):.5f}, h: {H / max(W, H):.5f}, width: {width / max(W, H):.6f}, strokes }};
"""
open(os.path.join(ROOT, 'assets/js/film/pattern-data.js'), 'w').write(js)
flat = deltas
# subconjunto para o SVG inline: traços mais longos dentro de uma janela 16:9 central
cx0, cx1, cy0, cy1 = W * 0.0, W * 1.0, 0, H
svg_strokes = []
for s in strokes:
    L = np.hypot(*np.diff(s, axis=0).T).sum()
    svg_strokes.append((L, s))
svg_strokes.sort(key=lambda t: -t[0])
def d_of(s, k=1):
    s = rdp([tuple(p) for p in s], 1.2)
    return 'M' + ' '.join(f'{x * k:.0f} {y * k:.0f}' for x, y in s)
paths_svg = [d_of(s) for _, s in svg_strokes]
open(os.path.join(OUT, 'svg-all.json'), 'w').write(json.dumps({'W': W, 'H': H, 'width': width, 'd': paths_svg}))

print(json.dumps({'kw': kw, 'ke': ke, 'size': [W, H], 'strokes': len(strokes), 'width_px': round(width, 2), 'iou': round(float(iou), 4),
                  'cross_cells': cross, 'points': offs[-1], 'js_kb': round(len(js) / 1024, 1)}))
