"""Placeholder art for Imperium V3 (Phase 2): painted with code, so the game has real files in app/art/ before the
illustrated pack exists. Every file made here is named exactly as docs/ART_BRIEF.md names it; dropping a better
picture with the same name into app/art/ replaces it with no code change.

  python tools/art/make_placeholders.py            # everything that is missing
  python tools/art/make_placeholders.py --force    # repaint everything this script made
  python tools/art/make_placeholders.py atrium     # only names containing "atrium"

It never overwrites a file it did not make: a file is repainted only while its name is listed in
app/art/placeholders.json (the list of pictures that are still placeholders)."""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "app", "art")
os.makedirs(OUT, exist_ok=True)
LIST = os.path.join(OUT, "placeholders.json")
FORCE = "--force" in sys.argv
ONLY = [a for a in sys.argv[1:] if not a.startswith("--")]

# ---------------------------------------------------------------- noise
def value_noise(h, w, cy, cx, seed, tile=True):
    """Smooth noise in 0..1 with cy x cx cells; tileable when tile=True."""
    r = np.random.default_rng(seed)
    g = r.random((max(1, cy), max(1, cx))).astype(np.float32)
    if tile:
        big = Image.fromarray(np.tile(g, (3, 3)), mode="F").resize((3 * w, 3 * h), Image.BICUBIC)
        return np.clip(np.asarray(big)[h:2 * h, w:2 * w], 0, 1)
    return np.clip(np.asarray(Image.fromarray(g, mode="F").resize((w, h), Image.BICUBIC)), 0, 1)

def fbm(h, w, cells, octaves, seed, tile=True, aniso=1.0):
    out = np.zeros((h, w), np.float32); amp = 1.0; tot = 0.0
    for o in range(octaves):
        c = cells * (2 ** o)
        out += amp * value_noise(h, w, c, max(1, int(round(c * aniso))), seed + 31 * o, tile); tot += amp; amp *= 0.5
    out /= tot
    lo, hi = float(out.min()), float(out.max())
    return (out - lo) / max(1e-6, hi - lo)

def rgb(c): return np.array(c, np.float32)[None, None, :]
def to_img(a): return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")
def to_arr(im): return np.asarray(im.convert("RGB")).astype(np.float32)
def lerp(a, b, t): return a + (b - a) * t

def save(name, im, q=80, kind="scene"):
    path = os.path.join(OUT, name)
    im.save(path, "WEBP", quality=q, method=6)
    made[name] = kind
    print(f"  {name:28s} {im.size[0]}x{im.size[1]}  {os.path.getsize(path) // 1024} KB")

# ---------------------------------------------------------------- material tiles (seamless)
def marble(size, base, vein, cloud, seed, vein_alpha=0.55):
    y, x = np.mgrid[0:size, 0:size].astype(np.float32) / size
    n1 = fbm(size, size, 3, 5, seed); n2 = fbm(size, size, 2, 4, seed + 9); n3 = fbm(size, size, 6, 4, seed + 17)
    v1 = (1 - np.abs(np.sin(2 * math.pi * (1 * x + 2 * y) + 4.2 * n1))) ** 9
    v2 = (1 - np.abs(np.sin(2 * math.pi * (-2 * x + 1 * y) + 5.0 * n2))) ** 16 * 0.5
    v3 = (1 - np.abs(np.sin(2 * math.pi * (3 * x - 1 * y) + 6.0 * n3))) ** 40 * 0.3
    veins = np.clip(v1 + v2 + v3, 0, 1)[..., None] * (0.25 + 0.75 * n3[..., None]) ** 1.5
    col = rgb(base) + (n1[..., None] - 0.5) * rgb(cloud) + (n3[..., None] - 0.5) * rgb(cloud) * 0.4
    col = col + (rgb(vein) - col) * veins * vein_alpha
    grain = np.random.default_rng(seed).normal(0, 1.4, (size, size, 1)).astype(np.float32)
    return to_img(col + grain).filter(ImageFilter.GaussianBlur(0.7))

def bronze(size, seed):
    n = fbm(size, size, 4, 5, seed); pit = fbm(size, size, 40, 2, seed + 3); pat = fbm(size, size, 3, 4, seed + 5)
    col = rgb((104, 72, 34)) + (n[..., None] - 0.5) * rgb((46, 34, 16)) + (pit[..., None] - 0.5) * rgb((22, 16, 8))
    green = np.clip((pat - 0.62) * 4.0, 0, 1)[..., None] * 0.28          # a little verdigris in the hollows
    col = col + (rgb((70, 112, 96)) - col) * green
    return to_img(col + np.random.default_rng(seed).normal(0, 2.0, (size, size, 1)).astype(np.float32))

def parchment(size, seed):
    n = fbm(size, size, 3, 5, seed); fib = fbm(size, size, 60, 2, seed + 2, aniso=0.08); spot = fbm(size, size, 9, 3, seed + 4)
    col = rgb((236, 221, 186)) + (n[..., None] - 0.5) * rgb((26, 28, 34)) + (fib[..., None] - 0.5) * rgb((10, 11, 13))
    col = col - np.clip((spot - 0.72) * 3.0, 0, 1)[..., None] * rgb((20, 26, 34))
    return to_img(col + np.random.default_rng(seed).normal(0, 1.2, (size, size, 1)).astype(np.float32))

def cloth(size, seed):
    """Neutral weave (mid grey = no change) for CSS to multiply over a dye colour."""
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    weave = 0.5 + 0.5 * np.sin(x * 2 * math.pi / 4) * np.sin(y * 2 * math.pi / 4)
    slub = fbm(size, size, 48, 2, seed, aniso=0.06); wear = fbm(size, size, 4, 4, seed + 6)
    g = 150 + (weave - 0.5) * 34 + (slub - 0.5) * 30 + (wear - 0.5) * 34
    return to_img(np.repeat(g[..., None], 3, axis=2))

# ---------------------------------------------------------------- painter's finish
def finish(a, seed, wobble=5.0, vignette=0.5, crackle=0.10, warm=(1.03, 1.0, 0.95)):
    h, w, _ = a.shape
    dx = (fbm(h, w, 9, 3, seed, tile=False) - 0.5) * 2 * wobble; dy = (fbm(h, w, 9, 3, seed + 1, tile=False) - 0.5) * 2 * wobble
    yy, xx = np.mgrid[0:h, 0:w]
    a = a[np.clip((yy + dy).astype(np.int32), 0, h - 1), np.clip((xx + dx).astype(np.int32), 0, w - 1)]
    im = to_img(a).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(0.6))
    a = to_arr(im)
    stroke = fbm(h, w, 70, 2, seed + 2, tile=False, aniso=0.12); blot = fbm(h, w, 5, 4, seed + 3, tile=False)
    a *= (1 + 0.07 * (stroke[..., None] - 0.5)) * (1 + 0.10 * (blot[..., None] - 0.5))
    ridge = np.abs(fbm(h, w, 14, 3, seed + 4, tile=False) - 0.5)
    a *= 1 - crackle * np.clip(1 - ridge / 0.006, 0, 1)[..., None]                      # plaster craquelure
    a += np.random.default_rng(seed).normal(0, 2.2, (h, w, 1)).astype(np.float32)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((x - w / 2) / (w * 0.62)) ** 2 + ((y - h * 0.46) / (h * 0.66)) ** 2)
    a *= (1 - vignette * np.clip(d - 0.55, 0, 1) ** 1.6)[..., None]
    return to_img(a * rgb(warm))

def vgrad(h, w, stops):
    """Vertical gradient from [(pos 0..1, colour), ...]."""
    out = np.zeros((h, w, 3), np.float32); t = np.linspace(0, 1, h, dtype=np.float32)
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        m = (t >= p0) & (t <= p1)
        k = ((t[m] - p0) / max(1e-6, p1 - p0))[:, None, None]
        out[m] = lerp(rgb(c0), rgb(c1), k)
    return out

def glow(a, cx, cy, radius, colour, strength):
    h, w, _ = a.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / radius
    return a + rgb(colour) * (np.exp(-d * d * 2.2) * strength)[..., None]

def ridge_line(w, base, amp, cells, seed):
    n = np.asarray(Image.fromarray(np.random.default_rng(seed).random((1, cells)).astype(np.float32), mode="F").resize((w, 1), Image.BICUBIC))[0]
    n2 = np.asarray(Image.fromarray(np.random.default_rng(seed + 1).random((1, cells * 4)).astype(np.float32), mode="F").resize((w, 1), Image.BICUBIC))[0]
    return base - amp * (0.75 * n + 0.25 * n2)

def hills(im, line, colour):
    d = ImageDraw.Draw(im); w, h = im.size
    d.polygon([(0, h)] + [(x, float(line[x])) for x in range(0, w, 4)] + [(w, float(line[-1])), (w, h)], fill=tuple(int(c) for c in colour))

def temple(d, x, y, w, colour, cols=6, shade=None):
    """A temple front standing on (x, y) = bottom centre, w wide."""
    hcol = w * 0.52; hped = w * 0.2; step = w * 0.05
    shade = shade or tuple(int(c * 0.72) for c in colour)
    d.rectangle([x - w * 0.56, y - step, x + w * 0.56, y], fill=shade)
    d.rectangle([x - w * 0.5, y - step - hcol, x + w * 0.5, y - step], fill=shade)        # dark cella behind
    cw = w / (cols * 2.4)
    for i in range(cols):
        cx = x - w * 0.5 + (i + 0.5) * w / cols
        d.rectangle([cx - cw / 2, y - step - hcol, cx + cw / 2, y - step], fill=colour)
    d.rectangle([x - w * 0.53, y - step - hcol - w * 0.05, x + w * 0.53, y - step - hcol], fill=colour)
    d.polygon([(x - w * 0.56, y - step - hcol - w * 0.05), (x, y - step - hcol - w * 0.05 - hped), (x + w * 0.56, y - step - hcol - w * 0.05)], fill=colour)

def cypress(d, x, y, hgt, colour):
    d.polygon([(x, y - hgt), (x + hgt * 0.11, y - hgt * 0.45), (x + hgt * 0.08, y), (x - hgt * 0.08, y), (x - hgt * 0.11, y - hgt * 0.45)], fill=colour)

def pine(d, x, y, hgt, colour, trunk):
    d.line([(x, y), (x + hgt * 0.04, y - hgt * 0.7)], fill=trunk, width=max(2, int(hgt * 0.035)))
    d.ellipse([x - hgt * 0.34, y - hgt, x + hgt * 0.42, y - hgt * 0.62], fill=colour)
    d.ellipse([x - hgt * 0.18, y - hgt * 1.06, x + hgt * 0.26, y - hgt * 0.74], fill=colour)

# ---------------------------------------------------------------- perspective helpers (for the atrium)
def coeffs(dst, src):
    """PIL PERSPECTIVE coefficients mapping output points dst -> source points src."""
    m = []
    for (x, y), (u, v) in zip(dst, src):
        m.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); m.append([0, 0, 0, x, y, 1, -v * x, -v * y])
    return np.linalg.solve(np.array(m, np.float64), np.array(src, np.float64).reshape(8)).tolist()

def warp_onto(canvas, tex, quad, shade=1.0):
    """Paint flat texture `tex` onto the screen quad (TL, TR, BR, BL)."""
    W, H = canvas.size; tw, th = tex.size
    c = coeffs(quad, [(0, 0), (tw, 0), (tw, th), (0, th)])
    layer = tex.transform((W, H), Image.PERSPECTIVE, c, Image.BICUBIC)
    mask = Image.new("L", (W, H), 0); ImageDraw.Draw(mask).polygon(quad, fill=255)
    if shade != 1.0: layer = to_img(to_arr(layer) * shade)
    canvas.paste(layer, (0, 0), mask)

def project(quad, u, v):
    """Where the texture point (u, v in 0..1) of a warped quad lands on screen (projective, matches warp_onto)."""
    src = [(0, 0), (1, 0), (1, 1), (0, 1)]
    m = []
    for (x, y), (a, b) in zip(src, quad):
        m.append([x, y, 1, 0, 0, 0, -a * x, -a * y]); m.append([0, 0, 0, x, y, 1, -b * x, -b * y])
    k = np.linalg.solve(np.array(m, np.float64), np.array(quad, np.float64).reshape(8))
    den = k[6] * u + k[7] * v + 1
    return ((k[0] * u + k[1] * v + k[2]) / den, (k[3] * u + k[4] * v + k[5]) / den)

RED = (148, 44, 34); OCHRE = (200, 152, 70); BLACK = (40, 30, 26); CREAM = (228, 214, 186); GOLD = (222, 184, 92)

def wall_texture(w, h, door=False, seed=1):
    im = Image.new("RGB", (w, h), RED); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w, h * 0.13], fill=(176, 128, 58)); d.rectangle([0, h * 0.13, w, h * 0.15], fill=BLACK)      # frieze
    for i in range(24): d.rectangle([w * (i + 0.2) / 24, h * 0.035, w * (i + 0.7) / 24, h * 0.095], outline=(120, 76, 34), width=3)
    d.rectangle([0, h * 0.80, w, h], fill=BLACK); d.line([(0, h * 0.80), (w, h * 0.80)], fill=OCHRE, width=6)       # dado
    for i in range(12): d.rectangle([w * (i + 0.15) / 12, h * 0.86, w * (i + 0.85) / 12, h * 0.96], outline=(92, 66, 40), width=3)
    n = 3
    for i in range(n):
        x0 = w * (i / n + 0.03); x1 = w * ((i + 1) / n - 0.03); y0 = h * 0.2; y1 = h * 0.76
        if door and i == 1: continue
        d.rectangle([x0, y0, x1, y1], outline=OCHRE, width=7)
        d.rectangle([x0 + w * 0.02, y0 + h * 0.04, x1 - w * 0.02, y1 - h * 0.04], outline=(96, 24, 20), width=4)
        cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; r = h * 0.085
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(56, 38, 34), outline=GOLD, width=5)
        d.ellipse([cx - r * 0.45, cy - r * 0.55, cx + r * 0.45, cy + r * 0.35], fill=(170, 130, 86))
    for i in range(n + 1):                                                                                           # painted slender columns
        x = w * i / n
        d.rectangle([x - w * 0.012, h * 0.15, x + w * 0.012, h * 0.80], fill=(214, 172, 96))
        d.rectangle([x - w * 0.02, h * 0.15, x + w * 0.02, h * 0.175], fill=CREAM)
    return im

def atrium():
    W, H = 1920, 1080
    bx0, bx1, by0, by1 = int(W * 0.31), int(W * 0.69), int(H * 0.17), int(H * 0.63)
    im = Image.new("RGB", (W, H), (20, 14, 12))
    # ceiling: dark beams, with the open compluvium showing late sky
    ct = Image.new("RGB", (900, 900), (62, 44, 32)); d = ImageDraw.Draw(ct)
    for i in range(10):
        d.rectangle([i * 90 + 10, 0, i * 90 + 80, 900], fill=(84, 60, 42))
    for j in range(10): d.rectangle([0, j * 90 - 6, 900, j * 90 + 6], fill=(48, 34, 26))
    sky = to_img(vgrad(360, 360, [(0, (250, 226, 170)), (1, (236, 178, 120))])); ct.paste(sky, (270, 300))
    d.rectangle([258, 288, 642, 672], outline=(120, 88, 58), width=14)
    ceil_quad = [(0, 0), (W, 0), (bx1, by0), (bx0, by0)]
    warp_onto(im, ct, ceil_quad, 0.62)
    # floor: pale marble squares, impluvium pool in the middle
    ft = Image.new("RGB", (900, 900), (206, 192, 168)); d = ImageDraw.Draw(ft)
    for i in range(12):
        for j in range(12):
            if (i + j) % 2: d.rectangle([i * 75, j * 75, i * 75 + 75, j * 75 + 75], fill=(176, 158, 132))
    d.rectangle([0, 0, 899, 899], outline=(120, 84, 60), width=26)
    d.rectangle([246, 276, 654, 696], fill=(214, 204, 186)); d.rectangle([276, 306, 624, 666], fill=(64, 104, 110))
    d.rectangle([276, 306, 624, 380], fill=(150, 176, 168))
    floor_quad = [(bx0, by1), (bx1, by1), (W, H), (0, H)]
    warp_onto(im, ft, floor_quad, 0.95)
    # walls
    warp_onto(im, wall_texture(1400, 800, seed=2), [(0, 0), (bx0, by0), (bx0, by1), (0, H)], 0.62)                  # left, in shadow
    warp_onto(im, wall_texture(1400, 800, seed=3).transpose(Image.FLIP_LEFT_RIGHT), [(bx1, by0), (W, 0), (W, H), (bx1, by1)], 1.02)
    back = wall_texture(bx1 - bx0, by1 - by0, door=True, seed=4)
    # the doorway to the garden: sky, peristyle, cypresses
    dw, dh = back.size; gx0, gx1, gy0 = int(dw * 0.36), int(dw * 0.64), int(dh * 0.2)
    garden = to_img(vgrad(dh - gy0, gx1 - gx0, [(0, (255, 232, 170)), (0.55, (246, 196, 128)), (0.56, (112, 122, 74)), (1, (86, 96, 58))]))
    gd = ImageDraw.Draw(garden); gw, gh = garden.size
    for cx in (0.18, 0.38, 0.62, 0.82): gd.rectangle([gw * cx - 7, gh * 0.18, gw * cx + 7, gh * 0.78], fill=(238, 222, 190))
    gd.rectangle([0, gh * 0.14, gw, gh * 0.19], fill=(232, 212, 176))
    for cx, hh in ((0.08, 0.5), (0.28, 0.36), (0.5, 0.44), (0.72, 0.34), (0.92, 0.52)): cypress(gd, gw * cx, gh * 0.6, gh * hh, (62, 82, 52))
    back.paste(garden, (gx0, gy0)); ImageDraw.Draw(back).rectangle([gx0 - 8, gy0 - 8, gx1 + 8, dh], outline=(214, 172, 96), width=10)
    im.paste(to_img(to_arr(back) * 0.9), (bx0, by0))
    a = to_arr(im)
    # columns at the four corners of the pool (a tetrastyle atrium), far pair first
    canvas = to_img(a); d = ImageDraw.Draw(canvas)
    for (u, v) in ((0.27, 0.31), (0.73, 0.31), (0.27, 0.77), (0.73, 0.77)):
        fx, fy = project(floor_quad, u, v); cx_, cy_ = project(ceil_quad, u, 1 - v)
        fx2, _ = project(floor_quad, u + 0.035, v)
        rad = abs(fx2 - fx) * 0.95
        top = cy_; bot = fy
        for k in range(int(-rad), int(rad) + 1):
            t = k / max(1, rad); shadev = 0.55 + 0.45 * (1 - (t + 1) / 2) ** 0.8                                    # lit from the upper left
            flute = 1 - 0.1 * abs(math.sin(t * math.pi * 4.5))
            col = tuple(int(c * shadev * flute) for c in (236, 226, 206))
            d.line([(fx + k, top + rad * 1.2), (fx + k, bot - rad * 0.5)], fill=col)
        d.rectangle([fx - rad * 1.4, top, fx + rad * 1.4, top + rad * 1.2], fill=(204, 190, 164)); d.rectangle([fx - rad * 1.25, top + rad * 1.2, fx + rad * 1.25, top + rad * 1.7], fill=(182, 168, 144))
        d.rectangle([fx - rad * 1.45, bot - rad * 0.55, fx + rad * 1.45, bot + rad * 0.2], fill=(190, 176, 150))
    a = to_arr(canvas)
    # late light through the roof opening, falling to the right
    shaft = Image.new("L", (W, H), 0); sd = ImageDraw.Draw(shaft)
    p = [project(ceil_quad, 0.33, 0.66), project(ceil_quad, 0.67, 0.66), project(floor_quad, 0.98, 0.72), project(floor_quad, 0.46, 0.72)]
    sd.polygon(p, fill=150); shaft = shaft.filter(ImageFilter.GaussianBlur(46))
    a += rgb((255, 214, 140)) * (np.asarray(shaft, np.float32)[..., None] / 255.0) * 0.34
    a = glow(a, W * 0.5, by0 + (by1 - by0) * 0.55, 420, (255, 206, 130), 0.22)                                      # garden light spilling in
    a = glow(a, W * 0.66, H * 0.86, 520, (255, 210, 150), 0.14)
    im = finish(a, 11, wobble=4.0, vignette=0.62, crackle=0.12)
    save("scene-atrium.webp", im)

# ---------------------------------------------------------------- landscapes
def camp():
    """The drill ground at the edge of camp, late afternoon: behind questions."""
    W, H = 1920, 1080
    a = vgrad(H, W, [(0, (92, 104, 150)), (0.28, (214, 150, 120)), (0.5, (250, 206, 138)), (0.56, (244, 214, 160)), (1, (244, 214, 160))])
    a = glow(a, W * 0.2, H * 0.5, 520, (255, 224, 160), 0.45)
    cl = fbm(H, W, 5, 4, 21, tile=False, aniso=3.0)
    a += (np.clip(cl - 0.55, 0, 1) * 2.0)[..., None] * rgb((60, 34, 30)) * (np.linspace(1, 0, H, dtype=np.float32)[:, None, None] ** 1.5)
    im = to_img(a); d = ImageDraw.Draw(im)
    hills(im, ridge_line(W, H * 0.56, H * 0.17, 7, 31), (150, 140, 164))
    hills(im, ridge_line(W, H * 0.6, H * 0.11, 9, 33), (128, 122, 128))
    hills(im, ridge_line(W, H * 0.64, H * 0.06, 12, 35), (112, 110, 86))
    g = vgrad(H, W, [(0, (150, 134, 84)), (0.62, (150, 134, 84)), (0.8, (126, 112, 66)), (1, (78, 66, 40))])
    ground = to_img(g); mask = Image.new("L", (W, H), 0); ImageDraw.Draw(mask).rectangle([0, int(H * 0.645), W, H], fill=255); im.paste(ground, (0, 0), mask)
    d = ImageDraw.Draw(im)
    # palisade with gate towers
    py = H * 0.66; dark = (62, 46, 34)
    for x in range(int(W * 0.34), int(W * 0.98), 13): d.polygon([(x, py), (x + 5, py - 54 - (x * 7 % 9)), (x + 11, py)], fill=dark)
    for tx in (0.56, 0.68):
        d.rectangle([W * tx - 30, py - 150, W * tx + 30, py], fill=(54, 40, 30)); d.polygon([(W * tx - 44, py - 150), (W * tx, py - 196), (W * tx + 44, py - 150)], fill=(88, 44, 34))
    d.rectangle([W * 0.56 + 30, py - 96, W * 0.68 - 30, py - 84], fill=(54, 40, 30))
    # tents
    for i, tx in enumerate((0.07, 0.16, 0.25, 0.84, 0.93)):
        s = 120 + (i % 2) * 26; x = W * tx; y = H * 0.71 + (i % 3) * 10
        d.polygon([(x - s, y), (x, y - s * 0.78), (x + s, y)], fill=(196, 170, 128)); d.polygon([(x, y - s * 0.78), (x + s, y), (x + s * 0.2, y)], fill=(150, 126, 92))
        d.polygon([(x - s * 0.12, y), (x, y - s * 0.4), (x + s * 0.12, y)], fill=(70, 50, 38))
    # standards
    for sx, hh, col in ((0.4, 300, (150, 40, 34)), (0.46, 260, (150, 40, 34)), (0.78, 280, (92, 40, 84))):
        x = W * sx; y = H * 0.74
        d.line([(x, y), (x, y - hh)], fill=(70, 52, 34), width=6); d.rectangle([x - 34, y - hh, x + 34, y - hh + 8], fill=(170, 130, 60))
        d.polygon([(x - 30, y - hh + 8), (x + 30, y - hh + 8), (x + 30, y - hh + 78), (x, y - hh + 62), (x - 30, y - hh + 78)], fill=col)
        d.ellipse([x - 10, y - hh - 22, x + 10, y - hh - 2], fill=(222, 184, 92))
    hills(im, ridge_line(W, H * 0.93, H * 0.05, 26, 39), (58, 50, 32))
    a = to_arr(im); a = glow(a, W * 0.2, H * 0.52, 700, (255, 214, 150), 0.16)
    save("scene-camp.webp", finish(a, 41, wobble=5.0, vignette=0.6, crackle=0.07))

def triumph():
    """The Via Sacra on the day of a triumph: behind result screens and ceremonies."""
    W, H = 1920, 1080
    a = vgrad(H, W, [(0, (120, 110, 150)), (0.3, (236, 170, 110)), (0.58, (255, 224, 150)), (1, (255, 224, 150))])
    cx, cy = W * 0.5, H * 0.5
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); ang = np.arctan2(y - cy, x - cx)
    rays = (0.5 + 0.5 * np.sin(ang * 14)) ** 3 * np.clip(1 - np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / (W * 0.6), 0, 1)
    a += rays[..., None] * rgb((44, 32, 12)); a = glow(a, cx, cy, 420, (255, 236, 180), 0.3)
    im = to_img(a); d = ImageDraw.Draw(im)
    far = (196, 150, 124); mid = (156, 110, 92)
    hills(im, ridge_line(W, H * 0.6, H * 0.08, 8, 51), (206, 164, 132))
    for tx, tw in ((0.12, 250), (0.3, 180), (0.72, 200), (0.9, 270)): temple(d, W * tx, H * 0.64, tw, far)
    for tx, hh in ((0.03, 150), (0.21, 120), (0.39, 100), (0.62, 110), (0.81, 130), (0.97, 160)): cypress(d, W * tx, H * 0.65, hh, (104, 96, 70))
    # the road
    d.polygon([(W * 0.44, H * 0.64), (W * 0.56, H * 0.64), (W * 0.86, H), (W * 0.14, H)], fill=(214, 184, 140))
    d.polygon([(0, H * 0.64), (W * 0.44, H * 0.64), (W * 0.14, H), (0, H)], fill=(160, 126, 92)); d.polygon([(W * 0.56, H * 0.64), (W, H * 0.64), (W, H), (W * 0.86, H)], fill=(170, 134, 98))
    # the arch
    aw, ah = 560, 470; ax = cx; ay = H * 0.66; stone = (206, 178, 142); shade = (140, 106, 82)
    d.rectangle([ax - aw / 2, ay - ah, ax + aw / 2, ay], fill=stone)
    d.rectangle([ax - aw / 2 - 16, ay - ah - 26, ax + aw / 2 + 16, ay - ah], fill=(240, 224, 190)); d.rectangle([ax - aw / 2, ay - ah, ax + aw / 2, ay - ah + 110], fill=(222, 198, 160))
    d.rectangle([ax - 150, ay - ah + 22, ax + 150, ay - ah + 88], outline=shade, width=5)
    sky_c = (255, 232, 170)
    d.rectangle([ax - 90, ay - 210, ax + 90, ay], fill=sky_c); d.ellipse([ax - 90, ay - 300, ax + 90, ay - 120], fill=sky_c)
    for sx in (-196, 196):
        d.rectangle([ax + sx - 44, ay - 130, ax + sx + 44, ay], fill=sky_c); d.ellipse([ax + sx - 44, ay - 174, ax + sx + 44, ay - 86], fill=sky_c)
    for sx in (-262, -128, 128, 262): d.rectangle([ax + sx - 12, ay - ah + 110, ax + sx + 12, ay], fill=(244, 230, 200))
    # quadriga on top (a simple silhouette)
    d.rectangle([ax - 70, ay - ah - 60, ax + 70, ay - ah - 26], fill=(196, 152, 70)); d.polygon([(ax - 60, ay - ah - 60), (ax - 20, ay - ah - 120), (ax + 10, ay - ah - 60)], fill=(196, 152, 70)); d.polygon([(ax, ay - ah - 60), (ax + 40, ay - ah - 112), (ax + 66, ay - ah - 60)], fill=(196, 152, 70))
    # garlands and banners
    for (x0, x1, yy) in ((0.0, 0.36, 0.2), (0.64, 1.0, 0.2)):
        pts = [(W * lerp(x0, x1, t / 40), H * yy + 90 * math.sin(math.pi * t / 40) + (20 if x0 == 0 else 0)) for t in range(41)]
        d.line(pts, fill=(84, 104, 52), width=16)
        for t in (10, 20, 30): px, py2 = pts[t]; d.polygon([(px - 26, py2), (px + 26, py2), (px + 26, py2 + 120), (px, py2 + 96), (px - 26, py2 + 120)], fill=(150, 40, 34) if t != 20 else (92, 40, 84))
    # the crowd
    r = np.random.default_rng(57)
    for row, (yy, s, col) in enumerate(((0.8, 26, (120, 78, 62)), (0.88, 34, (92, 58, 48)), (0.97, 46, (60, 38, 32)))):
        for xx in np.arange(-20, W + 40, s * 1.5):
            if W * 0.3 + row * 60 < xx < W * 0.7 - row * 60 and row < 2: continue
            jx = xx + r.uniform(-8, 8); jy = H * yy + r.uniform(-10, 10)
            d.ellipse([jx - s * 0.42, jy - s * 1.9, jx + s * 0.42, jy - s * 1.1], fill=col); d.polygon([(jx - s * 0.75, jy + s * 2), (jx - s * 0.6, jy - s), (jx + s * 0.6, jy - s), (jx + s * 0.75, jy + s * 2)], fill=col)
    a = to_arr(im); a = glow(a, cx, H * 0.6, 420, (255, 226, 160), 0.1)
    save("scene-triumph.webp", finish(a, 59, wobble=4.5, vignette=0.6, crackle=0.08))

def banner_base(W, H, sky_stops, sun):
    a = vgrad(H, W, sky_stops)
    return glow(a, W * sun[0], H * sun[1], W * 0.36, (255, 230, 170), 0.42)

def banner_forum():
    """MARK 201: the market under the colonnade of the forum."""
    W, H = 960, 640
    a = banner_base(W, H, [(0, (118, 132, 168)), (0.4, (236, 180, 126)), (0.62, (250, 214, 150)), (1, (250, 214, 150))], (0.74, 0.5))
    im = to_img(a); d = ImageDraw.Draw(im)
    hills(im, ridge_line(W, H * 0.62, H * 0.1, 6, 61), (176, 150, 150))
    temple(d, W * 0.8, H * 0.66, 210, (214, 188, 160))
    d.rectangle([0, H * 0.3, W * 0.62, H * 0.345], fill=(232, 214, 182)); d.rectangle([0, H * 0.345, W * 0.62, H * 0.66], fill=(104, 72, 60))
    for i in range(8):
        x = W * (0.03 + i * 0.082); d.rectangle([x - 11, H * 0.345, x + 11, H * 0.66], fill=(240, 226, 198)); d.rectangle([x + 3, H * 0.345, x + 11, H * 0.66], fill=(196, 176, 148))
    d.rectangle([0, H * 0.66, W, H], fill=(196, 168, 126))
    for i in range(14): d.line([(W * (-0.2 + i * 0.11), H), (W * (0.3 + i * 0.03), H * 0.66)], fill=(172, 144, 106), width=2)
    for i, (x, col) in enumerate(((0.12, (150, 40, 34)), (0.34, (58, 84, 128)), (0.56, (150, 40, 34)))):
        sx = W * x; sy = H * 0.86
        d.polygon([(sx - 96, sy - 150), (sx + 96, sy - 150), (sx + 116, sy - 104), (sx - 116, sy - 104)], fill=col)
        for k in range(-3, 4, 2): d.polygon([(sx + k * 28 - 12, sy - 150), (sx + k * 28 + 12, sy - 150), (sx + k * 33 + 14, sy - 104), (sx + k * 33 - 14, sy - 104)], fill=(236, 220, 186))
        d.line([(sx - 100, sy - 104), (sx - 100, sy)], fill=(84, 58, 38), width=6); d.line([(sx + 100, sy - 104), (sx + 100, sy)], fill=(84, 58, 38), width=6)
        d.rectangle([sx - 104, sy - 46, sx + 104, sy], fill=(122, 86, 54))
        for k in (-60, -20, 22, 62): d.ellipse([sx + k - 15, sy - 82, sx + k + 15, sy - 40], fill=(176, 104, 60) if (k + i) % 3 else (206, 170, 92))
    for x, s in ((0.24, 1.0), (0.45, 0.9), (0.7, 1.1), (0.9, 1.0)):
        px = W * x; py = H * 0.93; hh = 96 * s
        d.ellipse([px - 11 * s, py - hh, px + 11 * s, py - hh + 22 * s], fill=(96, 62, 48)); d.polygon([(px - 24 * s, py), (px - 15 * s, py - hh + 20 * s), (px + 15 * s, py - hh + 20 * s), (px + 24 * s, py)], fill=(232, 220, 196) if x != 0.7 else (150, 60, 50))
    save("banner-mark201.webp", finish(to_arr(im), 63, wobble=3.0, vignette=0.42, crackle=0.1), q=82, kind="banner")

def banner_capitol():
    """MARK 201 Final: the temple on the Capitoline, where a campaign ends."""
    W, H = 960, 640
    a = banner_base(W, H, [(0, (96, 100, 150)), (0.36, (224, 150, 116)), (0.6, (252, 212, 146)), (1, (252, 212, 146))], (0.3, 0.46))
    im = to_img(a); d = ImageDraw.Draw(im)
    hills(im, ridge_line(W, H * 0.66, H * 0.12, 5, 71), (168, 138, 148))
    hill = ridge_line(W, H * 0.78, H * 0.2, 3, 73); hills(im, np.minimum(hill, H * 0.74), (118, 112, 76))
    d.polygon([(W * 0.3, H * 0.7), (W * 0.72, H * 0.7), (W * 0.8, H), (W * 0.2, H)], fill=(196, 176, 140))
    for i in range(9): d.line([(W * (0.3 - i * 0.012), H * (0.7 + i * 0.035)), (W * (0.72 + i * 0.01), H * (0.7 + i * 0.035))], fill=(160, 140, 108), width=3)
    temple(d, W * 0.51, H * 0.7, 380, (240, 224, 192), cols=6, shade=(150, 116, 96))
    d.polygon([(W * 0.51 - 24, H * 0.7 - 300), (W * 0.51, H * 0.7 - 344), (W * 0.51 + 24, H * 0.7 - 300)], fill=(214, 172, 86))
    for x, hh in ((0.08, 230), (0.17, 180), (0.86, 200), (0.94, 250)): cypress(d, W * x, H * 0.86, hh, (58, 74, 48))
    pine(d, W * 0.26, H * 0.82, 170, (70, 92, 54), (72, 52, 38))
    hills(im, ridge_line(W, H * 0.97, H * 0.05, 14, 75), (66, 58, 38))
    save("banner-mark201f.webp", finish(to_arr(im), 77, wobble=3.0, vignette=0.42, crackle=0.1), q=82, kind="banner")

def banner_harbour():
    """FIN 201: the harbour at Ostia, where the money comes in."""
    W, H = 960, 640
    a = banner_base(W, H, [(0, (98, 116, 160)), (0.34, (226, 168, 124)), (0.54, (252, 218, 150)), (0.545, (120, 150, 156)), (1, (44, 84, 104))], (0.62, 0.5))
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    path = np.exp(-((x - W * 0.62) / (W * 0.07 * (1 + (y - H * 0.54) / (H * 0.2)))) ** 2) * (y > H * 0.545) * (0.55 + 0.45 * np.sin(y * 0.9 + np.sin(x * 0.05) * 3))
    a += path[..., None] * rgb((120, 96, 40))
    im = to_img(a); d = ImageDraw.Draw(im)
    hills(im, np.minimum(ridge_line(W, H * 0.56, H * 0.08, 5, 81), H * 0.545), (150, 132, 150))
    # the pharos
    lx = W * 0.2; ly = H * 0.62
    for i, (wd, hh) in enumerate(((66, 120), (50, 96), (34, 70))):
        d.rectangle([lx - wd, ly - hh, lx + wd, ly], fill=(232, 216, 186)); d.rectangle([lx + wd * 0.3, ly - hh, lx + wd, ly], fill=(190, 168, 140)); ly -= hh
    d.ellipse([lx - 18, ly - 40, lx + 18, ly - 4], fill=(255, 190, 90))
    d.polygon([(0, H * 0.62), (W * 0.34, H * 0.62), (W * 0.4, H * 0.68), (0, H * 0.7)], fill=(160, 138, 110))
    for i in range(7): d.ellipse([W * (0.02 + i * 0.045), H * 0.635, W * (0.05 + i * 0.045), H * 0.7], fill=(72, 100, 108))
    def ship(sx, sy, s, sail):
        d.polygon([(sx - 120 * s, sy - 30 * s), (sx + 130 * s, sy - 30 * s), (sx + 160 * s, sy - 64 * s), (sx + 104 * s, sy + 18 * s), (sx - 96 * s, sy + 18 * s), (sx - 150 * s, sy - 70 * s)], fill=(86, 54, 38))
        d.line([(sx, sy - 30 * s), (sx, sy - 236 * s)], fill=(70, 46, 34), width=max(2, int(7 * s)))
        d.polygon([(sx - 104 * s, sy - 216 * s), (sx + 104 * s, sy - 216 * s), (sx + 92 * s, sy - 84 * s), (sx - 92 * s, sy - 84 * s)], fill=sail)
        for k in (-52, 0, 52): d.line([(sx + k * s, sy - 216 * s), (sx + k * 0.9 * s, sy - 84 * s)], fill=tuple(int(c * 0.82) for c in sail), width=max(1, int(4 * s)))
        for k in range(-4, 5): d.line([(sx + k * 24 * s, sy), (sx + k * 24 * s - 22 * s, sy + 50 * s)], fill=(60, 40, 30), width=max(1, int(4 * s)))
    ship(W * 0.82, H * 0.66, 0.5, (226, 208, 172)); ship(W * 0.58, H * 0.84, 1.0, (150, 42, 34))
    for i in range(6):
        yy = H * (0.72 + i * 0.05); d.line([(W * (0.05 + (i % 3) * 0.3), yy), (W * (0.2 + (i % 3) * 0.3), yy)], fill=(150, 176, 176), width=3)
    save("banner-fin201.webp", finish(to_arr(im), 83, wobble=3.0, vignette=0.42, crackle=0.1), q=82, kind="banner")

def banner_treasury():
    """FIN 201 Final: the treasury in the Temple of Saturn at the head of the Forum, where every account is settled."""
    W, H = 960, 640
    a = banner_base(W, H, [(0, (78, 96, 108)), (0.38, (206, 168, 112)), (0.6, (246, 220, 150)), (1, (246, 220, 150))], (0.5, 0.44))
    im = to_img(a); d = ImageDraw.Draw(im)
    hills(im, ridge_line(W, H * 0.64, H * 0.1, 5, 91), (148, 146, 122))
    # the paved way and the steps
    d.polygon([(W * 0.36, H * 0.74), (W * 0.64, H * 0.74), (W * 0.98, H), (W * 0.02, H)], fill=(190, 172, 132))
    for i in range(8): d.line([(W * (0.36 - i * 0.043), H * (0.74 + i * 0.033)), (W * (0.64 + i * 0.043), H * (0.74 + i * 0.033))], fill=(154, 136, 100), width=3)
    d.rectangle([W * 0.2, H * 0.66, W * 0.8, H * 0.74], fill=(214, 196, 160)); d.rectangle([W * 0.2, H * 0.7, W * 0.8, H * 0.74], fill=(176, 156, 122))
    # eight tall columns under a deep entablature
    d.rectangle([W * 0.21, H * 0.2, W * 0.79, H * 0.27], fill=(238, 224, 190)); d.rectangle([W * 0.21, H * 0.255, W * 0.79, H * 0.27], fill=(170, 146, 112))
    d.polygon([(W * 0.2, H * 0.2), (W * 0.5, H * 0.07), (W * 0.8, H * 0.2)], fill=(226, 208, 172)); d.polygon([(W * 0.27, H * 0.19), (W * 0.5, H * 0.095), (W * 0.73, H * 0.19)], fill=(150, 118, 92))
    d.rectangle([W * 0.25, H * 0.27, W * 0.75, H * 0.66], fill=(66, 54, 44))
    for i in range(8):
        x = W * (0.235 + i * 0.0757); d.rectangle([x - 14, H * 0.27, x + 14, H * 0.66], fill=(242, 230, 200)); d.rectangle([x + 4, H * 0.27, x + 14, H * 0.66], fill=(192, 172, 142))
        d.rectangle([x - 19, H * 0.27, x + 19, H * 0.286], fill=(226, 208, 172)); d.rectangle([x - 19, H * 0.644, x + 19, H * 0.66], fill=(226, 208, 172))
    # the bronze door, ajar, and the strongboxes on the steps
    d.rectangle([W * 0.46, H * 0.42, W * 0.54, H * 0.66], fill=(130, 96, 44)); d.rectangle([W * 0.5, H * 0.42, W * 0.54, H * 0.66], fill=(236, 190, 96))
    for x, wd, col in ((0.33, 58, (106, 74, 46)), (0.4, 44, (124, 88, 52)), (0.63, 62, (106, 74, 46))):
        bx = W * x; by = H * 0.79
        d.rectangle([bx - wd, by - 44, bx + wd, by], fill=col); d.rectangle([bx - wd, by - 52, bx + wd, by - 40], fill=(86, 58, 36))
        d.rectangle([bx - 7, by - 34, bx + 7, by - 16], fill=(214, 172, 86))
    for i in range(9): d.ellipse([W * 0.36 + i * 13, H * 0.728 - (i % 3) * 5, W * 0.36 + i * 13 + 15, H * 0.742 - (i % 3) * 5], fill=(226, 186, 92))
    for x, hh in ((0.07, 240), (0.14, 190), (0.88, 210), (0.95, 250)): cypress(d, W * x, H * 0.88, hh, (60, 76, 50))
    hills(im, ridge_line(W, H * 0.98, H * 0.04, 14, 93), (64, 58, 40))
    save("banner-fin201f.webp", finish(to_arr(im), 91, wobble=3.0, vignette=0.42, crackle=0.1), q=82, kind="banner")


# ---------------------------------------------------------------- the other places (stand-ins, same hand as the camp)
def columns(d, xs, y0, y1, w, colour, shade):
    for x in xs:
        d.rectangle([x - w / 2, y0, x + w / 2, y1], fill=colour); d.rectangle([x + w * 0.12, y0, x + w / 2, y1], fill=shade)
        d.rectangle([x - w * 0.72, y0 - w * 0.28, x + w * 0.72, y0], fill=colour); d.rectangle([x - w * 0.72, y1, x + w * 0.72, y1 + w * 0.3], fill=shade)

def wartable():
    """The commander's tent at night: a long table, a map, one lamp."""
    W, H = 1920, 1080
    a = vgrad(H, W, [(0, (38, 26, 22)), (0.45, (74, 48, 34)), (0.62, (96, 62, 40)), (1, (40, 28, 22))])
    im = to_img(a); d = ImageDraw.Draw(im)
    for i in range(9):                                                              # the tent's hanging cloth
        x0 = i * W / 8 - 60; d.polygon([(x0, 0), (x0 + W / 8, 0), (x0 + W / 8 + 30, H * 0.56), (x0 + 30, H * 0.56)], fill=(92 + (i % 2) * 16, 34 + (i % 2) * 8, 28))
    d.rectangle([0, H * 0.56, W, H * 0.6], fill=(54, 34, 24))
    d.polygon([(W * 0.08, H * 0.74), (W * 0.92, H * 0.74), (W * 1.04, H), (-W * 0.04, H)], fill=(104, 72, 42))          # the table
    d.polygon([(W * 0.2, H * 0.78), (W * 0.8, H * 0.78), (W * 0.88, H * 0.98), (W * 0.12, H * 0.98)], fill=(216, 190, 138))  # the map
    for (x, y, r, c) in ((0.34, 0.86, 60, (150, 132, 92)), (0.52, 0.83, 90, (168, 146, 100)), (0.66, 0.9, 50, (150, 132, 92))): d.ellipse([W * x - r * 1.8, H * y - r * 0.5, W * x + r * 1.8, H * y + r * 0.5], fill=c)
    for x, col in ((0.3, RED), (0.47, RED), (0.6, (60, 52, 92)), (0.71, RED)): d.polygon([(W * x - 14, H * 0.86), (W * x, H * 0.8), (W * x + 14, H * 0.86)], fill=col)
    d.rectangle([W * 0.49, H * 0.5, W * 0.51, H * 0.66], fill=(40, 28, 20)); d.ellipse([W * 0.47, H * 0.44, W * 0.53, H * 0.54], fill=(255, 214, 130))
    a = to_arr(im); a = glow(a, W * 0.5, H * 0.5, 620, (255, 196, 110), 0.5); a = glow(a, W * 0.5, H * 0.86, 520, (255, 214, 150), 0.18)
    save("scene-wartable.webp", finish(a, 91, wobble=5.0, vignette=0.75, crackle=0.07))

def library():
    """A room of scrolls: pigeonhole shelves, a reading lamp, a high window."""
    W, H = 1920, 1080
    a = vgrad(H, W, [(0, (70, 52, 40)), (0.7, (112, 82, 56)), (1, (62, 44, 32))])
    im = to_img(a); d = ImageDraw.Draw(im); rng = np.random.default_rng(93)
    for bx in (0.02, 0.68):                                                         # two walls of pigeonholes
        x0, x1 = W * bx, W * (bx + 0.3); d.rectangle([x0, H * 0.08, x1, H * 0.86], fill=(74, 50, 34))
        for r in range(7):
            for c in range(6):
                cx0 = x0 + 14 + c * (x1 - x0 - 14) / 6; cy0 = H * 0.1 + r * H * 0.108
                d.rectangle([cx0, cy0, cx0 + (x1 - x0) / 6 - 14, cy0 + H * 0.09], fill=(44, 30, 22))
                for k in range(int(rng.integers(2, 5))): d.ellipse([cx0 + 8 + k * 16, cy0 + H * 0.04, cx0 + 24 + k * 16, cy0 + H * 0.085], fill=(214, 190, 142) if (r + c + k) % 3 else (176, 60, 44))
    d.rectangle([W * 0.42, H * 0.1, W * 0.58, H * 0.5], fill=(250, 220, 160)); columns(d, [W * 0.4, W * 0.6], H * 0.1, H * 0.86, 44, (206, 188, 160), (150, 130, 106))
    d.polygon([(0, H * 0.86), (W, H * 0.86), (W, H), (0, H)], fill=(96, 70, 48))
    d.polygon([(W * 0.3, H * 0.9), (W * 0.7, H * 0.9), (W * 0.76, H), (W * 0.24, H)], fill=(128, 92, 58)); d.polygon([(W * 0.4, H * 0.92), (W * 0.6, H * 0.92), (W * 0.63, H * 0.99), (W * 0.37, H * 0.99)], fill=(226, 206, 160))
    a = to_arr(im); a = glow(a, W * 0.5, H * 0.3, 700, (255, 220, 160), 0.42)
    save("scene-library.webp", finish(a, 95, wobble=4.5, vignette=0.7, crackle=0.08))

def colosseum():
    """The arena from the sand: tiers of arches, an awning, the afternoon sky."""
    W, H = 1920, 1080
    a = vgrad(H, W, [(0, (88, 110, 164)), (0.3, (226, 168, 128)), (0.46, (250, 212, 150)), (1, (220, 186, 130))])
    a = glow(a, W * 0.74, H * 0.36, 560, (255, 230, 170), 0.4)
    im = to_img(a); d = ImageDraw.Draw(im)
    for t, (y0, y1, col, n) in enumerate(((0.3, 0.44, (196, 170, 134), 22), (0.44, 0.58, (176, 150, 116), 18), (0.58, 0.72, (156, 130, 98), 15))):
        sag = 40 - t * 12
        d.polygon([(0, H * y0 - sag), (W * 0.5, H * y0), (W, H * y0 - sag), (W, H * y1), (0, H * y1)], fill=col)
        for i in range(n):
            x = (i + 0.5) * W / n; aw = W / n * 0.56; top = H * y0 + 26 - sag * abs(x - W / 2) / (W / 2) * 0.6
            d.rectangle([x - aw / 2, top + aw / 2, x + aw / 2, H * y1 - 6], fill=(74, 52, 42)); d.ellipse([x - aw / 2, top, x + aw / 2, top + aw], fill=(74, 52, 42))
    for i in range(12): d.polygon([(i * W / 11 - 80, H * 0.25), (i * W / 11 + 80, H * 0.25), (i * W / 11, H * 0.31)], fill=RED if i % 2 else CREAM)   # the awning's edge
    g = to_img(vgrad(H, W, [(0, (214, 186, 132)), (0.72, (214, 186, 132)), (1, (150, 120, 76))])); m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).rectangle([0, int(H * 0.72), W, H], fill=255); im.paste(g, (0, 0), m)
    d = ImageDraw.Draw(im); d.ellipse([W * 0.2, H * 0.8, W * 0.8, H * 1.1], fill=(226, 200, 148))
    a = to_arr(im); a = glow(a, W * 0.5, H * 0.9, 760, (255, 232, 180), 0.2)
    save("scene-colosseum.webp", finish(a, 97, wobble=5.0, vignette=0.6, crackle=0.07))

def market():
    """A street of stalls: striped awnings, amphorae, a colonnade in the sun."""
    W, H = 1920, 1080
    a = vgrad(H, W, [(0, (104, 128, 176)), (0.3, (236, 190, 140)), (0.5, (250, 220, 164)), (1, (206, 172, 124))])
    a = glow(a, W * 0.18, H * 0.34, 520, (255, 232, 176), 0.42)
    im = to_img(a); d = ImageDraw.Draw(im)
    d.rectangle([0, H * 0.3, W, H * 0.7], fill=(214, 178, 132)); columns(d, [W * (0.06 + i * 0.11) for i in range(9)], H * 0.34, H * 0.68, 40, (236, 220, 190), (176, 150, 120))
    d.rectangle([0, H * 0.27, W, H * 0.31], fill=(168, 78, 54))
    for i, (x, w, col) in enumerate(((0.14, 0.2, RED), (0.4, 0.18, (60, 96, 120)), (0.63, 0.2, OCHRE), (0.87, 0.2, (92, 40, 84)))):
        x0, x1 = W * (x - w / 2), W * (x + w / 2)
        for k in range(8): d.polygon([(x0 + k * (x1 - x0) / 8, H * 0.5), (x0 + (k + 1) * (x1 - x0) / 8, H * 0.5), (x0 + (k + 1) * (x1 - x0) / 8 + 18, H * 0.6), (x0 + k * (x1 - x0) / 8 + 18, H * 0.6)], fill=col if k % 2 else CREAM)
        d.rectangle([x0 + 10, H * 0.72, x1 + 10, H * 0.8], fill=(120, 84, 52)); d.rectangle([x0 + 10, H * 0.6, x0 + 20, H * 0.8], fill=(84, 58, 38)); d.rectangle([x1, H * 0.6, x1 + 10, H * 0.8], fill=(84, 58, 38))
        for k in range(4): d.ellipse([x0 + 34 + k * (x1 - x0) / 4.6, H * 0.66, x0 + 78 + k * (x1 - x0) / 4.6, H * 0.74], fill=(184, 96, 60) if (i + k) % 2 else (206, 170, 92))
    g = to_img(vgrad(H, W, [(0, (196, 164, 118)), (0.8, (196, 164, 118)), (1, (120, 94, 62))])); m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).rectangle([0, int(H * 0.8), W, H], fill=255); im.paste(g, (0, 0), m)
    a = to_arr(im); a = glow(a, W * 0.2, H * 0.6, 700, (255, 226, 170), 0.16)
    save("scene-market.webp", finish(a, 99, wobble=5.0, vignette=0.6, crackle=0.08))

def curia():
    """The senate house: tiers of benches, a bronze door, light from high windows."""
    W, H = 1920, 1080
    a = vgrad(H, W, [(0, (84, 62, 52)), (0.5, (170, 132, 100)), (1, (92, 66, 48))])
    im = to_img(a); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, H * 0.5], fill=(150, 44, 36)); d.rectangle([0, H * 0.44, W, H * 0.5], fill=(204, 156, 76))
    for i in range(5): d.rectangle([W * (0.1 + i * 0.2) - 60, H * 0.04, W * (0.1 + i * 0.2) + 60, H * 0.26], fill=(252, 226, 168))
    columns(d, [W * (0.02 + i * 0.16) for i in range(7)], H * 0.06, H * 0.5, 52, (234, 220, 196), (170, 150, 128))
    d.rectangle([W * 0.43, H * 0.16, W * 0.57, H * 0.5], fill=(112, 78, 40)); d.rectangle([W * 0.495, H * 0.16, W * 0.505, H * 0.5], fill=(60, 40, 20))
    for t in range(4):                                                              # benches stepping down to the floor
        y = H * (0.5 + t * 0.09); inset = W * (0.02 + t * 0.06)
        d.polygon([(inset, y), (W * 0.36, y), (W * 0.4, y + H * 0.09), (inset - 30, y + H * 0.09)], fill=(214 - t * 14, 196 - t * 14, 168 - t * 14))
        d.polygon([(W - inset, y), (W * 0.64, y), (W * 0.6, y + H * 0.09), (W - inset + 30, y + H * 0.09)], fill=(196 - t * 14, 178 - t * 14, 150 - t * 14))
    d.polygon([(W * 0.36, H * 0.5), (W * 0.64, H * 0.5), (W * 0.76, H), (W * 0.24, H)], fill=(120, 96, 78))
    for k in range(6): d.polygon([(W * 0.5 - (k % 2) * 0, H * (0.52 + k * 0.08)), (W * 0.5 + 60 + k * 22, H * (0.56 + k * 0.08)), (W * 0.5, H * (0.6 + k * 0.08)), (W * 0.5 - 60 - k * 22, H * (0.56 + k * 0.08))], fill=(150, 44, 36) if k % 2 else (226, 210, 180))
    a = to_arr(im); a = glow(a, W * 0.5, H * 0.14, 760, (255, 226, 170), 0.36)
    save("scene-curia.webp", finish(a, 101, wobble=4.5, vignette=0.72, crackle=0.09))

def gate():
    """The city gate at dusk: two towers, an arch, torches, the road in."""
    W, H = 1920, 1080
    a = vgrad(H, W, [(0, (44, 50, 96)), (0.34, (150, 96, 110)), (0.56, (238, 168, 110)), (0.66, (250, 206, 140)), (1, (120, 92, 66))])
    a = glow(a, W * 0.5, H * 0.6, 600, (255, 214, 140), 0.5)
    im = to_img(a); d = ImageDraw.Draw(im)
    hills(im, ridge_line(W, H * 0.64, H * 0.1, 7, 103), (104, 86, 110))
    wall = (92, 72, 60); dark = (58, 44, 38)
    d.rectangle([0, H * 0.42, W, H * 0.8], fill=wall)
    for x in range(0, W, 64): d.rectangle([x, H * 0.38, x + 36, H * 0.42], fill=wall)
    for tx in (0.36, 0.64):
        d.rectangle([W * tx - 130, H * 0.16, W * tx + 130, H * 0.8], fill=(108, 86, 72)); d.rectangle([W * tx + 40, H * 0.16, W * tx + 130, H * 0.8], fill=(80, 62, 52))
        for k in range(5): d.rectangle([W * tx - 130 + k * 58, H * 0.12, W * tx - 100 + k * 58, H * 0.16], fill=(108, 86, 72))
        d.rectangle([W * tx - 16, H * 0.3, W * tx + 16, H * 0.4], fill=dark)
    d.rectangle([W * 0.36 + 130, H * 0.3, W * 0.64 - 130, H * 0.8], fill=(100, 80, 66))
    d.ellipse([W * 0.435, H * 0.4, W * 0.565, H * 0.64], fill=(252, 214, 150)); d.rectangle([W * 0.435, H * 0.52, W * 0.565, H * 0.8], fill=(252, 214, 150))
    d.polygon([(W * 0.435, H * 0.8), (W * 0.565, H * 0.8), (W * 0.74, H), (W * 0.26, H)], fill=(170, 140, 104))
    g = Image.new("RGB", (W, H), (70, 58, 44)); m = Image.new("L", (W, H), 0); md = ImageDraw.Draw(m); md.polygon([(0, H * 0.8), (W * 0.435, H * 0.8), (W * 0.26, H), (0, H)], fill=255); md.polygon([(W, H * 0.8), (W * 0.565, H * 0.8), (W * 0.74, H), (W, H)], fill=255); im.paste(g, (0, 0), m)
    d = ImageDraw.Draw(im)
    for tx in (0.3, 0.7): d.rectangle([W * tx - 5, H * 0.5, W * tx + 5, H * 0.64], fill=dark); d.ellipse([W * tx - 20, H * 0.45, W * tx + 20, H * 0.52], fill=(255, 196, 96))
    a = to_arr(im)
    for tx in (0.3, 0.7): a = glow(a, W * tx, H * 0.48, 260, (255, 180, 90), 0.55)
    save("scene-gate.webp", finish(a, 105, wobble=5.0, vignette=0.68, crackle=0.08))

JOBS = [
    ("tex-marble.webp", lambda: save("tex-marble.webp", marble(512, (233, 226, 213), (140, 136, 132), (16, 16, 18), 5), 84, "texture")),
    ("tex-marble-dark.webp", lambda: save("tex-marble-dark.webp", marble(512, (40, 34, 30), (150, 124, 84), (12, 10, 9), 6, 0.4), 84, "texture")),
    ("tex-bronze.webp", lambda: save("tex-bronze.webp", bronze(384, 7), 84, "texture")),
    ("tex-parchment.webp", lambda: save("tex-parchment.webp", parchment(512, 8), 84, "texture")),
    ("tex-cloth.webp", lambda: save("tex-cloth.webp", cloth(256, 9), 86, "texture")),
    ("scene-atrium.webp", atrium), ("scene-camp.webp", camp), ("scene-triumph.webp", triumph),
    ("scene-wartable.webp", wartable), ("scene-library.webp", library), ("scene-colosseum.webp", colosseum), ("scene-market.webp", market), ("scene-curia.webp", curia), ("scene-gate.webp", gate),
    ("banner-mark201.webp", banner_forum), ("banner-mark201f.webp", banner_capitol), ("banner-fin201.webp", banner_harbour), ("banner-fin201f.webp", banner_treasury),
]

made = {}
if os.path.exists(LIST):
    try: made = json.load(open(LIST, encoding="utf-8"))
    except Exception: made = {}
for name, job in JOBS:
    if ONLY and not any(o in name for o in ONLY): continue
    exists = os.path.exists(os.path.join(OUT, name))
    if exists and name not in made: print(f"  {name:28s} kept (a supplied picture)"); continue
    if exists and not FORCE and not ONLY: continue
    job()
json.dump(dict(sorted(made.items())), open(LIST, "w", encoding="utf-8", newline="\n"), indent=1)
print(f"{len(made)} placeholder picture(s) listed in app/art/placeholders.json")
