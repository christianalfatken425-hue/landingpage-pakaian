"""Foto sepasang sepatu -> public/sepatu/{nama}.webp (panggung diam) dan {nama}-putar.webp (bingkai ruangan berputar ke sepatu berikutnya),
dan {nama}-lepas.webp (sepasang tanpa latar, untuk halaman padu padan).

Jalankan dari akar proyek: python tools/render-sepatu.py   (butuh numpy dan opencv-python-headless)
Sepatu depan di foto dipisahkan dan diberi kedalaman; cerminnya menjadi pasangannya di atas balok kayu buatan.
Empat panggung berdiri di tepi lantai putar, masing-masing berselisih 90 derajat.
"""
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np

SOURCE = Path("elemen baju polosan/cowo/sepatu")
OUT = Path("public/sepatu")
FILES = {"putih": "", "hitam": " (2)", "zaitun": " (3)", "khaki": " (4)"}  # urutannya sama dengan src/products.js
TOE_RIGHT = {"zaitun", "khaki"}
# Sisi foto milik sepatu depan (mengikuti tepi yang menutupi sepatu belakang dan tepi bawah solnya)
FRONT_SIDE = {
    "hitam": [(330, 622), (333, 608), (345, 597), (346, 590), (352, 578), (365, 565), (383, 549), (400, 538), (430, 521), (450, 514), (470, 505), (491, 492), (497, 481), (513, 472), (522, 464), (535, 453), (555, 445), (560, 434), (568, 427), (580, 431), (588, 418), (598, 401), (607, 399), (612, 404), (621, 390), (622, 378), (636, 370), (645, 374), (652, 358), (660, 343), (668, 341), (676, 345), (680, 330), (682, 317), (692, 308), (700, 309), (708, 297), (718, 297), (724, 301), (735, 285), (750, 270), (760, 265), (775, 263), (785, 250), (785, 0), (1152, 0), (1152, 545), (1022, 560), (1015, 571), (1000, 583), (970, 596), (920, 612), (870, 630), (820, 650), (780, 668), (740, 684), (700, 697), (650, 705), (600, 709), (540, 711), (490, 709), (445, 705), (410, 699), (380, 690), (357, 680), (342, 667), (335, 652), (332, 637)],
    "zaitun": [(436, 0), (436, 333), (447, 337), (453, 343), (460, 341), (468, 351), (472, 357), (481, 368), (492, 368), (498, 377), (497, 384), (505, 393), (515, 391), (525, 400), (523, 410), (534, 420), (540, 414), (552, 424), (550, 434), (560, 441), (570, 436), (581, 446), (579, 455), (590, 462), (597, 458), (605, 463), (609, 470), (625, 479), (634, 489), (635, 494), (650, 501), (675, 511), (700, 526), (716, 535), (735, 545), (750, 558), (762, 570), (770, 582), (773, 600), (771, 617), (766, 632), (755, 644), (730, 656), (690, 667), (640, 674), (590, 677), (540, 675), (490, 670), (450, 661), (405, 645), (360, 624), (310, 602), (250, 584), (200, 565), (189, 557), (182, 525), (170, 490), (0, 480), (0, 0)],
    "khaki": [(560, 0), (520, 300), (506, 345), (506, 357), (503, 365), (512, 368), (520, 370), (533, 384), (535, 391), (533, 398), (545, 402), (560, 410), (569, 420), (569, 428), (565, 432), (580, 434), (595, 441), (605, 452), (604, 459), (615, 464), (627, 474), (632, 481), (650, 490), (670, 499), (700, 506), (720, 512), (735, 523), (745, 535), (751, 548), (757, 560), (761, 580), (763, 600), (760, 606), (747, 618), (737, 626), (720, 635), (710, 637), (680, 648), (672, 649), (655, 659), (622, 665), (610, 665), (582, 676), (555, 679), (520, 684), (490, 684), (475, 680), (450, 681), (425, 675), (395, 671), (380, 665), (360, 652), (346, 637), (342, 622), (325, 602), (289, 602), (285, 619), (272, 621), (250, 616), (244, 600), (227, 608), (212, 609), (197, 599), (190, 592), (170, 590), (162, 577), (151, 574), (145, 550), (120, 540), (0, 540), (0, 0)],
    "putih": [(366, 595), (370, 585), (378, 572), (390, 555), (405, 538), (425, 523), (450, 513), (475, 503), (495, 493), (505, 489), (515, 482), (515, 475), (525, 467), (540, 460), (541, 454), (552, 450), (560, 452), (565, 442), (566, 433), (575, 428), (585, 433), (592, 420), (593, 411), (605, 403), (613, 403), (620, 393), (621, 388), (632, 379), (640, 381), (646, 368), (647, 362), (655, 351), (668, 350), (671, 332), (680, 325), (692, 317), (700, 313), (690, 250), (690, 0), (1152, 0), (1152, 570), (1010, 572), (1004, 580), (1000, 597), (985, 608), (955, 619), (915, 629), (880, 633), (855, 631), (840, 626), (815, 626), (800, 642), (790, 657), (765, 671), (730, 680), (710, 685), (642, 695), (622, 693), (565, 688), (545, 685), (490, 676), (450, 666), (415, 651), (390, 637), (372, 622), (366, 607)],
}
PHOTO_TILT, TILT = 20, 28  # derajat kamera di atas lantai: di foto, dan di halaman
HALF_WIDTH, LENGTH = 105, 630  # setengah tebal sepatu di foto, dan panjang semua sepatu di panggung
# Tata letak panggung (satuan = piksel foto): balok kayu panjang x tinggi x tebal, posisi (x, z), putaran
BEAM, BEAM_AT, BEAM_TURN = (700, 190, 260), (80, -180), -22
FRONT_AT, FRONT_TURN = (-110, 0, 230), 6
BACK_TURN, BACK_SHIFT = 8, 10
LIGHT = .42, -.3  # geser bayangan per satuan tinggi
RING = 760  # jari-jari lantai putar
FAR, VIEW, TARGET = 3000, 1270, (196, 0)  # jarak kamera, lebar pandangan, titik (tinggi, z) yang dipandang
MAP = 900
FRAMES, COLUMNS = 24, 4  # bingkai tiap seperempat putaran dan jumlah kolom lembarannya. Sama dengan src/Shoes.jsx


def backdrop(lab, away):
    """Warna studio tanpa sepatu: permukaan halus yang dicocokkan ke piksel latar saja."""
    h, w = away.shape
    yy, xx = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]
    terms = np.stack([xx ** i * yy ** j for i in range(5) for j in range(5 - i)], -1)
    pick = away & (np.random.default_rng(1).random(away.shape) < .08)
    fit = np.linalg.lstsq(terms[pick], lab[pick], rcond=None)[0]
    return (terms @ fit).astype(np.float32)


def cut_out(image):
    """Alpha kedua sepatu di foto; bayangan di bawah sol masih bisa ikut."""
    lab = cv2.cvtColor(image.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
    h, w = lab.shape[:2]
    away = np.ones((h, w), bool)
    away[int(h * .2):int(h * .88), int(w * .05):int(w * .97)] = False
    studio = backdrop(lab, away)
    for _ in range(3):  # latar di sekitar sepatu ikut dipakai begitu terbukti polos
        away = np.abs(lab - studio).max(-1) < 3
        away = cv2.erode(away.astype(np.uint8), np.ones((9, 9))) > 0
        studio = backdrop(lab, away)
    diff = lab - studio
    smooth = cv2.GaussianBlur(lab, (0, 0), 1)
    detail = cv2.GaussianBlur(np.hypot(cv2.Sobel(smooth[..., 0], cv2.CV_32F, 1, 0), cv2.Sobel(smooth[..., 0], cv2.CV_32F, 0, 1)), (0, 0), 5)
    chroma = np.hypot(diff[..., 1], diff[..., 2])
    mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    sure = (chroma > 6) | (diff[..., 0] > 2.6) | (detail > 14)
    mask[sure] = cv2.GC_PR_FGD
    mask[cv2.erode(sure.astype(np.uint8), np.ones((9, 9))) > 0] = cv2.GC_FGD
    mask[away & (detail < 3)] = cv2.GC_BGD
    cv2.grabCut(image, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    solid = np.isin(mask, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    _, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
    solid = np.isin(labels, 1 + np.flatnonzero(stats[1:, cv2.CC_STAT_AREA] > 8000)).astype(np.uint8)
    contours, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    solid = cv2.drawContours(np.zeros_like(solid), contours, -1, 1, -1)
    return np.clip((cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 1.8) - .5) * 2 + .1, 0, 1)


def clean_rim(color, solid, inset):
    """Piksel tepi tercampur warna latar: ganti dengan warna sepatu terdekat yang berjarak `inset` px di dalam."""
    core = cv2.erode(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * inset + 1, 2 * inset + 1)))
    _, labels = cv2.distanceTransformWithLabels(1 - core, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    inner = np.zeros((labels.max() + 1, 3), np.float32)
    inner[labels[core > 0]] = color[core > 0]
    return np.where(core[..., None] > 0, color, inner[labels])


def front_shoe(name, key):
    """Sepatu depan saja (warna 0..1, alpha), dibalik bila perlu supaya ujungnya selalu di kiri."""
    image = cv2.imread(str(SOURCE / f"Gemini_Generated_Image_4b6a1487a1244a1f{key}.jpeg"))
    keep = cv2.fillPoly(np.zeros(image.shape[:2], np.float32), [np.int32(FRONT_SIDE[name])], 1)
    alpha = cut_out(image) * cv2.GaussianBlur(keep, (0, 0), .8)
    _, labels, stats, _ = cv2.connectedComponentsWithStats((alpha > .5).astype(np.uint8))
    alpha *= cv2.dilate((labels == 1 + stats[1:, cv2.CC_STAT_AREA].argmax()).astype(np.uint8), np.ones((3, 3)))
    color = image.astype(np.float32) / 255
    return (color[:, ::-1], alpha[:, ::-1]) if name in TOE_RIGHT else (color, alpha)


def shoe_points(color, alpha, detail):
    """Foto -> titik dunia (x kanan, y tinggi, z ke arah kamera) + warna. Titik tengah tapaknya di (0, 0, 0)."""
    solid = (alpha > .55).astype(np.uint8)
    color = clean_rim(color, solid, 3)
    columns = np.flatnonzero(solid.any(0))
    # Garis tapak di foto: makin rendah berarti makin dekat ke kamera. Ujung sepatu yang membulat diurus penampangnya
    lowest = np.array([np.flatnonzero(solid[:, x])[-1] for x in columns], np.float32)
    middle = slice(len(columns) // 5, -len(columns) // 12)
    slope, start = np.polyfit(columns[middle], cv2.dilate(lowest[:, None], np.ones((61, 1)))[middle, 0], 1)
    sin, cos = np.sin(np.radians(PHOTO_TILT)), np.cos(np.radians(PHOTO_TILT))
    # Penampang menggembung: pinggir atas/kiri/kanan berada di tengah tebal sepatu, sisi dekat di depannya
    padded = cv2.copyMakeBorder(solid, 1, 1, 1, 1, cv2.BORDER_CONSTANT)
    for x, low in zip(columns, lowest):
        padded[int(low) - 30:, x + 1] = padded[int(low) - 45, x + 1]
    near = np.minimum(cv2.distanceTransform(padded, cv2.DIST_L2, 5)[1:-1, 1:-1] / 130, 1)
    back = cv2.GaussianBlur(HALF_WIDTH * (1 - np.sqrt(1 - (1 - near) ** 2)), (0, 0), 3)
    size = (solid.shape[1] * detail, solid.shape[0] * detail)
    grow = lambda art, how: cv2.resize(art, size, interpolation=how)
    solid, color, back = grow(solid.astype(np.float32), cv2.INTER_CUBIC) > .5, grow(color, cv2.INTER_CUBIC).clip(0, 1), grow(back, cv2.INTER_LINEAR)
    yy, xx = np.nonzero(solid)
    steep = np.hypot(np.gradient(back, axis=1), np.gradient(back, axis=0))[yy, xx] * detail
    count = np.clip(np.ceil(steep), 1, 12).astype(int)
    which = np.repeat(np.arange(len(yy)), count)
    spread = (np.arange(len(which)) - np.repeat(np.cumsum(count) - count, count) + .5) / count[which] - .5
    # Sisi dekat, sisi jauh tepat di belakangnya, lalu pinggiran yang menyambung keduanya
    near = back[yy, xx][which] + spread * steep[which] / detail
    rim = np.flatnonzero((solid & (cv2.erode(solid.astype(np.uint8), np.ones((3, 3))) == 0))[yy, xx])
    steps = 90 * detail
    bridge = (back[yy, xx][rim][:, None] * (1 - np.linspace(0, 2, steps)) + HALF_WIDTH * np.linspace(0, 2, steps)).ravel()
    which = np.concatenate([which, which, np.repeat(rim, steps)])
    away = np.concatenate([near, 2 * HALF_WIDTH - near, bridge])
    x, y = xx[which] / detail, yy[which] / detail
    low = slope * x + start
    points = np.stack([x, (low - y - away * sin) / cos, low / sin - away], 1)
    above = points[:, 1] > -10  # yang jatuh di bawah lantai hanyalah sisa bayangan di foto
    points, color = points[above], color[yy, xx][which][above]
    points[:, 1] = np.maximum(points[:, 1], 0)
    points *= LENGTH / np.ptp(columns)
    base = points[points[:, 1] < 30]
    points[:, [0, 2]] -= (base.min(0) + base.max(0))[[0, 2]] / 2
    return points.astype(np.float32), color.astype(np.float32)


def turned(points, angle):
    c, s = np.cos(np.radians(angle)), np.sin(np.radians(angle))
    return points @ np.float32([[c, 0, -s], [0, 1, 0], [s, 0, c]])


def soft_shadow(points, lift=0):
    """Peta kepekatan bayangan (satu piksel = 2 satuan) di bidang setinggi `lift`: rapat di kontak, makin lembut dari bagian yang tinggi."""
    clear = np.ones((MAP, MAP), np.float32)
    for low, high, blur, strength in ((-1, 14, 5, .62), (14, 60, 14, .3), (60, 150, 30, .26), (150, 700, 52, .24)):
        part = points[(points[:, 1] - lift > low) & (points[:, 1] - lift <= high)]
        height = part[:, 1] - lift
        px = ((part[:, 0] + LIGHT[0] * height) / 2 + MAP / 2).astype(int).clip(0, MAP - 1)
        py = ((part[:, 2] + LIGHT[1] * height) / 2 + MAP / 2).astype(int).clip(0, MAP - 1)
        cover = np.zeros((MAP, MAP), np.float32)
        cover[py, px] = 1
        cover = cv2.morphologyEx(cover, cv2.MORPH_CLOSE, np.ones((9, 9)))
        clear *= 1 - strength * cv2.GaussianBlur(cover, (0, 0), blur)
    return 1 - clear


def sample(art, p):
    """Baca peta bayangan di titik dunia p, bilinear."""
    x, y = (np.clip(p[:, i] / 2 + MAP / 2, 0, MAP - 1.001) for i in (0, 2))
    i, j = x.astype(int), y.astype(int)
    x, y = x - i, y - j
    return (art[j, i] * (1 - x) + art[j, i + 1] * x) * (1 - y) + (art[j + 1, i] * (1 - x) + art[j + 1, i + 1] * x) * y


def noise(*coords):
    """Derau halus 3D dari jumlah gelombang acak yang tetap."""
    rng = np.random.default_rng(7)
    total = 0
    for _ in range(9):
        direction = rng.normal(size=3)
        total = total + np.sin(sum(d * c for d, c in zip(direction, coords)) + rng.uniform(0, 6.3))
    return total / 3


def wood(p, face):
    """Warna kayu di titik p (koordinat balok). Lingkar tahun dan seratnya menyambung dari sisi ke ujung balok."""
    x, y, z = p.T
    warp = noise(x / 170, y / 70, z / 70)
    radius = np.hypot(y + 120 + 8 * noise(x / 240, x / 300, 0 * x), z - 70) + 5 * warp
    ring = (radius / 11 + .25 * noise(x / 60, y / 25, z / 25)) % 1
    grain = ring ** 3 * (1 - np.clip((ring - .93) / .07, 0, 1))
    fibre = noise(x / 28, y * 1.1, z * 1.1) * .6 + noise(x / 9, y * 2.3, z * 2.3) * .4
    end = face == 0
    pores = np.where(end, noise(y * 1.7, z * 1.7, y * .9) * .35, fibre)
    tone = .38 * grain + .07 * pores + .06 * warp
    color = np.float32([.50, .69, .84]) * (1 - tone)[:, None] ** np.float32([1.5, 1.15, .8])  # BGR
    # Pinggir balok sedikit tumpul: garis terang tipis lalu menggelap
    room = np.sort(np.stack([np.where(face == i, 1e3, BEAM[i] / 2 - np.abs(p[:, i])) for i in range(3)]), 0)[0] + 1.2 * noise(x / 13, y / 13, z / 13)
    color *= (1 + .16 * np.exp(-((room - 3) / 2.2) ** 2) - .3 * np.exp(-(np.maximum(room, 0) / 1.6)))[:, None]
    return color


def build(name, detail):
    """Satu panggung: sepatu depan di lantai, pasangannya (cermin) di atas balok kayu."""
    color, alpha = front_shoe(name, FILES[name])
    points, paint = shoe_points(color, alpha, detail)
    lower = turned(points, FRONT_TURN) + np.float32(FRONT_AT)
    upper = turned(points * np.float32([-1, 1, 1]), BACK_TURN) + np.float32([BEAM_AT[0] + BACK_SHIFT, BEAM[1], BEAM_AT[1]])
    grid = np.stack(np.meshgrid(*(np.arange(-size / 2, size / 2, 2) for size in BEAM)), -1).reshape(-1, 3).astype(np.float32)
    block = turned(grid, BEAM_TURN) + np.float32([BEAM_AT[0], BEAM[1] / 2, BEAM_AT[1]])
    # Peta: lantai, lalu permukaan atas balok
    maps = soft_shadow(np.concatenate([lower, upper, block])), soft_shadow(upper, BEAM[1])
    return np.concatenate([lower, upper]), np.concatenate([paint, paint]), maps, -1 if name in TOE_RIGHT else 1


def render(stage, width, height):
    """Gambar ruangan putih (BGR 0..1). stage = [(panggung, sudutnya di lantai putar)]."""
    zoom = width / VIEW
    sin, cos = np.sin(np.radians(TILT)), np.cos(np.radians(TILT))
    yy, xx = np.mgrid[:height, :width].astype(np.float32)
    rx, ry = ((xx + .5) - width / 2) / zoom, (height / 2 - (yy + .5)) / zoom
    # Kamera di jarak FAR memandang TARGET; arah sinar per piksel
    eye = np.float32([0, TARGET[0] + FAR * sin, TARGET[1] + FAR * cos])
    ray = np.stack([rx, ry * cos - FAR * sin, -ry * sin - FAR * cos], -1).reshape(-1, 3) / FAR
    picture = np.ones((height * width, 3), np.float32)
    nearest = np.full(height * width, 1e9, np.float32)
    ground = eye + ray * (-eye[1] / ray[:, 1:2])
    shade = np.zeros(height * width, np.float32)
    for (points, paint, maps, flip), angle in stage:
        mist = np.clip((abs(angle) - 38) / 42, 0, 1)  # panggung yang menjauh larut ke putih
        mist = mist * mist * (3 - 2 * mist)
        if mist == 1:
            continue
        home = lambda p: turned(p + np.float32([0, 0, RING]), -angle) - np.float32([0, 0, RING])
        mirror = np.float32([flip, 1, 1])
        shade = np.maximum(shade, sample(maps[0], home(ground) * mirror) * (1 - mist))
        # Balok: potong sinar dengan kotak
        shift = np.float32([BEAM_AT[0], BEAM[1] / 2, BEAM_AT[1]])
        start = turned(home(eye[None]) * mirror - shift, -BEAM_TURN)
        aim = turned(turned(ray, -angle) * mirror, -BEAM_TURN)
        aim = np.where(np.abs(aim) < 1e-6, 1e-6, aim)
        one, two = (-np.float32(BEAM) / 2 - start) / aim, (np.float32(BEAM) / 2 - start) / aim
        enter, leave = np.minimum(one, two), np.maximum(one, two).min(1)
        face, at = enter.argmax(1), enter.max(1)
        hit = np.flatnonzero((at < leave) & (at < nearest))
        p = start + aim[hit] * at[hit, None]
        side = face[hit]
        tint = wood(p, side) * np.choose(side, [.80, 1.06, .93])[:, None]
        spot = turned(p, BEAM_TURN) + shift
        top = side == 1
        tint[top] *= (1 - sample(maps[1], spot[top]))[:, None]
        tint[~top] *= (1 - .45 * np.exp(-spot[~top, 1] / 22))[:, None]
        picture[hit] = tint + (1 - tint) * mist
        nearest[hit] = at[hit]
        # Sepatu: titik diproyeksikan, yang terdekat menang
        world = turned(points * mirror + np.float32([0, 0, RING]), angle) - np.float32([0, 0, RING])
        rel = world - eye
        ahead = (-rel[:, 1] * sin - rel[:, 2] * cos) / FAR
        px = (rel[:, 0] / ahead * zoom + width / 2).astype(int)
        py = (height / 2 - (rel[:, 1] * cos - rel[:, 2] * sin) / ahead * zoom).astype(int)
        ok = np.flatnonzero((px >= 0) & (px < width) & (py >= 0) & (py < height))
        order = ok[np.argsort(np.clip((2 - ahead[ok]) * 32000, 0, 65535).astype(np.uint16), kind="stable")]
        flat = py[order] * width + px[order]
        layer, close = np.zeros((height * width, 4), np.float32), np.full(height * width, 1e9, np.float32)
        layer[flat, :3], layer[flat, 3], close[flat] = paint[order], 1, ahead[order]
        layer, close = layer.reshape(height, width, 4), close.reshape(height, width)
        body = cv2.morphologyEx(layer[..., 3], cv2.MORPH_CLOSE, np.ones((5, 5))) > 0
        for _ in range(3):  # tutup lubang sebesar titik
            mean = cv2.blur(layer, (3, 3))
            hole = body & (layer[..., 3] == 0) & (mean[..., 3] > 0)
            layer[hole] = mean[hole] / mean[hole, 3:]
            close = np.where(hole, cv2.erode(close, np.ones((3, 3))), close)
        layer, close = layer.reshape(-1, 4), close.reshape(-1)
        show = np.flatnonzero((layer[:, 3] > 0) & (close < nearest))
        picture[show] = layer[show, :3] * (1 - mist) + mist
        nearest[show] = close[show]
    bare = nearest > 1e8
    picture[bare] = (1 - np.maximum(shade[bare] - .01, 0))[:, None] ** np.float32([.97, .99, 1])
    picture = picture.reshape(height, width, 3)
    # Tepi gambar larut ke putih, lebih lebar selagi panggungnya lewat di sana
    soft = .04 + .16 * min(min(abs(angle) for _, angle in stage) / 30, 1)
    edge = np.minimum(np.minimum(xx, width - 1 - xx) / (soft * width), np.minimum(yy, height - 1 - yy) / (.03 * height)).clip(0, 1)[..., None]
    return 1 - (1 - picture) * edge * edge * (3 - 2 * edge)


def shrink(art, size):
    return (cv2.resize(art, size, interpolation=cv2.INTER_AREA).clip(0, 1) * 255).round().astype(np.uint8)


def still(name):
    cv2.imwrite(str(OUT / f"{name}.webp"), shrink(render([(build(name, 3), 0)], 2800, 2100), (1400, 1050)), [cv2.IMWRITE_WEBP_QUALITY, 86])


def loose_pair(name):
    """Sepatu depan dan kembarannya sedikit di belakang, tanpa latar."""
    color, alpha = front_shoe(name, FILES[name])
    x, y, w, h = cv2.boundingRect((alpha > .02).astype(np.uint8))
    alpha = alpha[y:y + h, x:x + w, None]
    color = clean_rim(color[y:y + h, x:x + w].copy(), (alpha[..., 0] > .5).astype(np.uint8), 2)
    right, up = round(w * .2), round(h * .2)
    out = np.zeros((h + up, w + right, 4), np.float32)
    out[:h, right:] = np.dstack([color * .82, alpha])
    front = out[up:, :w]
    cover = alpha + front[..., 3:] * (1 - alpha)
    front[..., :3] = (color * alpha + front[..., :3] * front[..., 3:] * (1 - alpha)) / np.maximum(cover, 1e-4)
    front[..., 3:] = cover
    size = 640, round(640 * out.shape[0] / out.shape[1])
    small = cv2.resize(out, size, interpolation=cv2.INTER_AREA)
    canvas = np.zeros((480, 640, 4), np.float32)  # semua berdiri di garis lantai yang sama
    canvas[-size[1]:] = small
    cv2.imwrite(str(OUT / f"{name}-lepas.webp"), np.uint8(np.clip(canvas, 0, 1) * 255), [cv2.IMWRITE_WEBP_QUALITY, 88])


def sweep(job):
    """Sebagian bingkai putaran dari `name` ke `after`. Lajunya sudah melambat di awal dan akhir."""
    name, after, numbers = job
    here, there = build(name, 1), build(after, 1)
    pictures = []
    for number in numbers:
        turn = (1 - np.cos(np.pi * (number + 1) / (FRAMES + 1))) * 45
        pictures.append(shrink(render([(here, -turn), (there, 90 - turn)], 1200, 900), (800, 600)))
    return pictures


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    names = list(FILES)
    with Pool(6) as pool:
        stills = pool.map_async(still, names, chunksize=1)
        pool.map(loose_pair, names)
        jobs = [(name, names[(i + 1) % len(names)], range(half, half + FRAMES // 2)) for i, name in enumerate(names) for half in (0, FRAMES // 2)]
        parts = pool.map(sweep, jobs, chunksize=1)
        stills.get()
    for i, name in enumerate(names):
        cells = np.stack(parts[2 * i] + parts[2 * i + 1]).reshape(-1, COLUMNS, 600, 800, 3)
        cv2.imwrite(str(OUT / f"{name}-putar.webp"), np.vstack([np.hstack(row) for row in cells]), [cv2.IMWRITE_WEBP_QUALITY, 78])
