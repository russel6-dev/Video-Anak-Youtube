import React from "react";

/** Balon kata ala komik untuk menampilkan bunyi hewan ("Meong!"). */
export const BalonSuara: React.FC<{ teks: string; warna: string; skala: number; fontFamily: string }> = ({
  teks,
  warna,
  skala,
  fontFamily,
}) => (
  <div style={{ position: "relative", transform: `scale(${skala}) rotate(-6deg)`, transformOrigin: "bottom left" }}>
    <div
      style={{
        background: "white",
        border: `8px solid ${warna}`,
        borderRadius: 60,
        padding: "18px 48px",
        fontFamily,
        fontWeight: 700,
        fontSize: 96,
        color: warna,
        whiteSpace: "nowrap",
        boxShadow: "0 12px 0 rgba(0,0,0,0.12)",
      }}
    >
      {teks}
    </div>
    <svg width={80} height={60} style={{ position: "absolute", left: 40, bottom: -50 }}>
      <polygon points="0,0 60,0 6,56" fill="white" stroke={warna} strokeWidth={8} strokeLinejoin="round" />
      <rect x={4} y={0} width={52} height={10} fill="white" />
    </svg>
  </div>
);

/** Ikon speaker kecil (pengganti emoji, supaya tidak bergantung font). */
export const IkonSpeaker: React.FC<{ warna: string; ukuran?: number; gelombang: number }> = ({
  warna,
  ukuran = 64,
  gelombang,
}) => (
  <svg width={ukuran} height={ukuran} viewBox="0 0 64 64">
    <path d="M8 24 H20 L34 12 V52 L20 40 H8 Z" fill={warna} />
    {[0, 1].map((i) => (
      <path
        key={i}
        d={`M ${42 + i * 8} ${22 - i * 6} Q ${50 + i * 10} 32 ${42 + i * 8} ${42 + i * 6}`}
        stroke={warna}
        strokeWidth={5}
        fill="none"
        strokeLinecap="round"
        opacity={0.4 + 0.6 * ((gelombang + i) % 2)}
      />
    ))}
  </svg>
);
