"""Render public/pejalan.mp4: pejalan kaki dari PNG elemen, melangkah + motion blur, loop mulus.

Frame bertumpuk: separuh atas = warna (premultiplied), separuh bawah = alpha.
Butuh ffmpeg dan `pip install numpy opencv-python-headless`.
Pakai: python tools/render-pejalan.py [--cek]   (--cek: hanya simpan beberapa frame ke folder kerja)
"""
import math
import subprocess
import sys
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "elemen untuk pakaian/Gemini_Generated_Image_8cd9071d2709bfb1 (3).png"
W, H, FPS, SECONDS = 1824, 640, 15, 20
FRAMES = FPS * SECONDS
# Ruang: tinggi model = 1. Garis mata kamera di HORIZON; orang setinggi MODEL px * jarak, telapaknya makin naik makin jauh.
MODEL, HORIZON, HAZE = 855, 295, 176
SPEED = 7360  # px per putaran untuk orang di jarak 1; yang jauh otomatis tampak lebih pelan
SHUTTER, SUBFRAMES = 0.13, 10  # detik rana terbuka (makin besar makin blur), sampel per frame
FAR_LEG = np.float32([.68, .68, .68, 1])  # kaki sisi jauh lebih gelap
PAD = 110  # ruang ayunan kaki di kiri-kanan sprite

# keep/cut/fill: poligon di koordinat PNG asli. fill menambal bagian yang tertutup orang lain.
# size: tinggi badan dibanding model, hip/foot: tinggi pinggul & telapak, split: garis pemisah kaki, step: jarak antar telapak, face: arah hadap
SPRITES = {
    "wanita": dict(
        size=0.95,
        keep=[[(205, 435), (305, 435), (314, 620), (322, 748), (302, 762), (328, 800), (382, 900), (382, 958), (290, 958),
               (205, 958), (160, 958), (150, 950), (135, 925), (124, 922), (150, 905), (185, 868), (196, 830), (207, 775),
               (214, 750), (204, 740), (204, 703), (185, 713), (178, 732), (152, 728), (152, 700), (180, 680), (203, 653),
               (205, 625), (212, 580), (232, 537), (204, 520)]],
        cut=[[(250, 790), (285, 830), (300, 900), (207, 900), (227, 850), (238, 815)]],
        fill=[], hip=725, foot=952, split=[(258, 700), (258, 960)], step=170, face=-1),
    "pria": dict(
        size=1.03,
        keep=[[(535, 380), (660, 380), (660, 478), (622, 495), (634, 610), (652, 640), (664, 662), (694, 684), (692, 708),
               (668, 708), (655, 690), (636, 684), (640, 700), (647, 750), (651, 790), (656, 822), (664, 850), (680, 900),
               (690, 920), (701, 928), (697, 950), (682, 976), (455, 976), (455, 900), (540, 800)]],
        cut=[[(590, 795), (606, 795), (620, 840), (630, 885), (600, 895), (558, 865), (572, 825)]],
        fill=[], hip=690, foot=966, split=[(592, 690), (585, 980)], step=165, face=1),
    "pemuda": dict(
        size=0.99,
        keep=[[(105, 460), (180, 460), (202, 540), (196, 600), (203, 650), (180, 680), (155, 694), (155, 730), (182, 730),
               (190, 765), (200, 800), (195, 832), (165, 790), (155, 760), (136, 800), (130, 892), (105, 892), (88, 860),
               (100, 780), (108, 690)],
              [(228, 850), (238, 812), (280, 832), (264, 872), (240, 892), (224, 886)]],
        cut=[], fill=[([(150, 684), (182, 684), (186, 745), (160, 745)], 60), ([(180, 767), (200, 773), (242, 813), (228, 850), (194, 812), (180, 800)], 46)],
        hip=675, foot=884, split=[(155, 675), (165, 900)], step=125, face=-1),
    "gadis": dict(
        size=0.92,
        keep=[[(650, 465), (745, 465), (745, 530), (728, 560), (738, 640), (732, 700), (742, 740), (749, 845), (735, 892),
               (705, 892), (700, 800), (690, 795), (664, 822), (658, 780), (680, 740), (678, 709), (694, 706), (694, 680),
               (664, 660), (655, 640), (650, 570)],
              [(578, 822), (618, 818), (624, 850), (618, 890), (600, 885)]],
        cut=[], fill=[([(664, 650), (700, 650), (700, 692), (670, 692)], 95), ([(676, 690), (700, 690), (700, 790), (676, 760)], 14),
                      ([(680, 768), (650, 783), (612, 820), (622, 850), (662, 815)], 16)],
        hip=685, foot=886, split=[(700, 685), (690, 900)], step=115, face=1),
}

# (sprite, arah, jarak: 1 = sedekat model, posisi awal 0-1) dari jauh ke dekat.
# Orang yang sama selalu searah, jadi tidak pernah berpapasan dengan kembarannya.
WALKERS = [
    ("pemuda", -1, .33, .30),
    ("gadis", 1, .35, .72),
    ("wanita", -1, .41, .05),
    ("pria", 1, .43, .38),
    ("gadis", 1, .49, .12),
    ("pemuda", -1, .50, .62),
    ("wanita", -1, .54, .36),
    ("pria", 1, .56, .84),
    ("pemuda", -1, .60, .12),
    ("pria", 1, .61, .22),
    ("gadis", 1, .615, .58),
    ("wanita", -1, .62, .80),
]


def polygon_mask(shape, polygons):
    mask = np.zeros(shape, np.uint8)
    for poly in polygons:
        cv2.fillPoly(mask, [np.array(poly, np.int32)], 255)
    return cv2.GaussianBlur(mask, (0, 0), 1.2).astype(np.float32) / 255


def add_volume(layer, face):
    """Badan dibulatkan: tepi menjauh dari cahaya di kiri-depan jadi lebih gelap, sisi terang sedikit naik."""
    solid = (layer[..., 3] > .5).astype(np.uint8)
    relief = cv2.GaussianBlur(np.sqrt(np.minimum(cv2.distanceTransform(solid, cv2.DIST_L2, 5), 34) / 34), (0, 0), 5)
    side = cv2.Sobel(relief, cv2.CV_32F, 1, 0, ksize=5) / 6
    light = np.clip(.72 + .34 * relief + .5 * side * face, .55, 1.3)[..., None]
    lit = layer[..., :3] * light + .10 * np.clip(light - .8, 0, 1) * layer[..., 3:]  # baju hitam ikut menangkap cahaya
    return np.dstack([np.minimum(lit, layer[..., 3:]), layer[..., 3]])


def load_sprites():
    image = cv2.imdecode(np.fromfile(SRC, np.uint8), cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    image[..., :3] *= image[..., 3:]
    shape = image.shape[:2]
    sprites = {}
    for name, s in SPRITES.items():
        layer = image * (polygon_mask(shape, s["keep"]) * (1 - polygon_mask(shape, s["cut"])))[..., None]
        for poly, gray in s["fill"]:
            patch = polygon_mask(shape, [poly])[..., None] * np.array([gray / 255] * 3 + [1], np.float32)
            layer += patch * (1 - layer[..., 3:])
        xs = [x for poly in s["keep"] for x, _ in poly]
        x0, x1, y0, y1 = min(xs), max(xs), min(y for p in s["keep"] for _, y in p), s["foot"] + 12
        layer = cv2.copyMakeBorder(layer[y0:y1, x0:x1], 0, 0, PAD, PAD, cv2.BORDER_CONSTANT)
        layer = add_volume(layer, s["face"])
        (ax, ay), (bx, by) = s["split"]
        yy, xx = np.mgrid[: layer.shape[0], : layer.shape[1]].astype(np.float32)
        divider = ax + (yy + y0 - ay) * (bx - ax) / (by - ay) - x0 + PAD
        hip = s["hip"] - y0
        legs = np.clip((yy - hip + 10) / 2, 0, 1)  # kaki mulai sedikit di balik badan supaya tidak ada celah
        left = np.clip(divider - xx + .5, 0, 1)
        depth = np.clip((yy - hip) / (s["foot"] - s["hip"]), 0, 1.05)
        sprites[name] = dict(
            body=layer * np.clip((hip - yy) / 2, 0, 1)[..., None], left=layer * (legs * left)[..., None] * FAR_LEG,
            right=layer * (legs * (1 - left))[..., None], xx=xx[hip - 20:], yy=yy[hip - 20:], depth=depth[hip - 20:],
            center=ax - x0 + PAD, foot=s["foot"] - y0, scale=MODEL * s["size"] / (s["foot"] - y0), step=s["step"], face=s["face"])
    return sprites


def pose(s, phase):
    """Satu pose melangkah: dua kaki bertukar tempat seperti gunting, kaki yang maju terangkat dan menekuk."""
    d, swing = s["depth"], (1 - math.cos(phase)) / 2
    bob_top = 7 * math.sin(phase) ** 2
    bob = bob_top * (1 - np.clip(d, 0, 1))
    forward = math.sin(phase) * s["face"]
    height, width = s["body"].shape[:2]
    out = cv2.warpAffine(s["body"], np.float32([[1, 0, 0], [0, 1, -bob_top]]), (width, height))
    below = out[-len(d):]  # hanya baris kaki yang perlu dibengkokkan
    for part, sign, lift in (("right", -1, max(0, -forward)), ("left", 1, max(0, forward))):
        shift = sign * s["step"] * swing * d + s["face"] * 24 * lift * np.sin(np.pi * np.clip(d, 0, 1))
        leg = cv2.remap(s[part], s["xx"] - shift, s["yy"] + bob + 26 * lift * d ** 2, cv2.INTER_LINEAR)
        below += leg * (1 - below[..., 3:])
    return out


def over(canvas, layer):
    canvas *= 1 - layer[..., 3:]
    canvas += layer


def draw(canvas, sprites, walker, t):
    name, direction, near, start = walker
    s = sprites[name]
    k, foot_y = s["scale"] * near, HORIZON + (MODEL * .6) * near
    margin = 260
    span = SPEED * near  # lebih panjang dari layar: lompatan loop terjadi di luar layar
    cycles = max(1, round(span / (2 * s["step"] * k)))  # siklus bulat = loop mulus
    x = (start + direction * t) % 1 * span - margin
    if x > W + margin:
        return
    far = np.clip((.62 - near) / .3, 0, 1)
    # Bayangan: gelap di bawah telapak, lalu memanjang tipis di lantai ke arah kamera
    half = 175 * near
    x0, x1 = int(max(x - 3 * half, 0)), int(min(x + 3 * half, W))
    y0, y1 = int(foot_y - 40), int(min(foot_y + 90 * near, H))
    if x1 > x0:
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        shadow = np.zeros((*yy.shape, 4), np.float32)
        contact = .34 * np.exp(-((xx - x) / half) ** 2 * 1.6 - ((yy - foot_y) / (15 * near)) ** 2)
        long = .15 * np.exp(-((xx - x - .5 * (yy - foot_y)) / (1.3 * half)) ** 2 - ((yy - foot_y - 18 * near) / (42 * near)) ** 2)
        shadow[..., 3] = (contact + long) * (1 - .55 * far) * np.clip((H - yy) / 24, 0, 1)
        over(canvas[y0:y1, x0:x1], shadow)
    figure = pose(s, 2 * np.pi * (cycles * t + start))
    haze = .42 * far  # udara studio: makin jauh makin pucat, mendekati warna dinding
    figure[..., :3] += haze * (HAZE / 255 * figure[..., 3:] - figure[..., :3])
    if far > .1:
        figure = cv2.GaussianBlur(figure, (0, 0), 1.8 * far / k)  # di luar fokus lensa
    flip = direction * s["face"]
    height, width = s["body"].shape[:2]
    w = int(width * k) + 2
    left = int(np.floor(x - (s["center"] if flip > 0 else width - s["center"]) * k))
    origin = x - s["center"] * k * flip - left
    matrix = np.float32([[k * flip, 0, origin], [0, k, foot_y - s["foot"] * k]])
    a, b = max(left, 0), min(left + w, W)
    if b > a:
        over(canvas[:, a:b], cv2.warpAffine(figure, matrix, (w, H), flags=cv2.INTER_AREA)[:, a - left:b - left])


def render(frame):
    cv2.setNumThreads(1)
    global _sprites
    if "_sprites" not in globals():
        _sprites = load_sprites()
    total = np.zeros((H, W, 4), np.float32)
    for sub in range(SUBFRAMES):
        canvas = np.zeros_like(total)
        t = (frame / FPS + SHUTTER * sub / SUBFRAMES) / SECONDS % 1
        for walker in WALKERS:
            draw(canvas, _sprites, walker, t)
        total += canvas
    total = cv2.blur(total, (5, 1))  # meratakan jeda antar sampel supaya blur kaki tidak belang
    total = np.clip(total / SUBFRAMES * 255 + .5, 0, 255).astype(np.uint8)
    return np.vstack([total[..., :3], np.repeat(total[..., 3:], 3, axis=2)])


if __name__ == "__main__":
    with Pool(6) as pool:
        if "--cek" in sys.argv:
            for i, image in enumerate(pool.map(render, [0, 5, 10, 15, 20, 150])):
                rgb, alpha = image[:H].astype(np.float32), image[H:].astype(np.float32) / 255
                cv2.imwrite(f"cek{i}.png", rgb + 215 * (1 - alpha))
            sys.exit()
        # 1536x1080: pemutar video di banyak HP hanya sanggup sampai 1920x1088
        ffmpeg = subprocess.Popen(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H * 2}", "-r", str(FPS),
             "-i", "-", "-vf", "scale=1536:1080:out_color_matrix=bt709:out_range=tv", "-c:v", "libx264", "-preset", "slow", "-crf", "20",
             "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
             "-movflags", "+faststart", str(ROOT / "public/pejalan.mp4")], stdin=subprocess.PIPE)
        for image in pool.imap(render, range(FRAMES), chunksize=4):
            ffmpeg.stdin.write(image.tobytes())
        ffmpeg.stdin.close()
        sys.exit(ffmpeg.wait())
