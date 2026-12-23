"""Foto baju polos -> dua gambar transparan untuk rel: tampak depan dan deretan bingkai saat menghadap ke depan, lengkap dengan gantungan.

Jalankan dari akar proyek: python tools/potong-baju.py [hoodie|celana] (tanpa pilihan: semua; butuh numpy dan opencv-python-headless)
Bentuk 3D-nya digembungkan dari foto depan, karena foto samping aslinya tidak ada.
"""
import sys
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np

SOURCE = Path("elemen baju polosan/cowo")
OUT = Path("public")
FILES = {"hoodie": {
    "krem": "bd17d9f5a958098f (2)", "zaitun": "bd17d9f5a958098f (3)", "navy": "bd17d9f5a958098f (4)", "hitam": "bd17d9f5a958098f",
    "cokelat": "e6fa699f2aa707a3 (2)", "abu": "e6fa699f2aa707a3 (3)", "sage": "e6fa699f2aa707a3 (4)", "marun": "e6fa699f2aa707a3",
}, "celana": {
    "abu": "1cd6eea02e809533 (2)", "krem": "1cd6eea02e809533", "hitam": "5369d9486fedd647 (2)", "khaki": "5369d9486fedd647 (3)", "zaitun": "5369d9486fedd647",
}}
HEIGHT, FRONT = 1000, 740  # kanvas; rasio depan 200:270 seperti di rail.css
HOOK = 95  # tinggi kait di atas tudung
FRAMES, FRAME_W, FRAME_H = 12, 480, 680  # harus sama dengan rail.js dan .side di index.css
UNIT = .6  # skala bingkai; sisa tinggi di bawah untuk lengan yang membesar karena dekat
BAR, WIRE = 72, 1.5  # gantungan celana: tinggi palang, tebal kawat dibanding kait hoodie
REST = 68  # derajat putaran saat menggantung di rel
WAIST, LEG = 56, 20  # setengah tebal celana (px): pinggang di gantungan, lalu menipis ke kaki
CAMERA, EYE, POINTS = 2100, 480, 2600  # jarak dan tinggi mata, titik per baris


def trim_shadow(cloth, dense):
    """Cahaya datang dari kiri atas, jadi bayangan menempel di kanan (dan bawah, bila ditranspos): ujung tiap baris mundur ke kain yang pekat."""
    cloth = cloth.copy()
    for row, solid in zip(cloth, dense):
        ends = np.flatnonzero(np.diff(np.append(row, False).astype(np.int8)) == -1)
        for end in ends:
            hits = np.flatnonzero(solid[max(end - 30, 0):end + 1])
            if len(hits):
                row[max(end - 30, 0) + hits[-1] + 1:end + 1] = False
    return cloth


def cut_out(image, kind):
    """Alpha 0..1. Bayangan di latar tidak berwarna: kain berwarna dipilah dari warnanya, hitam/abu dari gelapnya."""
    lab = cv2.cvtColor(image.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
    border = np.concatenate([lab[:40].reshape(-1, 3), lab[:, :12].reshape(-1, 3), lab[:, -12:].reshape(-1, 3)])
    diff = cv2.GaussianBlur(lab - np.median(border, axis=0), (0, 0), 1.2)
    chroma, dark = np.hypot(diff[..., 1], diff[..., 2]), -diff[..., 0]
    center = np.s_[500:800, 300:560] if kind == "hoodie" else np.s_[200:380, 320:540]
    middle, bright = np.median(chroma[center]), np.median(dark[center]) < 15
    mask = np.full(image.shape[:2], cv2.GC_PR_BGD, np.uint8)
    mask[(chroma > 4) | (dark > 14)] = cv2.GC_PR_FGD
    mask[(chroma > 7) | (dark > 30)] = cv2.GC_FGD
    mask[(chroma < 1.8) & (dark < 6)] = cv2.GC_BGD
    cv2.grabCut(image, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    speck = 5
    if kind == "celana" and np.median(dark[center]) > 35:  # celana gelap: bayangannya jauh lebih terang dari kain; tali di ujung kaki ikut dibuang
        level = dark / np.median(dark[center])
        solid, speck = trim_shadow(trim_shadow(level > .64, level > .8).T, level.T > .8).T, 13
    elif middle < 5:
        solid = np.isin(mask, (cv2.GC_FGD, cv2.GC_PR_FGD))
    else:  # kain terang memantulkan warnanya ke bayangan, jadi yang gelap harus lebih berwarna
        solid = (chroma > middle * .4 + dark.clip(0) * .12 * bright) | (dark > 50)
    solid = solid.astype(np.uint8)
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, np.ones((speck, speck), np.uint8))
    _, labels, stats, _ = cv2.connectedComponentsWithStats(solid)
    solid = (labels == 1 + stats[1:, cv2.CC_STAT_AREA].argmax()).astype(np.uint8)
    contours, _ = cv2.findContours(solid, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    solid = cv2.drawContours(np.zeros_like(solid), contours, -1, 1, -1)
    solid = cv2.erode(solid, np.ones((3, 3), np.uint8)).astype(np.float32)
    return np.clip((cv2.GaussianBlur(solid, (0, 0), 1.6) - .5) * 2.2 + .5, 0, 1)


def hook(width, bar=None):
    """Kait logam yang puncaknya menyentuh tepi atas, tepat di tengah. bar = (kiri, kanan): palang untuk celana."""
    scale, c, bottom = 4, width / 2, BAR if bar else HOOK + 90
    turn = np.radians(np.arange(-200, 91, 4))
    curve = np.stack([c + 23 * np.cos(turn), 28 + 23 * np.sin(turn)], 1)
    points = np.vstack([curve, [[c, 62], [c, bottom]]])
    canvas = np.zeros((HEIGHT * scale, width * scale, 4), np.uint8)
    paths = [points]
    if bar:
        paths += [np.array([[bar[0], bottom], [bar[1], bottom]])] + [np.array([[x, bottom], [x, HOOK + 26]]) for x in bar]
    for thick, shade, shift in ((9, 70, 0), (6, 150, -.6), (2.4, 235, -1.4)):
        cv2.polylines(canvas, [((path + shift) * scale).astype(np.int32) for path in paths], False, (shade, shade, shade, 255), round(thick * scale * (WIRE if bar else 1)), cv2.LINE_AA)
    return cv2.resize(canvas, (width, HEIGHT), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def over(top, bottom):
    alpha = top[..., 3:] + bottom[..., 3:] * (1 - top[..., 3:])
    color = (top[..., :3] * top[..., 3:] + bottom[..., :3] * bottom[..., 3:] * (1 - top[..., 3:])) / np.maximum(alpha, 1e-6)
    return np.dstack([color, alpha])


def sleeve_gap(alpha):
    """Jarak mendatar tiap piksel lengan kanan ke celah di antara lengan itu dan badan; besar di tempat lain."""
    gap = np.full(alpha.shape, 1e4, np.float32)
    for row, cloth in enumerate(alpha):
        columns = np.flatnonzero(cloth)
        holes = np.flatnonzero(np.diff(columns) > 1)
        if len(holes):
            start = columns[holes[-1] + 1]
            if columns[-1] - start < alpha.shape[1] * .35:
                gap[row, start:columns[-1] + 1] = np.arange(1, columns[-1] - start + 2)
    return gap


def volume(garment):
    """Titik-titik kulit 3D hoodie: tiap baris foto dilingkari badan lonjong dan dua lengan bulat.

    Mengembalikan posisi xyz (x=0 di sumbu gantungan, z ke arah depan), arah permukaan, warna, dan terang (lipatan ketiak gelap).
    """
    h, w = garment.shape[:2]
    alpha = garment[..., 3] > .5
    left = np.array([r.argmax() if r.any() else w / 2 for r in alpha], np.float32)
    right = np.array([w - 1 - r[::-1].argmax() if r.any() else w / 2 for r in alpha], np.float32)
    left, right = (cv2.GaussianBlur(e[:, None], (1, 9), 0)[:, 0] for e in (left, right))
    ys = np.arange(0, h - 1, .6)
    s = (ys / h)[:, None]
    lo, hi = (np.interp(ys, np.arange(h), e)[:, None] for e in (left, right))
    x = lo + np.maximum(hi - lo, 2) * np.linspace(0, 1, 1400)
    edge = np.minimum(x - lo, hi - x)

    arm = np.clip((s - .2) / .3, 0, 1)
    arm = arm * arm * (3 - 2 * arm)  # lengan memisah halus dari bahu
    radius = np.interp(s, [.3, 1], [.115, .095]) * w
    v = np.clip((x - (lo + hi) / 2) / np.maximum((hi - lo) / 2 - 1.6 * radius * arm, 1), -1, 1)
    body = np.interp(s, [0, .12, .3, .5, .85, 1], [.05, .12, .16, .17, .16, .14]) * w * (1 - np.abs(v) ** 2.3) ** .5
    sleeve = arm * radius * np.clip(1 - (edge / radius - 1) ** 2, 0, 1) ** .5
    z = cv2.GaussianBlur(np.maximum(body, sleeve).astype(np.float32), (0, 0), sigmaX=14, sigmaY=24)
    # Sisi dalam lengan yang jauh terlihat saat menyamping, jadi ditutup juga; 3 piksel di dalam kain supaya tanpa serpihan.
    inner = cv2.remap(sleeve_gap(alpha) - 3, x.astype(np.float32), np.repeat(ys[:, None], x.shape[1], 1).astype(np.float32), cv2.INTER_NEAREST)
    edge = np.minimum(edge, np.maximum(inner, 0))
    rim = np.maximum(.095 * w, 1)
    z = np.minimum(z, np.sqrt(np.clip(edge * (2 * rim - edge), 0, None)) + np.clip(edge - rim, 0, None) * 4)

    fold = 1 - .72 * arm * np.exp(-((np.minimum(x - lo, hi - x) - 1.95 * radius) / 30) ** 2)

    loop, sample, shade = np.zeros((len(ys), POINTS, 3), np.float32), np.zeros((len(ys), POINTS), np.float32), np.ones((len(ys), POINTS), np.float32)
    plain, side = np.zeros_like(shade), np.zeros_like(shade)
    for i in range(len(ys)):
        # Tudung sedikit rebah: lubangnya bidang miring, isinya menonjol di punggung.
        lean = np.interp(s[i, 0], [0, .08, .2, .32], [-.03, -.07, -.03, 0]) * w
        front = lean + z[i] * np.interp(s[i, 0], [.05, .24], [.2, 1])
        back = lean - z[i] * np.interp(s[i, 0], [0, .3], [1.4, 1])
        ring = np.concatenate([np.stack([x[i], front], 1), np.stack([x[i], back], 1)[::-1]])
        length = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(ring, axis=0).T))])
        at = np.linspace(0, length[-1], POINTS)
        loop[i, :, 0], loop[i, :, 1], loop[i, :, 2] = np.interp(at, length, ring[:, 0]), ys[i], np.interp(at, length, ring[:, 1])
        # Di sisi badan foto hanya punya beberapa piksel; ambil kain di dekatnya menurut jarak lengkung supaya tidak bergaris.
        half = length[len(x[i])]
        shade[i] = np.interp(loop[i, :, 0], x[i], fold[i])
        plain[i] = at > half
        for start, sign in ((0, 1), (half, -1), (length[-1], 1)):
            arc = np.abs(at - start)
            near = np.exp(-(arc / 45) ** 2)
            target = (lo[i, 0] if sign > 0 else hi[i, 0]) + sign * (8 + arc * .6)
            plain[i] = np.maximum(plain[i], near)
            side[i] = np.maximum(side[i], np.exp(-(arc / 80) ** 2))
            sample[i] += near * (target - loop[i, :, 0])
    sample += loop[..., 0]
    normal = np.cross(np.gradient(loop, axis=0), np.gradient(loop, axis=1))
    normal = cv2.GaussianBlur(normal, (9, 9), 0)
    normal /= np.maximum(np.linalg.norm(normal, axis=-1, keepdims=True), 1e-6)
    if normal[len(ys) // 2, POINTS // 4, 2] < 0:
        normal = -normal
    keep = cv2.remap(garment[..., 3], loop[..., 0], loop[..., 1], cv2.INTER_LINEAR) > .5
    color = cv2.remap(garment[..., :3], sample, loop[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    # Piksel tepi foto melar jadi garis di sisi lengan: haluskan, lalu beri serat dari kain polos.
    plain_x = .36 * w + .5 * loop[..., 2]  # dada kiri: di luar tali, di atas saku
    weave_y = (.48 + .08 * np.abs((s / .08) % 2 - 1)) * h * np.ones((1, POINTS))
    weave = cv2.remap(garment[..., :3], plain_x, weave_y.astype(np.float32), cv2.INTER_LINEAR)
    smooth = cv2.GaussianBlur(color, (0, 0), sigmaX=2, sigmaY=9) + weave - cv2.GaussianBlur(weave, (0, 0), 9)
    color += (smooth - color) * side[..., None]
    # Sisi dan punggung tudung memakai kain polos yang sama; fotonya di situ hanya punya isi tudung.
    plain *= np.clip((.3 - s) / .07, 0, 1)
    chest = cv2.remap(garment[..., :3], plain_x, ((.48 + .25 * s) * h * np.ones((1, POINTS))).astype(np.float32), cv2.INTER_LINEAR)
    color += (chest - color) * plain[..., None]
    loop[..., 0] -= (w - 1) / 2
    loop[..., 1] += HOOK
    return loop[keep], normal[keep], color[keep].clip(0, 1), shade[keep]


def pants_volume(garment, middle):
    """Kulit 3D celana yang tipis: menebal hanya di pinggang dekat gantungan. Keluarannya sama dengan volume()."""
    h, w = garment.shape[:2]
    solid = garment[..., 3] > .5
    span = slice(int(middle) - 60, int(middle) + 60)
    crotch = next(y for y in range(h // 5, h) if all((~solid[y + k, span]).any() for k in range(12))) + 4
    outer = np.array([(np.flatnonzero(r)[[0, -1]] if r.any() else (middle, middle)) for r in solid], np.float32)
    gaps = [np.flatnonzero(~solid[y, span]) + span.start for y in range(crotch, crotch + 8)]
    split = float(np.mean([g.mean() for g in gaps]))
    inner = np.full((h, 2), split, np.float32)  # tepi dalam kaki kiri dan kanan
    for y in range(crotch, h):
        left, right = np.flatnonzero(solid[y, :int(split)]), np.flatnonzero(solid[y, int(split):])
        inner[y] = (left[-1] if len(left) else inner[y - 1, 0], right[0] + int(split) if len(right) else inner[y - 1, 1])
    outer = cv2.GaussianBlur(outer, (1, 9), 0)
    inner[crotch:] = cv2.GaussianBlur(inner[crotch:], (1, 9), 0)

    def skin(ys, lo, hi, joined):
        """Satu tabung kain; joined 1 = pinggul utuh, menuju 0 = lekukan di antara dua kaki."""
        n = 1500
        loop, sample, shade = np.zeros((len(ys), n, 3), np.float32), np.zeros((len(ys), n), np.float32), np.ones((len(ys), n), np.float32)
        for i, y in enumerate(ys):
            x = np.linspace(lo[i], hi[i], 700)
            round_ = lambda a, b: np.clip(1 - np.abs((2 * x - a - b) / max(b - a, 1)) ** 2.6, 0, 1) ** .5
            z = round_(lo[i], hi[i])
            if joined is not None:
                z = joined[i] * z + (1 - joined[i]) * np.maximum(round_(lo[i], split), round_(split, hi[i]))
            z = z * np.interp(y / h, [0, .06, .3, 1], [WAIST, WAIST, LEG, LEG * .9])
            ring = np.concatenate([np.stack([x, z], 1), np.stack([x, -z], 1)[::-1]])
            length = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(ring, axis=0).T))])
            at = np.linspace(0, length[-1], n)
            loop[i, :, 0], loop[i, :, 1], loop[i, :, 2] = np.interp(at, length, ring[:, 0]), y, np.interp(at, length, ring[:, 1])
            sample[i] = loop[i, :, 0]
            # Sisi celana hanya beberapa piksel di foto: ambil kain di dekatnya menurut jarak lengkung supaya tidak bergaris
            for start, edge, sign in ((0, lo[i], 1), (length[len(x)], hi[i], -1), (length[-1], lo[i], 1)):
                arc = np.abs(at - start)
                near = np.exp(-(arc / 26) ** 2)
                sample[i] += near * (edge + sign * (7 + arc * .7) - loop[i, :, 0])
                if joined is None and abs(edge - split) < abs(edge - (lo[i] + hi[i] - edge)) * .6:
                    shade[i] -= .4 * np.exp(-(arc / 40) ** 2)  # sisi dalam kaki kurang cahaya
        normal = np.cross(np.gradient(loop, axis=0), np.gradient(loop, axis=1))
        normal = cv2.GaussianBlur(normal, (9, 9), 0)
        normal /= np.maximum(np.linalg.norm(normal, axis=-1, keepdims=True), 1e-6)
        if normal[len(ys) // 2, n // 4, 2] < 0:
            normal = -normal
        color = cv2.remap(garment[..., :3], sample, loop[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        return loop.reshape(-1, 3), normal.reshape(-1, 3), color.reshape(-1, 3), shade.ravel()

    at = lambda edges, ys: np.interp(ys, np.arange(h), edges)
    top, legs = np.arange(0, crotch, .6), np.arange(crotch - 1, h - 1, .6)
    parts = [skin(top, at(outer[:, 0], top), at(outer[:, 1], top), np.clip((crotch - top) / 170, 0, 1)),
             skin(legs, at(outer[:, 0], legs), at(inner[:, 0], legs), None),
             skin(legs, at(inner[:, 1], legs), at(outer[:, 1], legs), None)]
    points, normal, color, shade = (np.concatenate(part) for part in zip(*parts))
    points[:, 0] -= middle
    points[:, 1] += HOOK
    return points, normal, color.clip(0, 1), shade


def tube(path, radius, z=0.):
    """Titik-titik pipa logam sepanjang garis di bidang xy."""
    along = np.gradient(path, axis=0)
    side = np.stack([-along[:, 1], along[:, 0]], 1) / np.linalg.norm(along, axis=1)[:, None]
    ring = np.radians(np.arange(0, 360, 8))[None, :, None]
    normal = np.concatenate([side[:, None] * np.cos(ring), np.repeat(np.sin(ring), len(path), 0)], 2)
    points = np.concatenate([path[:, None], np.zeros((len(path), 1, 1))], 2) + normal * radius
    points[..., 2] += z
    return points.reshape(-1, 3), normal.reshape(-1, 3), np.full((normal.size // 3, 3), .62), np.ones(normal.size // 3)


def hook_path(bottom):
    turn = np.radians(np.arange(-200, 91, .7))
    return np.vstack([np.stack([23 * np.cos(turn), 28 + 23 * np.sin(turn)], 1),
                      np.stack([np.zeros(300), np.linspace(51, bottom, 300)], 1)])


def line(start, end):
    return np.linspace(start, end, int(np.hypot(*np.subtract(end, start)) / .5))


def pants_hanger(half):
    """Kait dan palang selebar pinggang yang kedua ujungnya masuk ke dalam pinggang celana."""
    radius = 4.2 * WIRE
    paths = [hook_path(BAR), line((-half - radius, BAR), (half + radius, BAR))] + [line((x, BAR), (x, HOOK + 26)) for x in (-half, half)]
    points, normal, color, shade = (np.concatenate(part) for part in zip(*(tube(path, radius) for path in paths)))
    shine = np.clip(normal @ np.array([-.35, -.45, .82]), 0, 1) ** 2
    return points, normal, color * (.4 + 1.05 * shine[:, None]), shade


def render(points, normals, colors, shade, turn):
    """Satu bingkai; turn 1 = menyamping di rel, 0 = menghadap depan persis seperti fotonya."""
    yaw, size = np.radians(REST * turn), 2 * UNIT
    c, s = np.cos(yaw), np.sin(yaw)
    across = points[:, 0] * (1 - .2 * turn * (points[:, 0] / (FRONT / 2)) ** 2)  # lengan merapat ke badan saat menggantung
    x, z = across * c + points[:, 2] * s, -across * s + points[:, 2] * c
    n = np.stack([normals[:, 0] * c + normals[:, 2] * s, normals[:, 1], -normals[:, 0] * s + normals[:, 2] * c], 1)
    zoom = 1 / (1 - z * turn / CAMERA)
    px = ((x * zoom) * size + FRAME_W).astype(np.int32)
    py = ((EYE + (points[:, 1] - EYE) * zoom) * size).astype(np.int32)
    ok = (n[:, 2] > -.05) & (px >= 0) & (px < 2 * FRAME_W) & (py >= 0) & (py < 2 * FRAME_H)
    # Cahaya dihitung linear lalu diubah ke sRGB, supaya bayangan tetap berwarna kain dan tidak menghitam.
    light = .5 + .58 * np.clip(n @ np.array([-.38, -.34, .86]), 0, 1)
    light *= shade * np.interp(z, [-330, 40, 330], [.45, .95, 1.04])  # makin ke belakang makin gelap
    light = light ** (1 / 2.2)
    light = 1 + (light - 1) * turn * turn * (3 - 2 * turn)  # muncul perlahan: di depan warnanya persis foto
    tint = colors / np.maximum(colors.max(1, keepdims=True), 1e-3)
    lit = colors * light[:, None] * tint ** np.clip(1.4 * (1 - light), 0, None)[:, None]  # bayangan lebih pekat warnanya, tidak abu-abu
    order = np.argsort(z[ok], kind="stable")
    flat = (py[ok] * 2 * FRAME_W + px[ok])[order]
    picture = np.zeros((4 * FRAME_H * FRAME_W, 4), np.float32)
    picture[flat, :3] = lit[ok][order]
    picture[flat, 3] = 1
    picture = picture.reshape(2 * FRAME_H, 2 * FRAME_W, 4)
    for _ in range(3):  # tutup lubang sebesar titik
        mean = cv2.blur(picture, (3, 3))
        full = cv2.morphologyEx(picture[..., 3], cv2.MORPH_CLOSE, np.ones((5, 5)))
        hole = (full > 0) & (picture[..., 3] == 0) & (mean[..., 3] > 0)
        picture[hole, :3] = mean[hole, :3] / mean[hole, 3:]
        picture[hole, 3] = 1
    picture[..., 3] = cv2.morphologyEx(picture[..., 3], cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))  # buang serpihan tipis
    picture[..., :3] *= picture[..., 3:]
    picture = cv2.resize(picture, (FRAME_W, FRAME_H), interpolation=cv2.INTER_AREA)
    picture[..., :3] /= np.maximum(picture[..., 3:], 1e-6)
    return picture


def turning(*volumes):
    """Semua bingkai putaran berjajar ke kanan, dari menyamping sampai hampir menghadap depan."""
    parts = [np.concatenate(part) for part in zip(*volumes)]
    return np.hstack([render(*parts, 1 - i / FRAMES) for i in range(FRAMES)])


def save(art, name):
    result = (np.clip(art, 0, 1) * 255).round().astype(np.uint8)
    cv2.imwrite(str(OUT / name), result, [cv2.IMWRITE_WEBP_QUALITY, 84])


def process(item):
    kind, name, key = item
    image = cv2.imread(str(SOURCE / kind / f"Gemini_Generated_Image_{key}.jpeg"))
    alpha = cut_out(image, kind)
    ys, xs = np.where(alpha > .5)
    crop = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    garment = np.dstack([image.astype(np.float32) / 255, alpha])[crop]
    h, w = garment.shape[:2]
    scale = min((HEIGHT - HOOK) / h, FRONT / w)
    garment = np.clip(cv2.resize(garment, (round(w * scale), round(h * scale)), interpolation=cv2.INTER_CUBIC), 0, 1)
    h, w = garment.shape[:2]

    canvas = np.zeros((HEIGHT, FRONT, 4), np.float32)
    if kind == "hoodie":
        x, bar, strip = (FRONT - w) // 2, None, turning(volume(garment), tube(hook_path(HOOK + 14), 4.2, -12))
    else:
        waist = np.flatnonzero(garment[30, :, 3] > .5)[[0, -1]]
        strip = turning(pants_volume(garment, waist.mean()), pants_hanger((waist[1] - waist[0]) / 2 - 24))
        x = round((FRONT - waist.sum()) / 2)
        bar = (x + waist[0] + 24, x + waist[1] - 24)
    canvas[HOOK:HOOK + h, x:x + w] = garment
    save(over(canvas, hook(FRONT, bar)), f"{kind}/{name}-depan.webp")
    save(strip, f"{kind}/{name}-putar.webp")


if __name__ == "__main__":
    kinds = sys.argv[1:] or list(FILES)
    for kind in kinds:
        (OUT / kind).mkdir(parents=True, exist_ok=True)
    with Pool(4) as pool:
        pool.map(process, [(kind, *item) for kind in kinds for item in FILES[kind].items()])
