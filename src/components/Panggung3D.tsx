import React, { useEffect, useMemo, useState } from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { continueRender, delayRender, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Hewan3D } from "./Hewan3D";

/** Kamera yang pelan-pelan mengorbit & mendekat: inilah yang membuat kedalaman 3D terasa. */
const Kamera: React.FC<{ sudut: number; jarak: number; tinggiMata: number; target: [number, number, number] }> = ({
  sudut,
  jarak,
  tinggiMata,
  target,
}) => {
  const { camera } = useThree();
  camera.position.set(target[0] + Math.sin(sudut) * jarak, tinggiMata, target[2] + Math.cos(sudut) * jarak);
  camera.lookAt(...target);
  camera.updateProjectionMatrix();
  return null;
};

const teksturBayangan = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, "rgba(0,0,0,0.55)");
    r.addColorStop(0.6, "rgba(0,0,0,0.2)");
    r.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    t = new THREE.CanvasTexture(c);
    return t;
  };
})();

const teksturBokeh = (() => {
  let t: THREE.Texture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,0.9)");
    r.addColorStop(0.5, "rgba(255,250,220,0.35)");
    r.addColorStop(1, "rgba(255,250,220,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    t = new THREE.CanvasTexture(c);
    return t;
  };
})();

/** Foto habitat sebagai dinding latar jauh di belakang (bergeser lebih lambat = paralaks). */
const LatarFoto: React.FC<{ src: string; lebar: number; z: number; y: number; putar: number }> = ({ src, lebar, z, y, putar }) => {
  const [tek, setTek] = useState<THREE.Texture | null>(null);
  const advance = useThree((s) => s.advance);
  const [handle] = useState(() => delayRender(`Latar ${src}`));
  useEffect(() => {
    new THREE.TextureLoader().load(
      staticFile(src),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        setTek(t);
      },
      undefined,
      () => continueRender(handle),
    );
  }, [src, handle]);
  useEffect(() => {
    if (!tek) return;
    // kanvas Remotion tidak menggambar otomatis: gambar ulang dulu, baru lepas penahan render
    advance(performance.now());
    requestAnimationFrame(() => continueRender(handle));
  }, [tek, handle, advance]);
  if (!tek) return null;
  const img = tek.image as HTMLImageElement;
  const tinggi = lebar * (img.height / img.width);
  return (
    // selalu menghadap kamera (tidak miring), tapi posisinya tetap -> bergeser pelan = paralaks
    <mesh position={[0, y + tinggi / 2, z]} rotation={[0, putar, 0]}>
      <planeGeometry args={[lebar, tinggi]} />
      <meshBasicMaterial map={tek} toneMapped={false} />
    </mesh>
  );
};

/** Partikel cahaya melayang di depan & belakang hewan. */
const Bokeh: React.FC<{ jumlah: number; seed: number; warna: string }> = ({ jumlah, seed, warna }) => {
  const frame = useCurrentFrame();
  const titik = useMemo(() => {
    let s = seed;
    const acak = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    return new Array(jumlah).fill(0).map(() => ({
      x: (acak() - 0.5) * 9,
      y: acak() * 4,
      z: (acak() - 0.5) * 5,
      r: 0.05 + acak() * 0.14,
      v: 0.002 + acak() * 0.004,
      f: acak() * 6.28,
    }));
  }, [jumlah, seed]);
  const tek = teksturBokeh();
  return (
    <>
      {titik.map((t, i) => (
        <sprite
          key={i}
          position={[t.x + Math.sin(frame / 50 + t.f) * 0.2, ((t.y + frame * t.v) % 4) + 0.1, t.z]}
          scale={[t.r, t.r, t.r]}
        >
          <spriteMaterial
            map={tek}
            color={warna}
            transparent
            depthWrite={false}
            opacity={0.5 + 0.5 * Math.sin(frame / 20 + t.f)}
          />
        </sprite>
      ))}
    </>
  );
};

export type Panggung3DProps = {
  hewan: string;
  latar: string;
  /** tinggi hewan di dunia 3D (kamera melihat ~3 satuan tinggi) */
  tinggi?: number;
  kedalaman?: number;
  /** frame [mulai, selesai] saat hewan bersuara: hewan bergoyang & membesar */
  bersuara?: [number, number];
  /** pergeseran horizontal hewan (negatif = kiri layar) */
  geserX?: number;
  warnaBokeh?: string;
  /** frame hewan mulai muncul */
  muncul?: number;
  zoom?: number;
  lebarMaks?: number;
};

export const Panggung3D: React.FC<Panggung3DProps> = ({
  hewan,
  latar,
  tinggi = 2.2,
  kedalaman = 0.22,
  bersuara,
  geserX = -1.2,
  warnaBokeh = "#FFF8E1",
  muncul = 5,
  zoom = 1,
  lebarMaks = 3.4,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const masuk = spring({ frame: frame - muncul, fps, config: { damping: 12, stiffness: 90 } });
  const aktif = bersuara ? frame >= bersuara[0] && frame < bersuara[1] : false;
  const kuatSuara = bersuara
    ? interpolate(frame, [bersuara[0], bersuara[0] + 6, bersuara[1] - 6, bersuara[1]], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  // orbit kamera lambat kiri-kanan + perlahan mendekat
  const sudut = Math.sin((frame / durationInFrames) * Math.PI * 1.2 - 0.6) * 0.32;
  const jarak = interpolate(frame, [0, durationInFrames], [7.2, 6.2]) / zoom;
  // hewan: masuk memantul dari bawah, bernapas, menoleh pelan, bergetar saat bersuara
  const napas = 1 + Math.sin(frame / 14) * 0.012;
  const toleh = Math.sin(frame / 45) * 0.12 + (aktif ? Math.sin(frame / 2.2) * 0.05 : 0);
  const naik = interpolate(masuk, [0, 1], [-3, 0]);
  const loncat = aktif ? Math.abs(Math.sin((frame - (bersuara?.[0] ?? 0)) / 5)) * 0.12 : 0;
  const skala = masuk * (1 + 0.08 * kuatSuara);

  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 32, near: 0.1, far: 100 }} gl={{ antialias: true }}>
      <Kamera sudut={sudut} jarak={jarak} tinggiMata={1.35} target={[0, 1.15, 0]} />
      <color attach="background" args={["#BFE6FF"]} />
      <ambientLight intensity={0.9} />
      <hemisphereLight args={["#FFFFFF", "#8D6E63", 0.8]} />
      <directionalLight position={[-3, 5, 5]} intensity={2.1} color="#FFF3E0" />
      <directionalLight position={[3, 3, -4]} intensity={1.4} color="#E3F2FD" />
      <LatarFoto src={latar} lebar={28} z={-9} y={-6} putar={sudut} />
      <Bokeh jumlah={26} seed={hewan.length * 77} warna={warnaBokeh} />
      <group position={[geserX, naik + loncat, 0]} rotation={[0, toleh, 0]} scale={[skala * napas, skala / napas, skala]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0.02]}>
          <planeGeometry args={[tinggi * 1.15, tinggi * 0.38]} />
          <meshBasicMaterial map={teksturBayangan()} transparent depthWrite={false} />
        </mesh>
        <Hewan3D id={hewan} tinggi={tinggi} kedalaman={kedalaman} lebarMaks={lebarMaks} />
      </group>
    </ThreeCanvas>
  );
};
