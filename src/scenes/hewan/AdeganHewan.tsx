import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BalonSuara, IkonSpeaker } from "../../components/BalonSuara";
import { LatarHabitat } from "../../components/LatarHabitat";
import { Hewan } from "../../components/Hewan";
import { Efek, Narasi } from "../../components/Narasi";
import type { Hewan as DataHewan } from "../../data/hewan";
import type { TimingHewan } from "../../data/timeline-hewan";
import { fontFamily } from "../../fonts";

const MUNCUL = 5;

export const AdeganHewan: React.FC<{ hewan: DataHewan; timing: TimingHewan }> = ({ hewan, timing }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [mulaiSuara, selesaiSuara] = timing.bersuara;

  const masuk = spring({ frame: frame - MUNCUL, fps, config: { damping: 11 } });
  const namaMasuk = spring({ frame: frame - timing.nama.mulai, fps, config: { damping: 8, stiffness: 150 } });
  const englishMasuk = spring({ frame: frame - timing.english.mulai, fps, config: { damping: 12 } });
  const ajakanMasuk = spring({ frame: frame - timing.ajakan.mulai, fps, config: { damping: 14 } });
  const balon = spring({ frame: frame - mulaiSuara, fps, config: { damping: 7, stiffness: 160 } });

  const bersuara = frame >= mulaiSuara && frame < selesaiSuara;
  // mulut membuka-menutup selama bersuara
  const bicara = bersuara ? 0.55 + 0.45 * Math.abs(Math.sin((frame - mulaiSuara) / 4)) : 0;
  const goyang = bersuara ? Math.sin(frame / 2) * 3 : 0;
  const lompat = Math.abs(Math.sin(frame / 10)) * -18;
  const denyut = 1 + Math.sin(frame / 7) * 0.03;
  // di latar malam, teks gelap sulit dibaca: pakai isi terang dengan garis tepi gelap
  const malam = hewan.habitat === "malam";

  return (
    <AbsoluteFill style={{ backgroundColor: hewan.latar, fontFamily }}>
      <LatarHabitat habitat={hewan.habitat} seed={hewan.id} />
      <Efek nama="pop" frame={MUNCUL} volume={0.4} />
      <Narasi klip={timing.nama} />
      <Narasi klip={timing.english} />
      <Narasi klip={timing.ajakan} />
      {timing.suara && <Narasi klip={timing.suara} />}

      {/* Hewan */}
      <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 170 }}>
        <div
          style={{
            transform: `translateY(${lompat + interpolate(masuk, [0, 1], [700, 0])}px) rotate(${goyang}deg) scale(${1 + 0.06 * (bersuara ? 1 : 0)})`,
            filter: "drop-shadow(0 20px 20px rgba(0,0,0,0.15))",
            width: 640,
          }}
        >
          <Hewan hewan={hewan.id} ukuran={640} bicara={bicara} />
        </div>
      </AbsoluteFill>

      {/* Balon suara */}
      <div style={{ position: "absolute", left: 640, top: 90, opacity: frame >= mulaiSuara ? 1 : 0 }}>
        <BalonSuara teks={hewan.bunyi} warna={hewan.warna} skala={frame >= mulaiSuara ? balon : 0} fontFamily={fontFamily} />
      </div>

      {/* Nama */}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "flex-end", paddingRight: 160 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 820, marginTop: 60 }}>
          <div
            style={{
              fontSize: hewan.nama.length > 7 ? 170 : 210,
              fontWeight: 700,
              color: malam ? "#FFFFFF" : hewan.warna,
              WebkitTextStroke: malam ? `10px ${hewan.warna}` : "10px white",
              paintOrder: "stroke fill",
              textShadow: "0 10px 0 rgba(0,0,0,0.12)",
              transform: `scale(${namaMasuk * denyut})`,
              lineHeight: 1,
              whiteSpace: "nowrap",
            }}
          >
            {hewan.nama}
          </div>
          <div
            style={{
              marginTop: 30,
              fontSize: 84,
              fontWeight: 600,
              color: malam ? hewan.warna : "white",
              background: malam ? "#ECEFF1" : hewan.warna,
              boxShadow: "0 8px 0 rgba(0,0,0,0.12)",
              padding: "8px 56px",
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
      <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 60 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            fontSize: 60,
            fontWeight: 600,
            color: "#3E2723",
            background: "rgba(255,255,255,0.88)",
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
