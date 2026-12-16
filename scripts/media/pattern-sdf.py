"""Pattern da marca fiel ao original: campo de distância com sinal (SDF) + contornos para o SVG da 1ª pintura.

Substitui as linhas de centro (pattern-centerlines.py), que quebravam os traços nas uniões e entortavam as curvas.
O SDF guarda a forma exata do PLM_PATTERN01 (uniões fundidas, espessura real), e o shader do piso desenha o
relevo direto dele (altura = meia-cana a partir da distância até a borda).

  python3 -P scripts/media/pattern-sdf.py
Saídas:
  assets/patterns/pattern01-sdf.webp  cinza 8 bits, 0,5 px do original por nível, 128 = borda (dentro < 128)
  assets/js/film/pattern-meta.js      dimensões e espessura (lidas pelo piso e pelo SVG)
  /tmp/plm-pattern/contours.json      contornos (para scripts/media/pattern-svg.mjs)
  /tmp/plm-pattern/sdf-check.png      reconstrução × original (IoU impresso)
Só numpy + Pillow.
"""
import os, json, math
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SRC = os.path.join(ROOT, 'assets/patterns/PLM_PATTERN01.jpeg')
OUT = '/tmp/plm-pattern'; os.makedirs(OUT, exist_ok=True)
TEX_W = 1376                     # largura da textura final (metade do original)
RANGE = 24.0                     # ± px (na escala da textura) nos 8 bits: 0,19 px por nível (relevo liso)

im = Image.open(SRC).convert('L')
W0, H0 = im.size
g = np.asarray(im, dtype=np.float32) / 255.0
# borda subpixel: a imagem é anti-aliased; binariza no original (2752 px) e calcula a distância lá
inside = g < 0.5

def jfa_dist(seed):
    """distância euclidiana até o pixel-semente mais próximo (jump flooding, vetorizado)"""
    H, W = seed.shape
    BIG = 1 << 20
    ys, xs = np.mgrid[0:H, 0:W]
    ny = np.where(seed, ys, -BIG).astype(np.int32)
    nx = np.where(seed, xs, -BIG).astype(np.int32)
    step = 1 << int(math.ceil(math.log2(max(H, W))))
    while step >= 1:
        for dy in (-step, 0, step):
            for dx in (-step, 0, step):
                if (dy == 0 and dx == 0) or abs(dy) >= H or abs(dx) >= W: continue
                sy = np.full_like(ny, -BIG); sx = np.full_like(nx, -BIG)
                y0, y1 = max(0, dy), H + min(0, dy)
                x0, x1 = max(0, dx), W + min(0, dx)
                sy[y0 - dy:y1 - dy, x0 - dx:x1 - dx] = ny[y0:y1, x0:x1]
                sx[y0 - dy:y1 - dy, x0 - dx:x1 - dx] = nx[y0:y1, x0:x1]
                dc = (ny - ys) ** 2 + (nx - xs) ** 2
                dn = (sy - ys) ** 2 + (sx - xs) ** 2
                better = (sy > -BIG) & (dn < dc)
                ny = np.where(better, sy, ny); nx = np.where(better, sx, nx)
        step //= 2
    return np.sqrt(((ny - ys) ** 2 + (nx - xs) ** 2).astype(np.float64))

# borda = pixels dentro com algum vizinho fora (e vice-versa); distância até a borda, com sinal
pad = np.pad(inside, 1, mode='edge')
edge_in = inside & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
edge_out = ~inside & (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:])
d_in = jfa_dist(edge_out)        # de um pixel de dentro até o fora mais próximo
d_out = jfa_dist(edge_in)
sdf = np.where(inside, -(d_in - 0.5), d_out - 0.5)

# reduz para a textura (média por bloco, depois Lanczos) — suaviza o serrilhado do JPEG
k = W0 / TEX_W
img = Image.fromarray(sdf.astype(np.float32), mode='F')
H1 = round(H0 / k)
small = np.asarray(img.resize((TEX_W, H1), Image.BOX), dtype=np.float32) / k
# leve suavização 3×3 (curvas mais limpas sem mudar a espessura)
s = np.pad(small, 1, mode='edge')
small = (s[:-2, :-2] + 2 * s[:-2, 1:-1] + s[:-2, 2:] + 2 * s[1:-1, :-2] + 4 * s[1:-1, 1:-1] + 2 * s[1:-1, 2:] + s[2:, :-2] + 2 * s[2:, 1:-1] + s[2:, 2:]) / 16
enc = np.clip(np.round(128 + small * (127.0 / RANGE)), 0, 255).astype(np.uint8)
# WebP sem perdas: com perdas, os blocos da compressão viram degraus no relevo e serrilhado na borda
Image.fromarray(enc, mode='L').save(os.path.join(ROOT, 'assets/patterns/pattern01-sdf.webp'), lossless=True, quality=100, method=6)

# espessura: o dobro da distância interna máxima típica (mediana dos máximos locais)
dd = -small
loc = (dd > 2) & (dd >= np.roll(dd, 1, 0)) & (dd >= np.roll(dd, -1, 0)) & (dd >= np.roll(dd, 1, 1)) & (dd >= np.roll(dd, -1, 1))
half = float(np.median(dd[loc]))
meta = {'w': TEX_W, 'h': H1, 'range': RANGE, 'half': round(half, 3), 'aspect': round(H1 / TEX_W, 5)}

# validação: reconstrução × original
rec = Image.fromarray(((small < 0) * 255).astype(np.uint8)).resize((W0, H0), Image.BILINEAR)
recb = np.asarray(rec) > 127
iou = (recb & inside).sum() / (recb | inside).sum()
cmp = np.zeros((H0, W0, 3), np.uint8)
cmp[..., 0] = inside * 255; cmp[..., 1] = recb * 255; cmp[..., 2] = recb * 255
Image.fromarray(cmp).resize((W0 // 2, H0 // 2)).save(os.path.join(OUT, 'sdf-check.png'))

# contornos (marching squares no SDF reduzido) → polígonos fechados em px da textura
def contours(f):
    H, W = f.shape
    segs = {}
    def interp(p, q, a, b):
        t = a / (a - b)
        return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
    edges = []
    for y in range(H - 1):
        row0, row1 = f[y], f[y + 1]
        for x in range(W - 1):
            a, b, c, d = row0[x], row0[x + 1], row1[x + 1], row1[x]
            idx = (a < 0) | ((b < 0) << 1) | ((c < 0) << 2) | ((d < 0) << 3)
            if idx == 0 or idx == 15: continue
            P = [(x, y), (x + 1, y), (x + 1, y + 1), (x, y + 1)]
            V = [a, b, c, d]
            pts = []
            for e in range(4):
                i, j = e, (e + 1) % 4
                if (V[i] < 0) != (V[j] < 0):
                    pts.append(((x, y, e), interp(P[i], P[j], V[i], V[j])))
            if len(pts) == 2: edges.append((pts[0], pts[1]))
            elif len(pts) == 4: edges.append((pts[0], pts[1])); edges.append((pts[2], pts[3]))
    # chave de aresta compartilhada entre células vizinhas
    def key(c):
        x, y, e = c
        return {0: ('h', x, y), 1: ('v', x + 1, y), 2: ('h', x, y + 1), 3: ('v', x, y)}[e]
    adj = {}
    pos = {}
    for (ka, pa), (kb, pb) in edges:
        A, B = key(ka), key(kb)
        pos[A] = pa; pos[B] = pb
        adj.setdefault(A, []).append(B); adj.setdefault(B, []).append(A)
    seen = set()
    out = []
    for s0 in adj:
        if s0 in seen: continue
        seen.add(s0)
        halves = []
        for start in adj[s0][:2]:                      # anda para os dois lados e junta
            part = []; prev = s0; cur = start
            while cur not in seen:
                seen.add(cur); part.append(cur)
                nxt = [n for n in adj[cur] if n != prev]
                if not nxt: break
                prev, cur = cur, nxt[0]
            halves.append(part)
        loop = (halves[1][::-1] if len(halves) > 1 else []) + [s0] + (halves[0] if halves else [])
        if len(loop) > 8: out.append([pos[k] for k in loop])
    return out

cs = [[(x - 1, y - 1) for x, y in c] for c in contours(np.pad(small.astype(np.float64), 1, constant_values=5.0))]
json.dump({'w': TEX_W, 'h': H1, 'loops': [[[round(p[0], 2), round(p[1], 2)] for p in c] for c in cs]}, open(os.path.join(OUT, 'contours.json'), 'w'))

with open(os.path.join(ROOT, 'assets/js/film/pattern-meta.js'), 'w') as fh:
    fh.write('/* gerado por scripts/media/pattern-sdf.py — não editar à mão.\n'
             '   SDF do pattern da marca (assets/patterns/pattern01-sdf.webp): 128 = borda, 1 nível = range/127 px da textura. */\n')
    fh.write(f'export const PATTERN_SDF = {json.dumps(meta)};\n')
kb = os.path.getsize(os.path.join(ROOT, 'assets/patterns/pattern01-sdf.webp')) / 1024
print(f'SDF {TEX_W}x{H1}  {kb:.0f} KB  meia-espessura {half:.2f} px  IoU {iou:.4f}  contornos {len(cs)}')
