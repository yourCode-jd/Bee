#!/usr/bin/env python3
"""
Make an "empty glass" twin of a cut-out honey jar, for the section 03 fill effect.

  python3 scripts/empty-jar.py assets-src/process-jar/_cutouts/jar-open.png public/assets/images/process/jar-open-empty

Honey pixels (saturated, red-orange) are replaced by the photo's own glass tone,
keeping their light and shade so the jar still reads as round glass. The label and
everything else stay identical, so the page can reveal the real (full) photo from
the bottom up over this one and only the honey appears to rise.
Prints the honey's vertical extent (fractions of the image height, from the top),
which the page needs to map the fill level.

Needs numpy (e.g. the rembg folder from cutout-products.py on PYTHONPATH).
"""
import sys
import numpy as np
from PIL import Image
try:
    import pillow_avif  # noqa: F401
except ImportError:
    pass


def main(src, dst_stem):
    im = Image.open(src).convert('RGBA')
    a = np.asarray(im).astype(np.float32)
    rgb, alpha = a[..., :3] / 255, a[..., 3]
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-3)
    red = np.clip((rgb[..., 0] - rgb[..., 2] - 0.08) / 0.15, 0, 1)
    m = np.clip((sat - 0.32) / 0.18, 0, 1) * red * (alpha > 128)
    # leave the label alone (its gold bee is saturated too): rows that are mostly bright paper
    h, w = alpha.shape
    mid = slice(int(w * 0.2), int(w * 0.8))
    paper = ((mx > 0.82) & (sat < 0.12))[:, mid].mean(1) > 0.3   # text rows are still mostly paper
    best, start = (0, 0), None                      # longest unbroken run of paper rows = the label
    for y, v in enumerate(list(paper) + [False]):
        if v and start is None: start = y
        if not v and start is not None:
            if y - start > best[1] - best[0]: best = (start, y)
            start = None
    m[best[0]:best[1]] = 0

    # the glass tone = median of light, unsaturated, opaque pixels (the photographed empty neck)
    glass = rgb[(sat < 0.08) & (mx > 0.7) & (mx < 0.9) & (alpha > 250)]
    tone = np.median(glass, 0) if len(glass) else np.array([0.84, 0.83, 0.81])
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    hl = lum[m > 0.5]
    norm = np.clip((lum - hl.min()) / max(float(np.ptp(hl)), 1e-3), 0, 1) if hl.size else lum
    empty = tone * (0.93 + 0.12 * norm[..., None])
    out = rgb * (1 - m[..., None]) + empty * m[..., None]

    res = np.dstack([np.clip(out * 255, 0, 255), alpha]).astype(np.uint8)
    img = Image.fromarray(res, 'RGBA')
    img.save(f'{dst_stem}.webp', quality=84, method=6)
    img.save(f'{dst_stem}.avif', quality=62, speed=6)

    rows = np.where((m > 0.5).sum(1) > im.width * 0.5)[0]
    print(f'✓ {dst_stem} {im.size}  honey rows {rows.min()}–{rows.max()}  '
          f'(top {rows.min() / im.height:.3f}, bottom {rows.max() / im.height:.3f})')


if __name__ == '__main__':
    main(*sys.argv[1:3])
