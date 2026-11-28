import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Hewan } from "../../components/Hewan";
import { Efek, Narasi } from "../../components/Narasi";
import type { Hewan as DataHewan } from "../../data/hewan";
import type { TimingOutroHewan } from "../../data/timeline-hewan";
import { fontFamily } from "../../fonts";

export const OutroHewan: React.FC<{ daftar: DataHewan[]; timing: TimingOutroHewan }> = ({ daftar, timing }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  // akhir video: memudar lembut ke putih
  const pudar = interpolate(frame, [durationInFrames - 20, durationInFrames - 1], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const judul = spring({ frame: frame - timing.buka.mulai, fps, config: { damping: 10 } });
  const tutup = spring({ frame: frame - timing.tutup.mulai, fps, config: { damping: 10 } });

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #E1F5FE 0%, #FFF8E1 100%)",
        fontFamily,
        alignItems: "center",
        paddingTop: 50,
        opacity: pudar,
      }}
    >
      <Narasi klip={timing.buka} />
      {timing.hewan.map((k) => (
        <React.Fragment key={k.id}>
          <Narasi klip={k} />
          <Efek nama="pop" frame={k.mulai} volume={0.25} />
        </React.Fragment>
      ))}
      <Narasi klip={timing.tutup} />
      <Efek nama="ting" frame={timing.tutup.mulai} volume={0.3} />

      <div style={{ fontSize: 96, fontWeight: 700, color: "#5D4037", transform: `scale(${judul})` }}>
        Hebat! Kamu kenal 10 hewan!
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 300px)",
          columnGap: 40,
          rowGap: 30,
          marginTop: 40,
        }}
      >
        {daftar.map((h, i) => {
          const k = timing.hewan[i];
          const s = spring({ frame: frame - k.mulai, fps, config: { damping: 8 } });
          const aktif = frame >= k.mulai && frame < k.mulai + k.durasi;
          return (
            <div key={h.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", opacity: s }}>
              {/* hewan aktif membesar ke atas (titik tumpu di bawah) agar tidak menutupi namanya */}
              <div
                style={{
                  transformOrigin: "50% 100%",
                  transform: `translateY(${(aktif ? -16 : 0) + Math.sin(frame / 7 + i) * 6}px) scale(${s * (aktif ? 1.15 : 1)})`,
                  marginBottom: 18,
                }}
              >
                <Hewan hewan={h.id} ukuran={210} bicara={aktif ? 0.6 : 0} />
              </div>
              <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ fontSize: 42, fontWeight: 700, color: h.warna, lineHeight: 1.1 }}>{h.nama}</div>
                <div style={{ fontSize: 34, fontWeight: 600, color: "#78909C", lineHeight: 1.1 }}>{h.english}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 40,
          fontSize: 72,
          fontWeight: 700,
          color: "white",
          background: "#FB8C00",
          padding: "10px 60px",
          borderRadius: 999,
          opacity: tutup,
          transform: `scale(${tutup}) rotate(${Math.sin(frame / 8) * 3}deg)`,
        }}
      >
        Sampai jumpa lagi!
      </div>
    </AbsoluteFill>
  );
};
