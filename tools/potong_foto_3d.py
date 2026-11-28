import sys, numpy as np, onnxruntime as ort
from PIL import Image
S, masuk, keluar = sys.argv[1], sys.argv[2], sys.argv[3]
mean = np.array([0.485,0.456,0.406],np.float32); std = np.array([0.229,0.224,0.225],np.float32)
def prep(img, w, h):
    a = (np.asarray(img.resize((w,h), Image.BICUBIC), np.float32)/255 - mean)/std
    return a.transpose(2,0,1)[None]
seg = ort.InferenceSession(f"{S}/model/birefnet.onnx", providers=["CPUExecutionProvider"])
dep = ort.InferenceSession(f"{S}/model/depth.onnx", providers=["CPUExecutionProvider"])
for nama in sys.argv[4:]:
    img = Image.open(f"{masuk}/{nama}.jpg").convert("RGB"); W,H = img.size
    m = seg.run(None, {seg.get_inputs()[0].name: prep(img,1024,1024)})[-1][0,0]
    m = 1/(1+np.exp(-m)) if m.min() < 0 or m.max() > 1 else m
    mask = Image.fromarray((m*255).clip(0,255).astype(np.uint8)).resize((W,H), Image.BILINEAR)
    rgba = img.copy(); rgba.putalpha(mask)
    rgba.save(f"{keluar}/{nama}.png")
    d = dep.run(None, {dep.get_inputs()[0].name: prep(img,518,518)})[0].squeeze()
    d = (d-d.min())/(d.max()-d.min()+1e-6)
    Image.fromarray((d*255).astype(np.uint8)).resize((W,H), Image.BILINEAR).save(f"{keluar}/{nama}-depth.png")
    print(nama, "ok")
