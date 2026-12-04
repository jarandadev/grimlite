"""Genera las texturas de papel de las fichas (public/textures/*.webp).

Sustituyen al ruido que el navegador generaba con `feTurbulence` en cada ficha:
una imagen pequeña que se descarga una vez y se reutiliza es más rápida y se
ve igual en todas. Las dos comparten el mismo grano (mismo patrón): el
pergamino lleva además manchas; el recordatorio, solo un grano más suave.

Uso: python scripts/paper-texture.py
"""

from pathlib import Path

import numpy as np
from PIL import Image

SIZE = 256
OUT = Path(__file__).resolve().parent.parent / "public" / "textures"
rng = np.random.default_rng(7)


def noise(scale: float, octaves: int) -> np.ndarray:
    """Ruido fractal periódico (se repite sin costuras) en [0, 1]."""
    fy = np.fft.fftfreq(SIZE)[:, None]
    fx = np.fft.fftfreq(SIZE)[None, :]
    f = np.sqrt(fx**2 + fy**2)
    total = np.zeros((SIZE, SIZE))
    amp = 1.0
    for o in range(octaves):
        band = scale * 2**o
        mask = np.exp(-(((f - band) / (band * 0.6)) ** 2))
        white = np.fft.fft2(rng.standard_normal((SIZE, SIZE)))
        layer = np.real(np.fft.ifft2(white * mask))
        total += amp * layer / layer.std()
        amp *= 0.5
    total -= total.min()
    return total / total.max()


grain = noise(0.33, 2)  # grano fino, el mismo en las dos
stains = noise(0.012, 5)  # manchas grandes del pergamino


def save(name: str, rgb: tuple[int, int, int], alpha: np.ndarray) -> None:
    a = np.clip(alpha, 0, 1)
    img = np.zeros((SIZE, SIZE, 4), dtype=np.uint8)
    img[..., 0], img[..., 1], img[..., 2] = rgb
    img[..., 3] = (a * 255).round().astype(np.uint8)
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{name}.webp"
    Image.fromarray(img, "RGBA").save(path, "WEBP", quality=82, method=6)
    print(path.name, path.stat().st_size, "bytes")


# Pergamino: manchas marrones suaves y motas del grano.
parchment = np.maximum(
    np.clip((stains - 0.38) * 1.1, 0, 1) * 0.75,
    np.clip((grain - 0.55) * 1.6, 0, 1) * 0.35,
)
save("parchment", (107, 74, 30), parchment)

# Recordatorio: el mismo grano, gris y más tenue (disco blanco).
save("reminder", (76, 76, 76), np.clip((grain - 0.55) * 1.6, 0, 1) * 0.2)
