import React, { useMemo } from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { FotoHewan } from "./components/FotoHewan";
import { MusikLatar } from "./components/MusikLatar";
import type { Hewan as DataHewan } from "./data/hewan";
import { buatTimelineHewan } from "./data/timeline-hewan";
import { DURASI_TRANSISI } from "./data/warna";
import { AdeganHewan3D } from "./scenes/hewan/AdeganHewan3D";
import { OutroHewan } from "./scenes/hewan/OutroHewan";
import { Intro } from "./scenes/Intro";

export type BelajarHewanProps = {
  judul: string;
  daftarHewan: DataHewan[];
  pakaiMusik: boolean;
};

const timing = linearTiming({ durationInFrames: DURASI_TRANSISI });

/** Barisan kepala hewan yang bermunculan di bagian bawah intro. */
const ParadeHewan: React.FC<{ daftar: DataHewan[] }> = ({ daftar }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 40 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
        {daftar.map((h, i) => {
          const s = spring({ frame: frame - 40 - i * 5, fps, config: { damping: 9 } });
          return (
            <div key={h.id} style={{ transform: `scale(${s}) translateY(${Math.sin(frame / 6 + i) * 8}px)` }}>
              <FotoHewan id={h.id} tinggi={150} lebarMaks={180} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const BelajarHewan: React.FC<BelajarHewanProps> = ({ judul, daftarHewan, pakaiMusik }) => {
  const tl = useMemo(() => buatTimelineHewan(daftarHewan), [daftarHewan]);
  return (
    <AbsoluteFill style={{ backgroundColor: "white" }}>
      {pakaiMusik && <MusikLatar intervalNarasi={tl.intervalSuara} />}
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={tl.intro.durasi} name="Intro">
          <Intro
            judul={judul}
            timing={tl.intro}
            subjudul="Nama hewan dalam bahasa Indonesia & Inggris"
            warnaGelembung="#66BB6A"
          >
            <ParadeHewan daftar={daftarHewan} />
          </Intro>
        </TransitionSeries.Sequence>
        {daftarHewan.map((h, i) => (
          <React.Fragment key={h.id}>
            {/* pudar silang yang lembut antar adegan */}
            <TransitionSeries.Transition presentation={fade()} timing={timing} />
            <TransitionSeries.Sequence durationInFrames={tl.hewan[i].durasi} name={h.nama}>
              <AdeganHewan3D hewan={h} timing={tl.hewan[i]} />
            </TransitionSeries.Sequence>
          </React.Fragment>
        ))}
        <TransitionSeries.Transition presentation={fade()} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={tl.outro.durasi} name="Outro">
          <OutroHewan daftar={daftarHewan} timing={tl.outro} />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
