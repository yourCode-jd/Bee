#!/usr/bin/env python3
"""
Responsive image pipeline.
  python3 scripts/optimize-images.py assets-src/hive public/assets/images/hive [avif_q webp_q]
Writes <name>-<width>.avif and <name>-<width>.webp for each width (never upscales).
"""
import sys
from pathlib import Path
from PIL import Image, ImageOps
try:
    import pillow_avif  # noqa: F401  (AVIF plugin for older Pillow)
except ImportError:
    pass

WIDTHS = (800, 1600)

def main(src, dst, aq=58, wq=78):
    aq, wq = int(aq), int(wq)
    src, dst = Path(src), Path(dst)
    dst.mkdir(parents=True, exist_ok=True)
    for f in sorted(src.glob('*.jpg')):
        im = ImageOps.exif_transpose(Image.open(f)).convert('RGB')
        for w in WIDTHS:
            if w > im.width:
                continue
            r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            r.save(dst / f'{f.stem}-{w}.avif', quality=aq, speed=6)
            r.save(dst / f'{f.stem}-{w}.webp', quality=wq, method=6)
        print('✓', f.name, im.size)

if __name__ == '__main__':
    main(*sys.argv[1:5])
