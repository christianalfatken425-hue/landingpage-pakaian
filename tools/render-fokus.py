"""Foto dekat hoodie dan kargo untuk halaman penutup: versi tajam dan versi buram, keduanya di atas putih polos.

Jalankan dari akar proyek: python tools/render-fokus.py (butuh numpy dan opencv-python-headless). Hasilnya di public/fokus/.
"""
from pathlib import Path

import cv2
import numpy as np

SOURCE, OUT = Path("elemen untuk pakaian"), Path("public/fokus")
NEAR = {"hoodie": (.4, .25), "kargo": (.55, .3)}  # titik (x, y) yang paling dekat ke fokus; makin jauh makin buram


def on_white(image):
    """Latar studio yang abu-abu dan tidak rata dijadikan putih, supaya foto menyatu dengan kertas halaman."""
    h, w = image.shape[:2]
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
    plain = (lab[..., 0] > 80) & (np.hypot(lab[..., 1], lab[..., 2]) < 5)
    yy, xx = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]
    terms = np.stack([xx ** i * yy ** j for i in range(4) for j in range(4 - i)], -1)
    pick = plain & (np.random.default_rng(1).random((h, w)) < .1)
    studio = (terms @ np.linalg.lstsq(terms[pick], image[pick], rcond=None)[0]).clip(.7, 1)
    return np.clip(image / studio * 1.02, 0, 1).astype(np.float32)


def out_of_focus(image, near):
    h, w = image.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    far = np.hypot(xx / w - near[0], (yy / h - near[1]) * h / w)
    levels = [cv2.GaussianBlur(image, (0, 0), sigma, borderType=cv2.BORDER_REPLICATE) for sigma in (7, 14, 26)]
    at = np.clip((far - .1) / .35, 0, 1.999)
    low = at.astype(int)
    stack = np.stack(levels + levels[-1:])
    mix = (at - low)[..., None]
    return stack[low, yy, xx] * (1 - mix) + stack[low + 1, yy, xx] * mix


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for name, near in NEAR.items():
        photo = np.fromfile(SOURCE / f"{name}.jpg", np.uint8)
        sharp = on_white(cv2.imdecode(photo, cv2.IMREAD_COLOR).astype(np.float32) / 255)
        blurred = cv2.resize(out_of_focus(sharp, near).astype(np.float32), (432, 576), interpolation=cv2.INTER_AREA)
        for suffix, art, quality in (("tajam", sharp, 86), ("buram", blurred, 88)):
            cv2.imwrite(str(OUT / f"{name}-{suffix}.webp"), np.uint8(art * 255), [cv2.IMWRITE_WEBP_QUALITY, quality])
