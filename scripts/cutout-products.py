#!/usr/bin/env python3
"""
Product cut-out pipeline for the hero shelf.

  python3 scripts/cutout-products.py assets-src/products public/assets/images/products

For each photo in the source folder (.jpg/.jpeg/.png/.webp), it:
  1. removes the background (rembg, `isnet-general-use` model)
  2. keeps only the largest opaque shape (drops neighbouring jars' slivers)
  3. optionally retones the honey (TONE below: brightness/saturation/hue shift
     applied to warm, saturated pixels only, so kraft paper and glass stay put)
  4. trims to the jar's bounding box, with a small padding
  5. exports a transparent WebP and AVIF, at most MAX_H px tall (never upscales)

Requires rembg, which is not a project dependency. Install it once into a
local folder and point PYTHONPATH at it:
  pip install --target .tools/rembg "rembg[cpu]" scipy
  PYTHONPATH=.tools/rembg python3 scripts/cutout-products.py ...
The model (~180 MB) downloads on first run to $U2NET_HOME (default ~/.u2net).
"""
import sys
from pathlib import Path
from PIL import Image, ImageOps
try:
    import pillow_avif  # noqa: F401  (AVIF plugin for older Pillow)
except ImportError:
    pass
from rembg import remove, new_session
import numpy as np
from scipy import ndimage

MAX_H = 800        # shelf jars render ≤ ~330 CSS px tall, so this covers 2× screens
PAD = 0.02          # padding around the trimmed jar, as a fraction of its height

# Per-file honey retouch: (brightness ×, saturation ×, hue shift in degrees)
TONE = {}          # e.g. {'acacia': (1.2, 0.9, 10)}; empty, the supplied photos need no retouch


def keep_largest(cut):
    a = np.array(cut)
    lab, n = ndimage.label(a[..., 3] > 40)
    if n > 1:
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        keep = ndimage.binary_dilation(lab == (1 + int(np.argmax(sizes))), iterations=3)
        a[..., 3] = np.where(keep, a[..., 3], 0)
    return Image.fromarray(a)


def retone(cut, bright, sat, hue):
    rgba = np.array(cut)
    hsv = np.array(cut.convert('RGB').convert('HSV')).astype(np.float32)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    # honey = orange-ish hues (≈10–45°) with real saturation; weight softly
    deg = h * 360 / 255
    w = np.clip((s - 90) / 60, 0, 1) * np.clip(1 - np.abs(deg - 28) / 22, 0, 1)
    h2 = (h + hue * 255 / 360 * w) % 255
    s2 = np.clip(s * (1 + (sat - 1) * w), 0, 255)
    v2 = np.clip(v * (1 + (bright - 1) * w), 0, 255)
    out = Image.fromarray(np.stack([h2, s2, v2], -1).astype(np.uint8), 'HSV').convert('RGB')
    o = np.array(out.convert('RGBA')); o[..., 3] = rgba[..., 3]
    return Image.fromarray(o)


def main(src, dst):
    src, dst = Path(src), Path(dst)
    dst.mkdir(parents=True, exist_ok=True)
    session = new_session('isnet-general-use')
    files = sorted(p for p in src.iterdir() if p.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp'))
    for f in files:
        im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')
        cut = keep_largest(remove(im, session=session, post_process_mask=True))
        if f.stem in TONE:
            cut = retone(cut, *TONE[f.stem])
        # trim to the opaque pixels
        alpha = cut.split()[3].point(lambda a: 255 if a > 12 else 0)
        box = alpha.getbbox()
        if not box:
            print('✗ nothing found in', f.name); continue
        p = round((box[3] - box[1]) * PAD)
        box = (max(0, box[0] - p), max(0, box[1] - p), min(cut.width, box[2] + p), min(cut.height, box[3] + p))
        cut = cut.crop(box)
        (src / '_cutouts').mkdir(exist_ok=True)
        cut.save(src / '_cutouts' / f'{f.stem}.png')   # full-size cut-out for inspection (not shipped)
        if cut.height > MAX_H:
            cut = cut.resize((round(cut.width * MAX_H / cut.height), MAX_H), Image.LANCZOS)
        cut.save(dst / f'{f.stem}.webp', quality=84, method=6)
        cut.save(dst / f'{f.stem}.avif', quality=62, speed=6)
        print('✓', f.name, '→', cut.size)


if __name__ == '__main__':
    main(*sys.argv[1:3])
