import React, { useEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";

/**
 * Foto hewan asli yang diubah menjadi relief 3D: tiap titik digeser maju sesuai peta
 * kedalaman (dari model Depth Anything), lalu diberi cahaya sungguhan sehingga
 * bayangan & sorotnya berubah saat kamera/hewan berputar.
 */
type Aset = { tekstur: THREE.Texture; geometri: THREE.PlaneGeometry; rasio: number };

const muatGambar = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });

const cache = new Map<string, Promise<Aset>>();

const buatAset = (id: string, segmen: number): Promise<Aset> => {
  const kunci = `${id}:${segmen}`;
  const ada = cache.get(kunci);
  if (ada) return ada;
  const p = (async () => {
    const [warna, dalam] = await Promise.all([
      muatGambar(staticFile(`hewan3d/${id}.png`)),
      muatGambar(staticFile(`hewan3d/${id}-depth.png`)),
    ]);
    const rasio = warna.width / warna.height;
    const tekstur = new THREE.Texture(warna);
    tekstur.colorSpace = THREE.SRGBColorSpace;
    tekstur.anisotropy = 8;
    tekstur.needsUpdate = true;

    const kanvas = document.createElement("canvas");
    kanvas.width = dalam.width;
    kanvas.height = dalam.height;
    const ctx = kanvas.getContext("2d")!;
    ctx.drawImage(dalam, 0, 0);
    const px = ctx.getImageData(0, 0, dalam.width, dalam.height).data;

    const sx = Math.round(segmen * Math.min(1, rasio));
    const sy = Math.round(segmen * Math.min(1, 1 / rasio));
    const geometri = new THREE.PlaneGeometry(rasio, 1, sx, sy);
    const pos = geometri.attributes.position;
    const uv = geometri.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      const x = Math.min(dalam.width - 1, Math.round(u * (dalam.width - 1)));
      const y = Math.min(dalam.height - 1, Math.round((1 - v) * (dalam.height - 1)));
      pos.setZ(i, px[(y * dalam.width + x) * 4] / 255);
    }
    geometri.computeVertexNormals();
    return { tekstur, geometri, rasio };
  })();
  cache.set(kunci, p);
  return p;
};

export const Hewan3D: React.FC<{
  id: string;
  /** tinggi hewan dalam satuan dunia 3D */
  tinggi: number;
  /** seberapa "tebal" relief 3D, relatif terhadap tinggi */
  kedalaman?: number;
  segmen?: number;
  /** lebar maksimum; hewan yang memanjang (mis. kuda nil) otomatis dikecilkan */
  lebarMaks?: number;
  /** melaporkan tinggi & lebar sebenarnya (untuk ukuran bayangan) */
  onUkuran?: (u: { t: number; lebar: number }) => void;
}> = ({ id, tinggi, kedalaman = 0.22, segmen = 220, lebarMaks = Infinity, onUkuran }) => {
  const [aset, setAset] = useState<Aset | null>(null);
  const advance = useThree((s) => s.advance);
  const [handle] = useState(() => delayRender(`Memuat hewan 3D ${id}`));
  useEffect(() => {
    buatAset(id, segmen)
      .then((a) => setAset(a))
      .catch((e) => {
        console.error(e);
        continueRender(handle);
      });
  }, [id, segmen, handle]);

  // lepas penahan render setelah mesh benar-benar terpasang
  useEffect(() => {
    if (!aset) return;
    // kanvas Remotion tidak menggambar otomatis: gambar ulang dulu, baru lepas penahan render
    advance(performance.now());
    requestAnimationFrame(() => continueRender(handle));
  }, [aset, handle, advance]);

  const tEf = aset ? Math.min(tinggi, lebarMaks / aset.rasio) : 0;
  useEffect(() => {
    if (aset && onUkuran) onUkuran({ t: tEf, lebar: tEf * aset.rasio });
  }, [aset, tEf, onUkuran]);

  const material = useMemo(
    () =>
      aset
        ? new THREE.MeshStandardMaterial({
            map: aset.tekstur,
            transparent: true,
            alphaTest: 0.1,
            roughness: 1,
            metalness: 0,
            side: THREE.DoubleSide,
          })
        : null,
    [aset],
  );
  if (!aset || !material) return null;
  const t = Math.min(tinggi, lebarMaks / aset.rasio);
  return (
    // titik tumpu di bawah-tengah hewan, supaya mudah "berdiri" di tanah
    <mesh geometry={aset.geometri} material={material} position={[0, t / 2, 0]} scale={[t, t, t * kedalaman]} />
  );
};
