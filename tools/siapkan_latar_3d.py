"""Siapkan foto habitat untuk latar 3D: lebar 1920, sedikit buram (efek kedalaman ruang),
sedikit lebih cerah & jenuh supaya ceria untuk anak.
Pakai: python tools/siapkan_latar_3d.py <id>=<foto.jpg> [...]"""
import sys
from PIL import Image, ImageEnhance, ImageFilter
for arg in sys.argv[1:]:
    hid, src = arg.split("=", 1)
    im = Image.open(src).convert("RGB")
    w = 1920; im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im = im.filter(ImageFilter.GaussianBlur(2.2))
    im = ImageEnhance.Brightness(im).enhance(1.06)
    im = ImageEnhance.Color(im).enhance(1.12)
    im.save(f"public/latar3d/{hid}.jpg", quality=88)
    print(hid, im.size)
