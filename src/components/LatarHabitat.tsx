import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";

export type Habitat = "taman" | "padang" | "kolam" | "bambu" | "hutan" | "rimba" | "malam" | "pohon" | "halaman";

/**
 * Latar belakang bergaya kartun dengan kedalaman: langit bergradasi, awan bergerak,
 * bukit berlapis (jauh pucat, dekat pekat), dan properti sesuai habitat hewan.
 * Ukuran 1920x1080. Hewan berdiri di sekitar y≈900 (tanah).
 */
export const LatarHabitat: React.FC<{ habitat: Habitat; seed: string }> = ({ habitat, seed }) => {
  const frame = useCurrentFrame();
  const malam = habitat === "malam";
  const langit = malam ? ["#1A237E", "#5C6BC0"] : habitat === "rimba" ? ["#B2EBF2", "#E0F7FA"] : habitat === "halaman" ? ["#FFB74D", "#FFF3E0"] : ["#81D4FA", "#E1F5FE"];
  const bukitJauh = malam ? "#3949AB" : habitat === "halaman" ? "#C5E1A5" : "#A5D6A7";
  const bukitDekat = malam ? "#283593" : habitat === "padang" ? "#9CCC65" : "#81C784";
  const tanah = malam ? "#1B5E20" : habitat === "padang" ? "#7CB342" : "#66BB6A";

  return (
    <AbsoluteFill>
      <svg width="100%" height="100%" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={`langit-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={langit[0]} />
            <stop offset="100%" stopColor={langit[1]} />
          </linearGradient>
          <linearGradient id={`tanah-${seed}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tanah} />
            <stop offset="100%" stopColor={malam ? "#0D3B12" : "#388E3C"} />
          </linearGradient>
          <radialGradient id={`matahari-${seed}`}>
            <stop offset="0%" stopColor={malam ? "#FFFDE7" : "#FFF59D"} />
            <stop offset="60%" stopColor={malam ? "#FFF9C4" : "#FFEB3B"} />
            <stop offset="100%" stopColor={malam ? "#FFF9C4" : "#FFEB3B"} stopOpacity={0} />
          </radialGradient>
          <filter id={`lembut-${seed}`}>
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>

        <rect width={1920} height={1080} fill={`url(#langit-${seed})`} />

        {/* bintang malam */}
        {malam &&
          Array.from({ length: 40 }).map((_, i) => (
            <circle
              key={i}
              cx={random(`${seed}bx${i}`) * 1920}
              cy={random(`${seed}by${i}`) * 520}
              r={2 + random(`${seed}br${i}`) * 3}
              fill="#fff"
              opacity={0.5 + 0.5 * Math.abs(Math.sin(frame / 15 + i))}
            />
          ))}

        {/* matahari / bulan */}
        <circle cx={1720} cy={150} r={150} fill={`url(#matahari-${seed})`} opacity={0.9} />
        <circle cx={1720} cy={150} r={70} fill={malam ? "#FFFDE7" : "#FFEE58"} />
        {malam && <circle cx={1750} cy={130} r={60} fill={langit[0]} opacity={0.0} />}

        {/* awan bergerak (paralaks) */}
        {!malam &&
          [0, 1, 2].map((i) => {
            const x = ((random(`${seed}ax${i}`) * 2200 + frame * (0.6 + i * 0.3)) % 2400) - 300;
            const y = 90 + i * 110 + random(`${seed}ay${i}`) * 40;
            return (
              <g key={i} transform={`translate(${x} ${y}) scale(${0.8 + i * 0.25})`} opacity={0.95}>
                <ellipse cx={0} cy={20} rx={110} ry={34} fill="#fff" />
                <circle cx={-40} cy={0} r={45} fill="#fff" />
                <circle cx={25} cy={-12} r={58} fill="#fff" />
                <circle cx={80} cy={8} r={38} fill="#fff" />
                <ellipse cx={0} cy={42} rx={100} ry={10} fill="#B3E5FC" opacity={0.5} />
              </g>
            );
          })}

        {/* bukit jauh & dekat */}
        <path d="M0 640 Q 300 520 640 620 T 1280 600 T 1920 610 V1080 H0 Z" fill={bukitJauh} opacity={0.85} />
        {/* kabut lembut di cakrawala (di belakang properti) untuk kesan kedalaman */}
        <rect y={600} width={1920} height={80} fill="#fff" opacity={malam ? 0.05 : 0.18} filter={`url(#lembut-${seed})`} />
        <path d="M0 740 Q 420 610 900 720 T 1920 700 V1080 H0 Z" fill={bukitDekat} />

        {/* properti habitat (di belakang hewan) */}
        {habitat === "hutan" && <PohonCemara posisi={[120, 330, 1500, 1700, 1850]} malam={false} />}
        {habitat === "malam" && <PohonCemara posisi={[80, 260, 1560, 1800]} malam />}
        {habitat === "rimba" && <DaunRimba frame={frame} />}
        {habitat === "bambu" && <Bambu frame={frame} />}
        {habitat === "pohon" && <PohonEukaliptus />}
        {(habitat === "taman" || habitat === "padang") && <Pagar padang={habitat === "padang"} />}
        {habitat === "halaman" && <RumahAnjing />}

        {/* tanah */}
        <path d="M0 830 Q 960 790 1920 830 V1080 H0 Z" fill={`url(#tanah-${seed})`} />
        {habitat === "kolam" && (
          <g>
            <ellipse cx={560} cy={960} rx={520} ry={95} fill="#4FC3F7" />
            <ellipse cx={560} cy={950} rx={480} ry={75} fill="#81D4FA" />
            {[0, 1, 2].map((i) => (
              <ellipse
                key={i}
                cx={400 + i * 160}
                cy={950 + (i % 2) * 20}
                rx={40 + ((frame * 0.8 + i * 30) % 60)}
                ry={8 + ((frame * 0.2 + i * 8) % 12)}
                fill="none"
                stroke="#E1F5FE"
                strokeWidth={3}
                opacity={1 - ((frame * 0.8 + i * 30) % 60) / 60}
              />
            ))}
            <ellipse cx={980} cy={990} rx={60} ry={14} fill="#66BB6A" />
            <ellipse cx={170} cy={1000} rx={50} ry={12} fill="#66BB6A" />
          </g>
        )}
        {/* rumput & bunga kecil */}
        {Array.from({ length: 26 }).map((_, i) => {
          const x = random(`${seed}rx${i}`) * 1920;
          const y = 860 + random(`${seed}ry${i}`) * 200;
          if (habitat === "kolam" && ((x - 560) / 560) ** 2 + ((y - 960) / 125) ** 2 < 1) return null;
          const goyang = Math.sin(frame / 12 + i) * 3;
          const bunga = !malam && i % 4 === 0;
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path
                d={`M -10 0 Q ${-8 + goyang} -22 ${-4 + goyang} -30 M 0 0 Q ${2 + goyang} -28 ${6 + goyang} -38 M 10 0 Q ${8 + goyang} -20 ${12 + goyang} -26`}
                stroke={malam ? "#2E7D32" : "#2E7D32"}
                strokeWidth={4}
                fill="none"
                strokeLinecap="round"
              />
              {bunga && (
                <g transform={`translate(${6 + goyang} -40)`}>
                  {[0, 72, 144, 216, 288].map((a) => (
                    <circle
                      key={a}
                      cx={Math.cos((a * Math.PI) / 180) * 7}
                      cy={Math.sin((a * Math.PI) / 180) * 7}
                      r={6}
                      fill={["#F48FB1", "#FFF176", "#CE93D8"][i % 3]}
                    />
                  ))}
                  <circle r={4} fill="#FFB300" />
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

const PohonCemara: React.FC<{ posisi: number[]; malam: boolean }> = ({ posisi, malam }) => (
  <g>
    {posisi.map((x, i) => {
      const s = 0.8 + (i % 3) * 0.2;
      const daun = malam ? ["#1B5E20", "#2E7D32"] : ["#2E7D32", "#43A047"];
      return (
        <g key={i} transform={`translate(${x} ${820}) scale(${s})`}>
          <rect x={-14} y={-60} width={28} height={70} rx={6} fill="#6D4C41" />
          <polygon points="-110,-50 110,-50 0,-230" fill={daun[0]} />
          <polygon points="-90,-140 90,-140 0,-310" fill={daun[1]} />
          <polygon points="-65,-220 65,-220 0,-370" fill={daun[0]} />
        </g>
      );
    })}
  </g>
);

const DaunRimba: React.FC<{ frame: number }> = ({ frame }) => (
  <g>
    {[
      [0, 120, 30], [140, 40, 60], [1650, 60, -40], [1820, 160, -20], [60, 520, 10], [1780, 520, -10],
    ].map(([x, y, r], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${r + Math.sin(frame / 20 + i) * 3})`}>
        <path d="M0 0 C 80 -60, 220 -40, 300 0 C 220 40, 80 60, 0 0 Z" fill={i % 2 ? "#2E7D32" : "#388E3C"} />
        <path d="M0 0 L 300 0" stroke="#1B5E20" strokeWidth={5} />
      </g>
    ))}
    {[200, 1720].map((x, i) => (
      <path key={i} d={`M ${x} 0 Q ${x + 40} 300 ${x - 20} 620`} stroke="#558B2F" strokeWidth={10} fill="none" />
    ))}
  </g>
);

const Bambu: React.FC<{ frame: number }> = ({ frame }) => (
  <g>
    {[90, 210, 1540, 1660, 1800].map((x, i) => {
      const g = Math.sin(frame / 25 + i) * 6;
      return (
        <g key={i} transform={`translate(${x} 0) skewX(${g / 10})`}>
          {Array.from({ length: 7 }).map((_, j) => (
            <rect key={j} x={-16} y={830 - (j + 1) * 120} width={32} height={116} rx={10} fill={j % 2 ? "#7CB342" : "#8BC34A"} stroke="#558B2F" strokeWidth={3} />
          ))}
          {[200, 380, 560].map((y, j) => (
            <path key={j} d={`M 10 ${y} q 70 -30 120 -10 q -60 30 -120 10`} fill="#9CCC65" />
          ))}
        </g>
      );
    })}
  </g>
);

const PohonEukaliptus: React.FC = () => (
  <g>
    <path d="M 1640 840 C 1630 600, 1700 420, 1660 200" stroke="#BCAAA4" strokeWidth={60} fill="none" strokeLinecap="round" />
    <path d="M 1660 420 C 1560 360, 1500 330, 1440 340" stroke="#BCAAA4" strokeWidth={26} fill="none" strokeLinecap="round" />
    {[[1660, 180], [1560, 230], [1760, 240], [1450, 320], [1700, 330], [1600, 120]].map(([x, y], i) => (
      <ellipse key={i} cx={x} cy={y} rx={110} ry={70} fill={i % 2 ? "#A5D6A7" : "#81C784"} opacity={0.95} />
    ))}
    <path d="M 160 840 C 150 650, 200 520, 170 380" stroke="#BCAAA4" strokeWidth={40} fill="none" strokeLinecap="round" />
    {[[170, 360], [100, 420], [250, 410]].map(([x, y], i) => (
      <ellipse key={i} cx={x} cy={y} rx={90} ry={60} fill={i % 2 ? "#A5D6A7" : "#81C784"} />
    ))}
  </g>
);

const Pagar: React.FC<{ padang: boolean }> = ({ padang }) => (
  <g opacity={0.95}>
    {Array.from({ length: padang ? 9 : 7 }).map((_, i) => {
      const x = padang ? 1150 + i * 90 : 1300 + i * 90;
      return <rect key={i} x={x} y={padang ? 700 : 690} width={22} height={130} rx={8} fill="#D7CCC8" stroke="#A1887F" strokeWidth={3} />;
    })}
    <rect x={padang ? 1130 : 1280} y={padang ? 730 : 720} width={padang ? 800 : 640} height={18} rx={8} fill="#BCAAA4" />
    <rect x={padang ? 1130 : 1280} y={padang ? 780 : 770} width={padang ? 800 : 640} height={18} rx={8} fill="#BCAAA4" />
  </g>
);

/** Halaman rumah: rumah anjing, tali jemuran kecil, tulang & bola di tanah. */
const RumahAnjing: React.FC = () => (
  <g>
    {/* pohon rindang di kiri belakang */}
    <rect x={60} y={560} width={40} height={270} rx={14} fill="#795548" />
    {[[80, 520, 120], [10, 590, 80], [160, 590, 85]].map(([x, y, r], i) => (
      <circle key={i} cx={x} cy={y} r={r} fill={i ? "#7CB342" : "#8BC34A"} />
    ))}
    {/* rumah anjing di kanan */}
    <g transform="translate(1560 600)">
      <rect x={0} y={80} width={300} height={170} rx={10} fill="#E57373" stroke="#C62828" strokeWidth={4} />
      {[110, 140, 170, 200, 230].map((y) => (
        <line key={y} x1={4} y1={y} x2={296} y2={y} stroke="#EF9A9A" strokeWidth={3} />
      ))}
      <polygon points="-30,95 150,-20 330,95" fill="#5D4037" stroke="#3E2723" strokeWidth={4} strokeLinejoin="round" />
      <path d="M 95 250 V 175 A 55 55 0 0 1 205 175 V 250 Z" fill="#3E2723" />
      <rect x={110} y={52} width={80} height={30} rx={8} fill="#FFF8E1" stroke="#8D6E63" strokeWidth={3} />
      <circle cx={150} cy={67} r={8} fill="#8D6E63" />
    </g>
    {/* mangkuk makan */}
    <path d="M 1430 840 h 90 l -12 30 h -66 Z" fill="#42A5F5" stroke="#1565C0" strokeWidth={3} />
    <ellipse cx={1475} cy={840} rx={45} ry={8} fill="#A1887F" />
  </g>
);
