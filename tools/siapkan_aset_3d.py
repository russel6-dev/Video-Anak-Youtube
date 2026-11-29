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
    a_hewan = im[..., 3].astype(float) / 255  # siluet hewan saja (sebelum batang/tiang ikut digabung)
    d = np.asarray(Image.open(f"{src}/{nama}-depth.png")).astype(float)/255
    a = im[...,3].astype(float)/255
    if nama in ("koala", "burung"):  # batang pohon / tiang tempat hewan bertengger ikut dipotong (dekat kamera)
        a = np.maximum(a, np.clip((d - 0.33) / 0.06, 0, 1))
    if nama == "panda":  # bambu yang dipegang & menempel di badan ikut (dekat kamera), lubang di badan ditutup
        dekat = ndimage.binary_dilation(a > .5, iterations=45)
        a = np.maximum(a, np.clip((d - 0.5) / 0.08, 0, 1) * dekat)
        a = np.maximum(a, ndimage.binary_fill_holes(ndimage.binary_closing(np.pad(a > .5, 120), iterations=110)[120:-120, 120:-120]).astype(float))
    keep = ndimage.binary_dilation(terbesar(a > .5), iterations=3); a = np.where(keep, a, 0)
    h, w = a.shape
    if nama == "koala":  # batang keluar dari bingkai: ujung atas, bawah & tepi kanan memudar
        a = a * np.clip(np.arange(h) / (0.05*h), 0, 1)[:, None] * np.clip((h - np.arange(h)) / (0.06*h), 0, 1)[:, None]
        a = a * np.clip((w - np.arange(w)) / (0.02*w), 0, 1)[None, :]
    if nama == "kudanil":  # buang burung kuntul putih yang berdiri di depan kaki belakang
        rgb = im[...,:3].astype(int); ys, _ = np.where(a > .5)
        putih = (rgb.min(-1) > 170) & (rgb.max(-1)-rgb.min(-1) < 40) & (a > .5)
        putih[: ys.min() + int((ys.max()-ys.min())*0.6)] = False
        _, xs_a = np.where(a > .5); putih[:, xs_a.min() + int((xs_a.max()-xs_a.min())*0.35):] = False  # burung di kaki belakang (kiri)
        k = terbesar(ndimage.binary_dilation(putih, iterations=4))
        ky, kx = np.where(k); y0k, y1k = ky.min() - 4, ky.max() + 6
        # tepi kanan kaki belakang: garis lurus dari tepi kaki di atas kepala burung, diteruskan ke bawah
        baris = np.arange(y0k - 70, y0k - 4); tepi = []
        for y in baris:
            run = np.where(a[y] > .5)[0]; run = run[run < kx.max() + 60]
            if len(run): tepi.append(run[np.argmax(np.diff(np.r_[run, 10**9]) > 1)])
            else: tepi.append(np.nan)
        ok = ~np.isnan(tepi); m, c = np.polyfit(baris[ok], np.array(tepi)[ok], 1)
        kuning = (rgb[..., 0] > 150) & (rgb[..., 2] < 120) & (a > .5)
        dekat = ndimage.binary_dilation(k, iterations=25)
        pucat = (rgb.mean(-1) > 125) & dekat  # sisi burung yang terkena bayangan (putih kebiruan)
        burung = ndimage.binary_dilation(k | pucat | (kuning & dekat), iterations=3)
        for y in range(y0k, y1k):
            bx = np.where(burung[y])[0]
            if not len(bx): continue
            xl, garis = bx.min() - 2, m * y + c
            for x in range(bx.min(), bx.max() + 1):
                if x > garis + 1: a[y, x] = 0
                else: im[y, x, :3] = im[y, max(0, 2 * xl - x), :3]; a[y, x] = 1
        # sisa warna kekuningan (lumpur/kaki burung) di telapak -> warna kulit kaki
        zona = np.zeros_like(k); zona[y0k:y1k + 20, kx.min() - 60:kx.max() + 10] = True
        kulit = np.median(im[y0k:y1k, kx.min() - 60:kx.min() - 20, :3].reshape(-1, 3), 0)
        rgbn = im[..., :3].astype(int); kuning2 = zona & (a > .5) & (rgbn[..., 0] - rgbn[..., 2] > 25)
        im[kuning2, :3] = (0.5 * im[kuning2, :3] + 0.5 * kulit).astype(np.uint8)
        im[kuning2, :3] = np.clip(kulit + (im[kuning2, :3].astype(int).mean(-1, keepdims=True) - kulit.mean()) * 0.6, 0, 255).astype(np.uint8)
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
    if nama == "koala":  # tepi kanan batang dibentuk sejajar tepi kiri batang (miring, sedikit melebar ke bawah) + puncak memudar
        Hh, Ww = out.shape[:2]; yy = np.arange(Hh)[:, None]; xx = np.arange(Ww)[None, :]
        kiri = 1114/1515*Ww + (yy - 120/1920*Hh) * ((593 - 1114) / 1515*Ww) / ((1800 - 120) / 1920*Hh)
        lebar_b = (400 + 160 * yy / Hh) / 1515 * Ww
        rng = np.random.default_rng(5); getar = ndimage.gaussian_filter1d(rng.normal(0, 1, Hh), 18)[:, None] * 0.012 * Ww
        kanan = kiri + lebar_b + getar
        m = np.clip((kanan - xx) / (0.018 * Ww), 0, 1) ** 1.5
        out[..., 3] = (out[..., 3] * m).astype(np.uint8)
        # batang diteruskan ke atas mengikuti kemiringannya (tekstur kulit kayu asli diulang per blok, bukan per baris)
        # supaya keluar dari bingkai atas: tidak ada ujung batang yang terlihat
        koala_a = a_hewan[y0:y1, x0:x1]
        miring = ((593 - 1114) / 1515 * Ww) / ((1800 - 120) / 1920 * Hh)  # dx/dy tepi kiri batang
        P = int(0.45 * Hh)  # tambahan kanvas di atas
        ys0 = int(0.34 * Hh); B = int(0.22 * Hh)  # baris acuan (batang utuh) & tinggi blok yang diulang
        baru = np.zeros((Hh + P, Ww, 4), np.uint8); baru[P:] = out
        dn = np.concatenate([np.zeros((P, Ww)), dn], 0)
        for yb in range(0, P + ys0):
            yo = yb - P  # koordinat y lama (negatif = di atas kanvas lama)
            k = (ys0 - yo) % (2 * B); ysrc = ys0 + (k if k < B else 2 * B - k)  # bolak-balik (cermin) agar tidak ada sambungan
            geser = int(round(miring * (ysrc - yo)))
            xs = np.arange(Ww); xsrc = np.clip(xs + geser, 0, Ww - 1)
            baris = out[ysrc, xsrc].copy()
            kiri_y = 1114/1515*Ww + (yo - 120/1920*Hh) * miring
            ken = np.clip((xs - kiri_y + 0.03 * Ww) / (0.01 * Ww), 0, 1) * (baris[:, 3] / 255)
            if yo >= 0:
                lindung = koala_a[yo]  # koala tetap di depan batang
                ken = ken * (1 - lindung)
                lama = baru[yb].astype(float); al = ken[:, None]
                baru[yb, :, :3] = (lama[:, :3] * (1 - al) + baris[:, :3] * al).astype(np.uint8)
                baru[yb, :, 3] = np.maximum(lama[:, 3], ken * 255).astype(np.uint8)
            else:
                baru[yb, :, :3] = baris[:, :3]; baru[yb, :, 3] = (ken * 255).astype(np.uint8)
            dn[yb] = np.where(ken > 0, dn[min(Hh + P - 1, P + ysrc)][xsrc], dn[yb])
        out = baru
        print("batang koala diperpanjang", P, "px ke atas; tinggi baru", out.shape[0])
    if nama == "burung":  # tiang kayu diteruskan lurus ke bawah (serat kayu memanjang) agar keluar dari bingkai
        yb = out.shape[0] - 1 - next(i for i, r in enumerate(out[::-1, :, 3]) if (r > 200).sum() > 0.3 * out.shape[1]) - 2
        E = int(out.shape[0] * 1.6)
        out = np.concatenate([out[:yb], np.repeat(out[yb:yb + 1], E, 0)], 0)
        dn = np.concatenate([dn[:yb], np.repeat(dn[yb:yb + 1], E, 0)], 0)
        print("tiang diperpanjang", E, "px dari baris", yb)
    Image.fromarray(out).save(f"{dst}/{nama}.png")
    Image.fromarray((dn*255).astype(np.uint8)).save(f"{dst}/{nama}-depth.png")
    print(nama, out.shape)
