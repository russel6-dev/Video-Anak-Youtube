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
    r.addColorStop(0, "rgba(0,0,0,0.85)");
    r.addColorStop(0.5, "rgba(0,0,0,0.6)");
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

/** Rumpun rumput buram di latar depan (dekat kamera, di luar fokus): menutupi titik kaki & ujung potongan. */
const cacheRumput = new Map<string, THREE.Texture>();
const teksturRumput = (warna: string[], seed: number) => {
  const kunci = warna.join(",") + seed;
  const ada = cacheRumput.get(kunci);
  if (ada) return ada;
  // digambar kecil lalu diperbesar dengan filter linear = buram alami seperti latar depan di luar fokus
  const W = 1024, H = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  let s = seed;
  const acak = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  g.fillStyle = warna[0];
  // rumput rapat mulai 35% dari atas (= garis "puncak"), ujung-ujung daun mencuat di atasnya
  g.fillRect(0, H * 0.42, W, H * 0.58);
  for (let i = 0; i < 1600; i++) {
    const x = acak() * W;
    const tinggi = H * (0.4 + acak() * 0.55);
    const lebar = 2 + acak() * 5;
    const condong = (acak() - 0.5) * 60;
    g.fillStyle = warna[Math.floor(acak() * warna.length)];
    g.globalAlpha = 0.8 + acak() * 0.2;
    g.beginPath();
    g.moveTo(x - lebar, H);
    g.quadraticCurveTo(x + condong * 0.3, H - tinggi * 0.6, x + condong, H - tinggi);
    g.quadraticCurveTo(x + condong * 0.3 + lebar * 0.4, H - tinggi * 0.6, x + lebar, H);
    g.fill();
  }
  g.globalAlpha = 1;
  // buram seperti latar depan di luar fokus kamera
  const c2 = document.createElement("canvas");
  c2.width = W;
  c2.height = H;
  const g2 = c2.getContext("2d")!;
  g2.filter = "blur(5px)";
  g2.drawImage(c, 0, 0);
  const t = new THREE.CanvasTexture(c2);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  cacheRumput.set(kunci, t);
  return t;
};

const RumputDepan: React.FC<{ puncak: number; jarak: number; warna: string[]; geser: number }> = ({ puncak, jarak, warna, geser }) => {
  const z = 1.3;
  // tinggi sebenarnya di z=1.3 supaya ujung rumput tampak tepat di garis kaki (y=puncak pada z=0)
  const mata = 1.35;
  const h = mata + (puncak - mata) * ((jarak - z) / jarak);
  const tinggiBidang = 1.6;
  return (
    <mesh position={[geser, h + tinggiBidang * 0.35 - tinggiBidang / 2, z]}>
      <planeGeometry args={[11, tinggiBidang]} />
      <meshBasicMaterial map={teksturRumput(warna, 11)} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/** Foto habitat sebagai dinding latar jauh di belakang (bergeser lebih lambat = paralaks). */
type WarnaLatar = { atas: string; bawah: string; rata: string };
const warnaRata = (img: HTMLImageElement): WarnaLatar => {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0, 32, 32);
  const d = g.getImageData(0, 0, 32, 32).data;
  const rata = (y0: number, y1: number) => {
    let r = 0, gg = 0, b = 0, n = 0;
    for (let y = y0; y < y1; y++)
      for (let x = 0; x < 32; x++) {
        const i = (y * 32 + x) * 4;
        r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++;
      }
    return new THREE.Color(r / n / 255, gg / n / 255, b / n / 255);
  };
  const putih = new THREE.Color("#FFFFFF");
  // dicampur dengan putih supaya cahaya tetap terang & ramah anak, hanya "nuansa" warnanya yang diambil
  return {
    atas: "#" + rata(0, 12).lerp(putih, 0.45).getHexString(),
    bawah: "#" + rata(20, 32).lerp(putih, 0.25).getHexString(),
    rata: "#" + rata(0, 32).lerp(putih, 0.6).getHexString(),
  };
};

const LatarFoto: React.FC<{ src: string; lebar: number; z: number; y: number; putar: number; onWarna: (w: WarnaLatar) => void }> = ({
  src,
  lebar,
  z,
  y,
  putar,
  onWarna,
}) => {
  const [tek, setTek] = useState<THREE.Texture | null>(null);
  const advance = useThree((s) => s.advance);
  const [handle] = useState(() => delayRender(`Latar ${src}`));
  useEffect(() => {
    new THREE.TextureLoader().load(
      staticFile(src),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        onWarna(warnaRata(t.image as HTMLImageElement));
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
      z: -1.6 - acak() * 3, // selalu di belakang hewan, tidak pernah menutupi wajah/kaki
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
  /** posisi tepi bawah foto latar: atur supaya kaki hewan jatuh tepat di tanah pada foto */
  latarY?: number;
  /** hewan tidak menapak tanah (memeluk batang / bertengger di tiang yang ikut terpotong dari foto) */
  tanpaBayangan?: boolean;
  /** geser naik/turun seluruh hewan (mis. koala + batang pohonnya keluar dari bingkai) */
  geserY?: number;
  /** rumput depan buram: tinggi ujungnya (di garis hewan) & warnanya */
  rumputDepan?: { puncak: number; warna: string[] };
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
  latarY = -6,
  tanpaBayangan = false,
  geserY = 0,
  rumputDepan,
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
  const loncat = aktif ? Math.abs(Math.sin((frame - (bersuara?.[0] ?? 0)) / 5)) * 0.035 : 0;
  const skala = masuk * (1 + 0.08 * kuatSuara);
  const [ukuran, setUkuran] = useState({ t: tinggi, lebar: tinggi });
  const [warna, setWarna] = useState<WarnaLatar>({ atas: "#FFFFFF", bawah: "#8D6E63", rata: "#FFFFFF" });

  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 32, near: 0.1, far: 100 }} gl={{ antialias: true }}>
      <Kamera sudut={sudut} jarak={jarak} tinggiMata={1.35} target={[0, 1.15, 0]} />
      <color attach="background" args={["#BFE6FF"]} />
      <ambientLight intensity={0.75} color={warna.rata} />
      <hemisphereLight args={[warna.atas, warna.bawah, 1.0]} />
      <directionalLight position={[-3, 5, 5]} intensity={2.1} color="#FFF3E0" />
      <directionalLight position={[3, 3, -4]} intensity={1.4} color="#E3F2FD" />
      <LatarFoto src={latar} lebar={28} z={-9} y={latarY} putar={sudut} onWarna={setWarna} />
      <Bokeh jumlah={26} seed={hewan.length * 77} warna={warnaBokeh} />
      <group position={[geserX, geserY + naik + loncat, 0]} rotation={[0, toleh, 0]} scale={[skala * napas, skala / napas, skala]}>
        {!tanpaBayangan && (
          <>
            {/* bayangan kontak: elips lembut berdiri tepat di belakang kaki, selebar hewan sebenarnya
                (kamera hampir sejajar tanah, jadi bayangan di "lantai" hanya terlihat sebagai garis) */}
            <mesh position={[0, -ukuran.t * 0.015, -0.06]} scale={[1, 1 - loncat * 3, 1]}>
              <planeGeometry args={[ukuran.lebar * 1.12, ukuran.t * 0.16]} />
              <meshBasicMaterial map={teksturBayangan()} transparent depthWrite={false} opacity={0.8} />
            </mesh>
            <mesh position={[0, -ukuran.t * 0.01, -0.05]}>
              <planeGeometry args={[ukuran.lebar * 0.85, ukuran.t * 0.07]} />
              <meshBasicMaterial map={teksturBayangan()} transparent depthWrite={false} opacity={0.85} />
            </mesh>
            {/* oklusi di depan: menggelapkan tepat di titik kaki/badan menyentuh tanah */}
            <mesh position={[0, 0, ukuran.t * kedalaman + 0.03]}>
              <planeGeometry args={[ukuran.lebar * 0.95, ukuran.t * 0.06]} />
              <meshBasicMaterial map={teksturBayangan()} transparent depthWrite={false} opacity={0.45} />
            </mesh>
          </>
        )}
        <Hewan3D id={hewan} tinggi={tinggi} kedalaman={kedalaman} lebarMaks={lebarMaks} onUkuran={setUkuran} />
      </group>
      {rumputDepan && <RumputDepan puncak={rumputDepan.puncak} jarak={jarak} warna={rumputDepan.warna} geser={geserX} />}
    </ThreeCanvas>
  );
};
