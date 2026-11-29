"""Dari potongan penuh (RGBA) + peta kedalaman -> aset 3D rapi yang dipangkas sama persis."""
import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
src, dst = sys.argv[1], sys.argv[2]
def terbesar(m):
    lab, n = ndimage.label(m)
    if n <= 1: return m
    s = ndimage.sum(m, lab, range(1, n+1)); return lab == (np.argmax(s)+1)
for nama in sys.argv[3:]:
    im = np.asarray(Image.open(f"{src}/{nama}.png")).copy()
    d = np.asarray(Image.open(f"{src}/{nama}-depth.png")).astype(float)/255
    a = im[...,3].astype(float)/255
    if nama == "panda":  # daun bambu di depan ikut, supaya badan panda tidak bolong
        ys, xs = np.where(a > .5); dk = np.zeros_like(d); y0 = ys.min()+150
        x0, x1 = max(0, xs.min()-120), xs.max()+120
        dk[y0:, x0:x1] = np.clip((d[y0:, x0:x1]-0.55)/0.15, 0, 1); a = np.maximum(a, dk)
    if nama == "koala":  # tiang yang dipeluk koala ikut (dekat kamera), ujung bawahnya memudar
        dk = np.clip((d-0.45)/0.12, 0, 1); ys, xs = np.where(a > .5)
        dk[: ys.min()+int(0.12*(ys.max()-ys.min()))] = 0
        a = np.maximum(a, dk)
    keep = ndimage.binary_dilation(terbesar(a > .5), iterations=3); a = np.where(keep, a, 0)
    if nama == "koala":
        h = a.shape[0]; ramp = np.clip((h - np.arange(h)) / (0.14*h), 0, 1)[:, None]; a = a * ramp
    if nama == "kudanil":  # buang burung kuntul putih di kaki
        rgb = im[...,:3].astype(int); putih = (rgb.min(-1) > 170) & (rgb.max(-1)-rgb.min(-1) < 40) & (a > .5)
        ys, _ = np.where(a > .5); putih[: ys.min() + int((ys.max()-ys.min())*0.6)] = False
        k = terbesar(ndimage.binary_dilation(putih, iterations=4)); a = np.where(ndimage.binary_dilation(k, iterations=4), 0, a)
        a = np.where(terbesar(a > .5) | (a <= .5), a, 0)
    a = np.asarray(Image.fromarray((a*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(float)/255
    ys, xs = np.where(a > .04); p = 10
    y0, y1, x0, x1 = max(0, ys.min()-p), min(a.shape[0], ys.max()+p), max(0, xs.min()-p), min(a.shape[1], xs.max()+p)
    im[...,3] = (a*255).astype(np.uint8)
    out = im[y0:y1, x0:x1]; dc = d[y0:y1, x0:x1]; ac = a[y0:y1, x0:x1]
    # kedalaman hanya di tubuh hewan, dinormalkan, tepi turun halus ke 0 agar tidak ada "dinding"
    isi = ac > .5; lo, hi = np.percentile(dc[isi], 2), np.percentile(dc[isi], 98)
    dn = np.clip((dc-lo)/(hi-lo+1e-6), 0, 1)
    tepi = np.clip(ndimage.distance_transform_edt(isi)/ (0.06*max(out.shape[:2])), 0, 1)
    dn = ndimage.gaussian_filter(dn*np.sqrt(tepi), 2)
    Image.fromarray(out).save(f"{dst}/{nama}.png")
    Image.fromarray((dn*255).astype(np.uint8)).save(f"{dst}/{nama}-depth.png")
    print(nama, out.shape)
