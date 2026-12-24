"""Dua orang di poster halaman fashion, diwarnai ulang untuk tiap warna hoodie. Hasilnya di public/poster/.

Jalankan dari akar proyek: python tools/render-poster.py (butuh numpy dan opencv-python-headless)
Orang depan dari public/model.webp; orang yang membelakangi kamera dipotong dari tools/poster-asal.png, satu-satunya foto tampak belakang.
shortcut: poster asalnya cuma 259x451, jadi orang belakang harus tetap buram; ganti sumbernya kalau ada foto belakang yang besar.
"""
from pathlib import Path

import cv2
import numpy as np

OUT = Path("public/poster")
COLORS = ["hitam", "abu", "krem", "cokelat", "marun", "zaitun", "sage", "navy"]
ZOOM = 4
# Semua titik dalam piksel gambar asalnya
BACK = [(0, 195), (4, 182), (10, 170), (18, 159), (30, 151), (42, 145), (41, 139), (37, 137), (35, 130), (30, 127), (31, 120), (32, 110),
        (28, 103), (28, 95), (22, 91), (21, 86), (25, 73), (32, 63), (45, 55), (58, 53), (70, 57), (82, 63), (89, 72), (92, 85), (91, 113),
        (120, 115), (129, 118), (132, 128), (134, 138), (139, 147), (145, 153), (152, 158), (158, 166), (164, 176), (169, 188), (172, 200),
        (175, 215), (177, 230), (178, 245), (179, 258), (179, 275), (177, 290), (173, 305), (168, 317), (163, 328), (158, 333), (152, 336),
        (147, 345), (144, 350), (141, 358), (144, 375), (146, 395), (149, 412), (150, 430), (151, 451), (88, 451), (83, 429), (79, 451),
        (12, 451), (12, 432), (16, 408), (18, 385), (20, 358), (22, 345), (20, 336), (18, 328), (15, 336), (18, 344), (13, 352), (15, 362),
        (15, 382), (13, 385), (10, 382), (7, 374), (4, 375), (5, 382), (9, 388), (16, 396), (13, 398), (0, 393)]
BACK_CLOTH = [(91, 113), (65, 115), (57, 120), (51, 127), (48, 137), (42, 143), (30, 145), (0, 160), (-9, 369), (0, 369), (9, 366), (15, 359),
              (19, 340), (20, 362), (40, 366), (80, 367.5), (110, 366), (130, 363), (141, 359), (141, 350), (150, 351), (200, 330), (200, 100)]
FRONT_CLOTH = [(60, 134), (99, 126), (112, 140), (114, 156), (126, 165), (140, 171), (145, 176), (151, 173), (162, 161), (175, 149), (180, 141),
               (173, 130), (169, 118), (170, 105), (240, 100), (336, 200), (336, 440), (264, 481), (200, 491), (150, 492), (100, 489), (72, 485),
               (56, 494), (52, 497), (30, 501), (18, 505), (0, 505), (0, 200)]


def area(points, shape, soft):
    mask = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(mask, [np.round(np.float32(points) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), soft)


def lab_of(bgr):
    return cv2.cvtColor(bgr.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)


def fabric(color):
    image = cv2.imread(f"public/hoodie/{color}-depan.webp", cv2.IMREAD_UNCHANGED)[400:800, 220:520]
    return np.median(lab_of(image[..., :3])[image[..., 3] > 250], axis=0)


def back_man():
    image = cv2.imread("tools/poster-asal.png")[:448, :184]  # baris terbawah berisi garis biru
    marks = np.zeros(image.shape[:2], np.uint8)
    cv2.circle(marks, (85, 207), 5, 255, -1)
    marks[256:281, 40:86] = 255
    image = cv2.inpaint(image, marks, 4, cv2.INPAINT_TELEA)
    # Warna latar yang merembes di tepi diganti warna badannya sendiri
    inside = cv2.erode((area(BACK, image.shape, .3) > .5).astype(np.uint8), np.ones((3, 3), np.uint8), iterations=3, borderValue=1)
    image = cv2.inpaint(image, 1 - inside, 3, cv2.INPAINT_TELEA)
    image = cv2.resize(image, None, fx=ZOOM, fy=ZOOM, interpolation=cv2.INTER_CUBIC)
    image = cv2.GaussianBlur(image, (0, 0), 3)
    scale = lambda points: np.float32(points) * ZOOM
    return image, area(scale(BACK), image.shape, 5), area(scale(BACK_CLOTH), image.shape, 5)


def front_man():
    image = cv2.imread("public/model.webp", cv2.IMREAD_UNCHANGED)
    lab = lab_of(image[..., :3])
    skin = np.clip((lab[..., 2] - 5) / 6, 0, 1)
    return image[..., :3], image[..., 3] / 255, area(FRONT_CLOTH, image.shape, .6) * (1 - skin)


def recolor(image, alpha, cloth, target):
    """Lipatan kain tetap: terang tiap piksel dihitung dari selisihnya terhadap terang rata-rata kain asal."""
    lab = lab_of(image)
    light = lab[..., 0]
    base = np.median(light[(cloth > .95) & (alpha > .95)])
    fold = (light - base) * np.interp(target[0], [10, 80], [.75, 1.15])
    new = target[0] + fold
    new = np.where(new < 12, 12 * np.exp((new - 12) / 12), new)  # bayangan mendekati hitam tanpa terpotong
    shade = np.clip(new / target[0], .35, 1.15)[..., None]
    dyed = np.dstack([np.clip(new, 0, 97), shade * target[1:]]).astype(np.float32)
    mixed = lab + (dyed - lab) * cloth[..., None]
    bgr = np.clip(cv2.cvtColor(mixed.astype(np.float32), cv2.COLOR_LAB2BGR), 0, 1)
    return np.round(np.dstack([bgr, alpha]) * 255).astype(np.uint8)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    people = {"depan": (front_man(), 90), "belakang": (back_man(), 80)}
    for color in COLORS:
        for side, (person, quality) in people.items():
            cv2.imwrite(str(OUT / f"{color}-{side}.webp"), recolor(*person, fabric(color)), [cv2.IMWRITE_WEBP_QUALITY, quality])
