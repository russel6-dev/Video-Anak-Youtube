import React, { useId } from "react";
import { useCurrentFrame } from "remotion";
import type { IdHewan } from "../data/hewan";

type Props = {
  hewan: IdHewan;
  ukuran?: number;
  /** 0 = diam, 1 = mulut terbuka penuh (saat bersuara) */
  bicara?: number;
};

/**
 * Gambar hewan lucu (SVG) buatan sendiri, dengan mata berkedip dan mulut yang
 * bisa terbuka saat hewan bersuara. viewBox 200x200.
 */
export const Hewan: React.FC<Props> = ({ hewan, ukuran = 420, bicara = 0 }) => {
  const frame = useCurrentFrame();
  const awalan = "h" + useId().replace(/[^a-zA-Z0-9]/g, "");
  // kedip ±3 detik sekali, dengan offset berbeda per hewan
  const offset = hewan.length * 17;
  const fase = (frame + offset) % 95;
  const kedip = fase < 3 ? 0.12 : 1;
  const ctx: Ctx = { kedip, bicara, frame };

  // Lapisan "3D": setiap warna isi diganti gradasi radial (terang di kiri-atas,
  // gelap di tepi) + garis tepi sedikit lebih gelap.
  const warna = new Map<string, string>();
  const gradien = (hex: string) => {
    const id = `${awalan}-${hex.slice(1)}`;
    warna.set(hex, id);
    return `url(#${id})`;
  };
  const gambar = beriVolume(GAMBAR[hewan](ctx), gradien);

  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 200 200" style={{ overflow: "visible" }}>
      <defs>
        {[...warna].map(([hex, id]) => (
          <radialGradient key={id} id={id} cx="0.38" cy="0.3" r="0.8">
            <stop offset="0%" stopColor={campur(hex, "#ffffff", 0.38)} />
            <stop offset="55%" stopColor={hex} />
            <stop offset="100%" stopColor={campur(hex, "#000000", 0.22)} />
          </radialGradient>
        ))}
        <filter id={`${awalan}-blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      {/* bayangan di tanah */}
      <ellipse cx={100} cy={206} rx={62} ry={9} fill="#000" opacity={0.18} filter={`url(#${awalan}-blur)`} />
      {gambar}
      {/* kilau lembut di kepala */}
      <ellipse
        cx={76}
        cy={66}
        rx={20}
        ry={10}
        fill="#fff"
        opacity={0.28}
        transform="rotate(-28 76 66)"
        filter={`url(#${awalan}-blur)`}
      />
    </svg>
  );
};

/** Campur dua warna hex (t=0 → a, t=1 → b). */
const campur = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

/**
 * Telusuri gambar: ganti isi warna polos menjadi gradasi & tambah garis tepi.
 * Mata, mulut, dan pipi dibiarkan (sudah punya gaya sendiri).
 */
const beriVolume = (node: React.ReactNode, gradien: (hex: string) => string): React.ReactNode => {
  if (Array.isArray(node)) return node.map((n) => beriVolume(n, gradien));
  if (!React.isValidElement(node)) return node;
  const tipe = node.type;
  if (typeof tipe === "function") {
    if (tipe === Mata || tipe === Mulut || tipe === Pipi) return node;
    return beriVolume((tipe as (p: unknown) => React.ReactNode)(node.props), gradien);
  }
  const props = node.props as { fill?: string; stroke?: string; children?: React.ReactNode };
  const ubah: Record<string, unknown> = {};
  if (tipe !== "line" && typeof props.fill === "string" && /^#[0-9a-f]{6}$/i.test(props.fill)) {
    ubah.fill = gradien(props.fill);
    if (!props.stroke) {
      ubah.stroke = campur(props.fill, "#000000", 0.3);
      ubah.strokeWidth = 1.2;
    }
  }
  if (props.children !== undefined) ubah.children = beriVolume(props.children, gradien);
  return React.cloneElement(node, ubah);
};

type Ctx = { kedip: number; bicara: number; frame: number };

// ---------- bagian-bagian umum ----------

const Mata: React.FC<{ x: number; y: number; k: number; r?: number; pupil?: string }> = ({
  x,
  y,
  k,
  r = 11,
  pupil = "#222",
}) => (
  <g transform={`translate(${x} ${y}) scale(1 ${k}) translate(${-x} ${-y})`}>
    <circle cx={x} cy={y} r={r} fill="#fff" stroke="#00000033" strokeWidth={1} />
    <circle cx={x + 1.5} cy={y + 1} r={r * 0.62} fill={pupil} />
    <circle cx={x + 1.5} cy={y + 1} r={r * 0.34} fill="#111" />
    <circle cx={x + 3.8} cy={y - 2.8} r={r * 0.24} fill="#fff" />
    <circle cx={x - 1.5} cy={y + 3.5} r={r * 0.1} fill="#fff" opacity={0.8} />
  </g>
);

const Mulut: React.FC<{ x: number; y: number; buka: number; lebar?: number }> = ({ x, y, buka, lebar = 1 }) =>
  buka < 0.05 ? (
    <path
      d={`M ${x - 10 * lebar} ${y} Q ${x} ${y + 10} ${x + 10 * lebar} ${y}`}
      stroke="#3b1f1f"
      strokeWidth={4}
      fill="none"
      strokeLinecap="round"
    />
  ) : (
    <g>
      <ellipse cx={x} cy={y + 3 + 5 * buka} rx={(8 + 4 * buka) * lebar} ry={3 + 9 * buka} fill="#5D1A1A" />
      <ellipse cx={x} cy={y + 6 + 10 * buka} rx={6 * lebar} ry={2 + 3 * buka} fill="#F48FB1" />
    </g>
  );

const Pipi: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <ellipse cx={x} cy={y} rx={9} ry={6} fill="#FF8A80" opacity={0.45} />
);

const Badan: React.FC<{ warna: string; perut?: string }> = ({ warna, perut }) => (
  <g>
    <ellipse cx={100} cy={182} rx={52} ry={26} fill={warna} />
    {perut && <ellipse cx={100} cy={186} rx={30} ry={16} fill={perut} />}
    <ellipse cx={72} cy={198} rx={14} ry={7} fill={warna} />
    <ellipse cx={128} cy={198} rx={14} ry={7} fill={warna} />
  </g>
);

// ---------- gambar tiap hewan ----------

const GAMBAR: Record<IdHewan, (c: Ctx) => React.ReactNode> = {
  kucing: ({ kedip, bicara, frame }) => {
    const w = "#F4A259";
    const ekor = Math.sin(frame / 10) * 12;
    return (
      <g>
        <path
          d={`M 140 185 Q 185 170 ${175 + ekor} 120`}
          stroke={w}
          strokeWidth={14}
          fill="none"
          strokeLinecap="round"
        />
        <Badan warna={w} perut="#FFE0B2" />
        <polygon points="50,75 60,18 95,50" fill={w} />
        <polygon points="150,75 140,18 105,50" fill={w} />
        <polygon points="60,62 64,32 84,52" fill="#F8BBD0" />
        <polygon points="140,62 136,32 116,52" fill="#F8BBD0" />
        <ellipse cx={100} cy={98} rx={64} ry={56} fill={w} />
        <rect x={86} y={46} width={6} height={18} rx={3} fill="#D9822B" />
        <rect x={97} y={43} width={6} height={20} rx={3} fill="#D9822B" />
        <rect x={108} y={46} width={6} height={18} rx={3} fill="#D9822B" />
        <ellipse cx={100} cy={122} rx={30} ry={20} fill="#FFE0B2" />
        <Mata x={76} y={94} k={kedip} pupil="#2E7D32" />
        <Mata x={124} y={94} k={kedip} pupil="#2E7D32" />
        <polygon points="93,110 107,110 100,118" fill="#EC407A" />
        <Mulut x={100} y={124} buka={bicara} lebar={0.8} />
        <g stroke="#6D4C41" strokeWidth={2.5} strokeLinecap="round">
          <line x1={70} y1={116} x2={36} y2={108} />
          <line x1={70} y1={122} x2={36} y2={124} />
          <line x1={130} y1={116} x2={164} y2={108} />
          <line x1={130} y1={122} x2={164} y2={124} />
        </g>
        <Pipi x={62} y={114} />
        <Pipi x={138} y={114} />
      </g>
    );
  },

  anjing: ({ kedip, bicara, frame }) => {
    const w = "#C68B59";
    const ayun = Math.sin(frame / 8) * 6;
    return (
      <g>
        <Badan warna={w} perut="#F3D9B1" />
        <ellipse cx={46} cy={100} rx={17} ry={38} fill="#8D5A3B" transform={`rotate(${15 + ayun} 46 70)`} />
        <ellipse cx={154} cy={100} rx={17} ry={38} fill="#8D5A3B" transform={`rotate(${-15 - ayun} 154 70)`} />
        <ellipse cx={100} cy={96} rx={58} ry={54} fill={w} />
        <circle cx={78} cy={86} r={18} fill="#8D5A3B" />
        <ellipse cx={100} cy={124} rx={32} ry={24} fill="#F3D9B1" />
        <Mata x={78} y={86} k={kedip} />
        <Mata x={122} y={86} k={kedip} />
        <ellipse cx={100} cy={111} rx={11} ry={8} fill="#222" />
        <ellipse cx={97} cy={108} rx={3} ry={2} fill="#fff" opacity={0.6} />
        <Mulut x={100} y={128} buka={bicara} />
        <Pipi x={66} y={118} />
        <Pipi x={134} y={118} />
      </g>
    );
  },

  burung: ({ kedip, bicara, frame }) => {
    const kepak = Math.sin(frame / 2.5) * 25 * bicara + Math.sin(frame / 12) * 5;
    const buka = bicara;
    return (
      <g>
        <line x1={84} y1={168} x2={80} y2={190} stroke="#FFA000" strokeWidth={5} strokeLinecap="round" />
        <line x1={116} y1={168} x2={120} y2={190} stroke="#FFA000" strokeWidth={5} strokeLinecap="round" />
        <ellipse cx={42} cy={118} rx={16} ry={32} fill="#0288D1" transform={`rotate(${25 + kepak} 50 95)`} />
        <ellipse cx={158} cy={118} rx={16} ry={32} fill="#0288D1" transform={`rotate(${-25 - kepak} 150 95)`} />
        <circle cx={100} cy={108} r={64} fill="#4FC3F7" />
        <ellipse cx={100} cy={136} rx={40} ry={32} fill="#FFF59D" />
        <ellipse cx={92} cy={46} rx={6} ry={14} fill="#0288D1" transform="rotate(-20 92 52)" />
        <ellipse cx={100} cy={42} rx={6} ry={16} fill="#0288D1" />
        <ellipse cx={108} cy={46} rx={6} ry={14} fill="#0288D1" transform="rotate(20 108 52)" />
        <Mata x={80} y={92} k={kedip} />
        <Mata x={120} y={92} k={kedip} />
        {buka > 0.05 && <ellipse cx={100} cy={113 + 2 * buka} rx={9} ry={3 + 4 * buka} fill="#5D1A1A" />}
        <polygon points={`91,112 109,112 100,${119 + 7 * buka}`} fill="#E65100" />
        <polygon points={`86,${104 - 3 * buka} 114,${104 - 3 * buka} 100,${117 - 2 * buka}`} fill="#FFA000" />
        <Pipi x={64} y={110} />
        <Pipi x={136} y={110} />
      </g>
    );
  },

  kudanil: ({ kedip, bicara }) => {
    const w = "#9FA8DA";
    const buka = bicara;
    return (
      <g>
        <Badan warna={w} />
        <ellipse cx={55} cy={52} rx={11} ry={13} fill={w} />
        <ellipse cx={145} cy={52} rx={11} ry={13} fill={w} />
        <ellipse cx={55} cy={53} rx={5} ry={7} fill="#F8BBD0" />
        <ellipse cx={145} cy={53} rx={5} ry={7} fill="#F8BBD0" />
        <ellipse cx={100} cy={92} rx={60} ry={46} fill={w} />
        <circle cx={76} cy={76} r={17} fill={w} />
        <circle cx={124} cy={76} r={17} fill={w} />
        <Mata x={76} y={78} k={kedip} r={10} />
        <Mata x={124} y={78} k={kedip} r={10} />
        <ellipse cx={100} cy={134} rx={62} ry={38 + 10 * buka} fill="#C5CAE9" />
        <ellipse cx={80} cy={120} rx={7} ry={5} fill="#5C6BC0" />
        <ellipse cx={120} cy={120} rx={7} ry={5} fill="#5C6BC0" />
        {buka < 0.05 ? (
          <path d="M 66 146 Q 100 162 134 146" stroke="#3b1f1f" strokeWidth={4} fill="none" strokeLinecap="round" />
        ) : (
          <g>
            <ellipse cx={100} cy={150 + 4 * buka} rx={36} ry={4 + 18 * buka} fill="#5D1A1A" />
            <ellipse cx={100} cy={158 + 8 * buka} rx={22} ry={3 + 6 * buka} fill="#F48FB1" />
            <rect x={74} y={138} width={8} height={6 + 8 * buka} rx={3} fill="#fff" />
            <rect x={118} y={138} width={8} height={6 + 8 * buka} rx={3} fill="#fff" />
          </g>
        )}
        <Pipi x={56} y={130} />
        <Pipi x={144} y={130} />
      </g>
    );
  },

  kuda: ({ kedip, bicara, frame }) => {
    const w = "#B9733D";
    const surai = "#5D3A1A";
    const goyang = Math.sin(frame / 9) * 4;
    return (
      <g>
        <Badan warna={w} />
        {/* surai panjang di sisi leher */}
        <path d={`M 128 40 C ${158 + goyang} 70, ${162 + goyang} 120, 150 172 L 136 168 C 146 120, 140 80, 118 52 Z`} fill={surai} />
        <polygon points="70,48 62,8 92,36" fill={w} />
        <polygon points="130,48 138,8 108,36" fill={w} />
        <polygon points="72,40 68,20 84,34" fill="#F8BBD0" />
        <polygon points="128,40 132,20 116,34" fill="#F8BBD0" />
        {/* kepala memanjang */}
        <ellipse cx={100} cy={94} rx={46} ry={52} fill={w} />
        <ellipse cx={100} cy={146} rx={36} ry={32} fill="#E2B48A" />
        {/* jambul */}
        {[0, 1, 2].map((i) => (
          <ellipse
            key={i}
            cx={90 + i * 10}
            cy={42}
            rx={8}
            ry={17}
            fill={surai}
            transform={`rotate(${-25 + i * 25 + goyang} ${90 + i * 10} 50)`}
          />
        ))}
        {/* belang putih tipis yang meruncing */}
        <path d="M 96 58 Q 100 54 104 58 L 103 118 Q 100 124 97 118 Z" fill="#FFF8F0" stroke="none" />
        <Mata x={76} y={90} k={kedip} r={10} pupil="#4E342E" />
        <Mata x={124} y={90} k={kedip} r={10} pupil="#4E342E" />
        <ellipse cx={86} cy={142} rx={5} ry={7} fill="#5D4037" />
        <ellipse cx={114} cy={142} rx={5} ry={7} fill="#5D4037" />
        <Mulut x={100} y={158} buka={bicara} />
        <Pipi x={66} y={116} />
        <Pipi x={134} y={116} />
      </g>
    );
  },

  panda: ({ kedip, bicara }) => (
    <g>
      <Badan warna="#263238" />
      <circle cx={54} cy={50} r={19} fill="#263238" />
      <circle cx={146} cy={50} r={19} fill="#263238" />
      <ellipse cx={100} cy={100} rx={64} ry={56} fill="#FAFAFA" stroke="#CFD8DC" strokeWidth={2} />
      <ellipse cx={76} cy={96} rx={16} ry={21} fill="#263238" transform="rotate(30 76 96)" />
      <ellipse cx={124} cy={96} rx={16} ry={21} fill="#263238" transform="rotate(-30 124 96)" />
      <Mata x={77} y={95} k={kedip} r={8} />
      <Mata x={123} y={95} k={kedip} r={8} />
      <ellipse cx={100} cy={116} rx={10} ry={7} fill="#263238" />
      <Mulut x={100} y={126} buka={bicara} />
      <Pipi x={62} y={124} />
      <Pipi x={138} y={124} />
    </g>
  ),

  beruang: ({ kedip, bicara }) => {
    const w = "#8D6E63";
    return (
      <g>
        <Badan warna={w} perut="#D7CCC8" />
        <circle cx={52} cy={52} r={21} fill={w} />
        <circle cx={148} cy={52} r={21} fill={w} />
        <circle cx={52} cy={52} r={11} fill="#D7CCC8" />
        <circle cx={148} cy={52} r={11} fill="#D7CCC8" />
        <circle cx={100} cy={102} r={62} fill={w} />
        <ellipse cx={100} cy={124} rx={32} ry={25} fill="#D7CCC8" />
        <Mata x={76} y={90} k={kedip} />
        <Mata x={124} y={90} k={kedip} />
        <ellipse cx={100} cy={113} rx={12} ry={8} fill="#3E2723" />
        <Mulut x={100} y={130} buka={bicara} />
        <Pipi x={64} y={118} />
        <Pipi x={136} y={118} />
      </g>
    );
  },

  harimau: ({ kedip, bicara }) => {
    const w = "#FB8C00";
    const loreng = "#3E2723";
    return (
      <g>
        <Badan warna={w} perut="#FFF3E0" />
        <g fill={loreng}>
          <path d="M 50 172 L 70 178 L 52 184 Z" />
          <path d="M 49 188 L 66 191 L 53 196 Z" />
          <path d="M 150 172 L 130 178 L 148 184 Z" />
          <path d="M 151 188 L 134 191 L 147 196 Z" />
        </g>
        <circle cx={54} cy={50} r={19} fill={w} />
        <circle cx={146} cy={50} r={19} fill={w} />
        <circle cx={54} cy={50} r={10} fill="#FFF3E0" />
        <circle cx={146} cy={50} r={10} fill="#FFF3E0" />
        <ellipse cx={100} cy={100} rx={64} ry={58} fill={w} />
        <path d="M 92 44 L 100 72 L 108 44 Z" fill={loreng} />
        <path d="M 74 50 L 86 70 L 82 48 Z" fill={loreng} />
        <path d="M 126 50 L 114 70 L 118 48 Z" fill={loreng} />
        <path d="M 37 92 L 60 98 L 38 104 Z" fill={loreng} />
        <path d="M 163 92 L 140 98 L 162 104 Z" fill={loreng} />
        <path d="M 40 116 L 58 116 L 42 124 Z" fill={loreng} />
        <path d="M 160 116 L 142 116 L 158 124 Z" fill={loreng} />
        <ellipse cx={78} cy={128} rx={26} ry={20} fill="#FFF3E0" />
        <ellipse cx={122} cy={128} rx={26} ry={20} fill="#FFF3E0" />
        <Mata x={76} y={92} k={kedip} pupil="#33691E" />
        <Mata x={124} y={92} k={kedip} pupil="#33691E" />
        <path d="M 90 110 L 110 110 L 100 120 Z" fill="#EC407A" />
        <Mulut x={100} y={128} buka={bicara} />
        <g fill="#6D4C41">
          <circle cx={78} cy={124} r={2} />
          <circle cx={70} cy={130} r={2} />
          <circle cx={122} cy={124} r={2} />
          <circle cx={130} cy={130} r={2} />
        </g>
      </g>
    );
  },

  serigala: ({ kedip, bicara }) => {
    const w = "#90A4AE";
    // saat melolong, kepala mendongak sedikit
    const dongak = -14 * bicara;
    return (
      <g>
        <Badan warna={w} perut="#ECEFF1" />
        <g transform={`rotate(${dongak} 100 150)`}>
          <polygon points="48,78 58,6 96,46" fill={w} />
          <polygon points="152,78 142,6 104,46" fill={w} />
          <polygon points="60,62 62,26 84,48" fill="#ECEFF1" />
          <polygon points="140,62 138,26 116,48" fill="#ECEFF1" />
          <ellipse cx={100} cy={100} rx={60} ry={54} fill={w} />
          <path d="M 44 112 L 30 140 L 64 132 Z" fill={w} />
          <path d="M 156 112 L 170 140 L 136 132 Z" fill={w} />
          <ellipse cx={100} cy={128} rx={40} ry={26} fill="#ECEFF1" />
          <ellipse cx={100} cy={124} rx={22} ry={18} fill="#ECEFF1" />
          <Mata x={78} y={90} k={kedip} pupil="#E65100" />
          <Mata x={122} y={90} k={kedip} pupil="#E65100" />
          <ellipse cx={100} cy={112} rx={11} ry={8} fill="#263238" />
          <Mulut x={100} y={126} buka={bicara} lebar={0.8} />
        </g>
      </g>
    );
  },

  koala: ({ kedip, bicara }) => {
    const w = "#B0BEC5";
    return (
      <g>
        <Badan warna={w} perut="#ECEFF1" />
        <circle cx={44} cy={66} r={33} fill={w} />
        <circle cx={156} cy={66} r={33} fill={w} />
        <circle cx={46} cy={68} r={21} fill="#ECEFF1" />
        <circle cx={154} cy={68} r={21} fill="#ECEFF1" />
        <ellipse cx={100} cy={106} rx={58} ry={52} fill={w} />
        <Mata x={74} y={96} k={kedip} r={9} />
        <Mata x={126} y={96} k={kedip} r={9} />
        <ellipse cx={100} cy={114} rx={15} ry={21} fill="#37474F" />
        <ellipse cx={95} cy={104} rx={4} ry={6} fill="#fff" opacity={0.35} />
        <Mulut x={100} y={142} buka={bicara} lebar={0.8} />
        <Pipi x={66} y={124} />
        <Pipi x={134} y={124} />
      </g>
    );
  },
};
