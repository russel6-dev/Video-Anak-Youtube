import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BalonSuara, IkonSpeaker } from "../../components/BalonSuara";
import { Efek, Narasi } from "../../components/Narasi";
import { Panggung3D } from "../../components/Panggung3D";
import type { Hewan as DataHewan } from "../../data/hewan";
import type { TimingHewan } from "../../data/timeline-hewan";
import { fontFamily } from "../../fonts";

const MUNCUL = 5;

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
        geserX={vertikal ? 0 : -1.25}
        tinggi={vertikal ? 1.75 : 2.3}
        lebarMaks={vertikal ? 1.95 : 3.5}
        zoom={vertikal ? 0.92 : 1}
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
          left: vertikal ? 560 : 560,
          top: vertikal ? 560 : 70,
          opacity: frame >= mulaiSuara ? 1 : 0,
        }}
      >
        <BalonSuara teks={hewan.bunyi} warna={hewan.warna} skala={frame >= mulaiSuara ? balon : 0} fontFamily={fontFamily} />
      </div>

      {/* Nama */}
      <AbsoluteFill
        style={
          vertikal
            ? { justifyContent: "flex-start", alignItems: "center", paddingTop: 170 }
            : { justifyContent: "center", alignItems: "flex-end", paddingRight: 130 }
        }
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: vertikal ? 1000 : 820 }}>
          <div
            style={{
              fontSize: vertikal ? (hewan.nama.length > 7 ? 170 : 200) : hewan.nama.length > 7 ? 170 : 210,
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
              marginTop: 28,
              fontSize: vertikal ? 90 : 84,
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
