"""Upscale site photos for 1080p and align the KSOE open-door photo to the closed-door one."""
import sys, numpy as np
from pathlib import Path
from PIL import Image, ImageFilter
root = Path(__file__).resolve().parents[2] / "images"
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)

def save(im, name): im.save(out / f"{name}.jpg", quality=95, subsampling=0)
def up(name, w):
    im = Image.open(root / f"{name}.jpg").convert("RGB")
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    return im.filter(ImageFilter.UnsharpMask(1.6, 55, 2))

save(up("work-bench-front", 2100), "bench-front")
save(up("work-bench-inside", 2100), "bench-inside")
save(up("work-adc-console", 2100), "adc-console")
save(up("work-hybrid-a", 760), "hybrid-a")
save(up("work-hybrid-b", 760), "hybrid-b")
front, inside = up("work-ksoe-dcdc-front", 1080), up("work-ksoe-dcdc-inside", 1080)
save(front, "ksoe-front")
# similarity transform (scale + shift + rotation) from matching cabinet corners/casters, in 720px-wide units
A = np.array([[88,333],[653,335],[125,1093],[593,1100]], float) * 1.5   # open
B = np.array([[50,268],[660,250],[133,1075],[628,1060]], float) * 1.5   # closed
M, y = [], []
for (X, Y), (x, yy) in zip(B, A):
    M += [[X, -Y, 1, 0], [Y, X, 0, 1]]; y += [x, yy]
a, b, c, d = np.linalg.lstsq(np.array(M), np.array(y), rcond=None)[0]
print("open-door scale", 1 / np.hypot(a, b))
save(inside.transform(front.size, Image.AFFINE, (a, -b, c, b, a, d), Image.BICUBIC), "ksoe-inside")
