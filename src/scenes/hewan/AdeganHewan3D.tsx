import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BalonSuara, IkonSpeaker } from "../../components/BalonSuara";
import { Efek, Narasi } from "../../components/Narasi";
import { Panggung3D } from "../../components/Panggung3D";
import type { Hewan as DataHewan } from "../../data/hewan";
import type { TimingHewan } from "../../data/timeline-hewan";
import { fontFamily } from "../../fonts";

const MUNCUL = 5;

/** Posisi foto latar per hewan, supaya kaki hewan berpijak di tanah pada foto (bukan di langit/pucuk pohon). */
/**
 * Hewan yang dipotong bersama tempat bertenggernya (batang pohon koala, tiang kayu burung):
 * aset lebih tinggi dan digeser turun supaya batang/tiang keluar dari bawah bingkai.
 * h = video panjang 16:9, v = Shorts 9:16.
 */
type Atur = { tinggi: number; lebarMaks: number; geserY: number };
const KHUSUS: Partial<Record<string, { h: Atur; v: Atur }>> = {
  koala: { h: { tinggi: 4.9, lebarMaks: 3.3, geserY: -0.85 }, v: { tinggi: 3.62, lebarMaks: 2.2, geserY: 0.05 } },
  burung: { h: { tinggi: 5.2, lebarMaks: 3.3, geserY: -3.3 }, v: { tinggi: 3.81, lebarMaks: 2.0, geserY: -2.1 } },
};

const HIJAU = ["#2F5A1F", "#3C6E27", "#4C8231", "#5E953A", "#36632A"];
/** rumput depan buram untuk menutupi titik kontak / ujung potongan */
const RUMPUT: Partial<Record<string, { puncak: number; puncakV?: number; warna: string[] }>> = {
  kucing: { puncak: 0.2, puncakV: 0.05, warna: HIJAU },
  anjing: { puncak: 0.16, puncakV: 0.12, warna: ["#7E8A2E", "#96983A", "#6C7A28", "#AFA548", "#5E6E24"] },
  harimau: { puncak: 0.21, puncakV: 0.1, warna: ["#9AA055", "#B3A867", "#8C9447", "#C2B278", "#7F8A40"] },
  panda: { puncak: 0.2, puncakV: 0.22, warna: ["#6B5A40", "#7D6A4A", "#5E7A38", "#8A7A55", "#4F6B30"] },
  koala: { puncak: -9, puncakV: 0.38, warna: ["#4A6B3A", "#5F7F45", "#3E5C32", "#7A8C66", "#6E7A70"] },
  kudanil: { puncak: 0.2, puncakV: 0.06, warna: HIJAU },
  burung: { puncak: 0.0, puncakV: 0.33, warna: ["#3E6B25", "#4F7F2C", "#5F8F35", "#E8E4D8", "#47752A"] },
};

/** geser balon suara di Shorts untuk hewan yang moncongnya di kanan atas */
const GESER_BALON: Partial<Record<string, number>> = { serigala: -170, koala: 60 };
/** idem untuk video panjang (16:9) */
const GESER_BALON_H: Partial<Record<string, number>> = { serigala: 70, burung: 40 };

const LATAR_Y: Partial<Record<string, number>> = {
  anjing: -4.05,
  burung: -3.95,
  kudanil: -4.2,
  kuda: -3.95,
  beruang: -4.05,
  serigala: -4.05,
  harimau: -4.05,
  panda: -4.05,
  koala: -4.05,
};

/**
 * Adegan satu hewan: foto asli hewan sebagai relief 3D di depan foto habitat,
 * dengan nama Indonesia, nama Inggris, dan ajakan mendengar suaranya.
 * `vertikal` = tata letak 9:16 untuk YouTube Shorts.
 */
export const AdeganHewan3D: React.FC<{ hewan: DataHewan; timing: TimingHewan; vertikal?: boolean }> = ({
  hewan,
  timing,
  vertikal = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [mulaiSuara] = timing.bersuara;

  const namaMasuk = spring({ frame: frame - timing.nama.mulai, fps, config: { damping: 9, stiffness: 140 } });
  const englishMasuk = spring({ frame: frame - timing.english.mulai, fps, config: { damping: 12 } });
  const ajakanMasuk = spring({ frame: frame - timing.ajakan.mulai, fps, config: { damping: 14 } });
  const balon = spring({ frame: frame - mulaiSuara, fps, config: { damping: 7, stiffness: 160 } });
  const denyut = 1 + Math.sin(frame / 7) * 0.025;
  // vignet lembut supaya teks selalu terbaca di atas foto
  const vignet = vertikal
    ? "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 28%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.4) 100%)"
    : "linear-gradient(270deg, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0.1) 45%, rgba(0,0,0,0) 60%)";

  return (
    <AbsoluteFill style={{ backgroundColor: hewan.latar, fontFamily }}>
      <Panggung3D
        hewan={hewan.id}
        latar={`latar3d/${hewan.id}.jpg`}
        bersuara={timing.bersuara}
        muncul={MUNCUL}
        geserX={(vertikal ? 0 : -1.75) + (hewan.id === "harimau" ? (vertikal ? -0.3 : -0.4) : 0)}
        tinggi={(vertikal ? KHUSUS[hewan.id]?.v : KHUSUS[hewan.id]?.h)?.tinggi ?? (vertikal ? 1.95 : 2.45)}
        lebarMaks={(vertikal ? KHUSUS[hewan.id]?.v : KHUSUS[hewan.id]?.h)?.lebarMaks ?? (vertikal ? 2.0 : 3.2)}
        zoom={vertikal ? 0.92 : 1}
        latarY={LATAR_Y[hewan.id]}
        tanpaBayangan={hewan.id === "koala" || hewan.id === "burung"}
        rumputDepan={
          RUMPUT[hewan.id] && {
            warna: RUMPUT[hewan.id]!.warna,
            puncak: (vertikal ? RUMPUT[hewan.id]!.puncakV : undefined) ?? RUMPUT[hewan.id]!.puncak,
          }
        }
        geserY={(vertikal ? KHUSUS[hewan.id]?.v : KHUSUS[hewan.id]?.h)?.geserY ?? 0}
      />
      <AbsoluteFill style={{ background: vignet }} />
      <Efek nama="pop" frame={MUNCUL} volume={0.4} />
      <Narasi klip={timing.nama} />
      <Narasi klip={timing.english} />
      <Narasi klip={timing.ajakan} />
      {timing.suara && <Narasi klip={timing.suara} />}

      {/* Balon suara */}
      <div
        style={{
          position: "absolute",
          left: vertikal ? 600 + (GESER_BALON[hewan.id] ?? 0) : 790 + (GESER_BALON_H[hewan.id] ?? 0),
          top: vertikal ? 445 : 12,
          opacity: frame >= mulaiSuara ? 1 : 0,
        }}
      >
        <BalonSuara teks={hewan.bunyi} warna={hewan.warna} skala={frame >= mulaiSuara ? balon : 0} fontFamily={fontFamily} />
      </div>

      {/* Nama */}
      <AbsoluteFill
        style={
          vertikal
            ? { justifyContent: "flex-start", alignItems: "center", paddingTop: 120 }
            : { justifyContent: "center", alignItems: "flex-end", paddingRight: 130 }
        }
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: vertikal ? 1000 : 820 }}>
          <div
            style={{
              fontSize: vertikal ? (hewan.nama.length > 7 ? 150 : 170) : hewan.nama.length > 7 ? 170 : 210,
              fontWeight: 700,
              color: "#FFFFFF",
              WebkitTextStroke: `12px ${hewan.warna}`,
              paintOrder: "stroke fill",
              textShadow: "0 12px 24px rgba(0,0,0,0.35)",
              transform: `scale(${namaMasuk * denyut})`,
              lineHeight: 1,
              whiteSpace: "nowrap",
            }}
          >
            {hewan.nama}
          </div>
          <div
            style={{
              marginTop: vertikal ? 18 : 28,
              fontSize: vertikal ? 76 : 84,
              fontWeight: 600,
              color: hewan.warna,
              background: "rgba(255,255,255,0.95)",
              boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
              padding: "6px 60px",
              borderRadius: 999,
              opacity: englishMasuk,
              transform: `translateY(${interpolate(englishMasuk, [0, 1], [60, 0])}px)`,
            }}
          >
            {hewan.english}
          </div>
        </div>
      </AbsoluteFill>

      {/* Ajakan mendengar */}
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: vertikal ? 260 : 50 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            fontSize: vertikal ? 64 : 58,
            fontWeight: 600,
            color: "#3E2723",
            background: "rgba(255,255,255,0.92)",
            boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
            padding: "14px 44px",
            borderRadius: 30,
            opacity: ajakanMasuk,
            transform: `translateY(${interpolate(ajakanMasuk, [0, 1], [120, 0])}px)`,
          }}
        >
          <IkonSpeaker warna={hewan.warna} gelombang={Math.floor(frame / 8)} />
          Dengar suara {hewan.nama.toLowerCase()}!
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
