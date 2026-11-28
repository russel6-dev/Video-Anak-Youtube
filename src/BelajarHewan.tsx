import React, { useMemo } from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { Hewan } from "./components/Hewan";
import { MusikLatar } from "./components/MusikLatar";
import type { Hewan as DataHewan } from "./data/hewan";
import { buatTimelineHewan } from "./data/timeline-hewan";
import { DURASI_TRANSISI } from "./data/warna";
import { AdeganHewan } from "./scenes/hewan/AdeganHewan";
import { OutroHewan } from "./scenes/hewan/OutroHewan";
import { Intro } from "./scenes/Intro";

export type BelajarHewanProps = {
  judul: string;
  daftarHewan: DataHewan[];
  pakaiMusik: boolean;
};

const timing = linearTiming({ durationInFrames: DURASI_TRANSISI });
const arah = ["from-right", "from-bottom", "from-left", "from-top"] as const;

/** Barisan kepala hewan yang bermunculan di bagian bawah intro. */
const ParadeHewan: React.FC<{ daftar: DataHewan[] }> = ({ daftar }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 40 }}>
      <div style={{ display: "flex", gap: 6 }}>
        {daftar.map((h, i) => {
          const s = spring({ frame: frame - 40 - i * 5, fps, config: { damping: 9 } });
          return (
            <div key={h.id} style={{ transform: `scale(${s}) translateY(${Math.sin(frame / 6 + i) * 8}px)` }}>
              <Hewan hewan={h.id} ukuran={170} />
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
            {i % 2 === 0 ? (
              <TransitionSeries.Transition presentation={slide({ direction: arah[i % 4] })} timing={timing} />
            ) : (
              <TransitionSeries.Transition presentation={wipe({ direction: arah[i % 4] })} timing={timing} />
            )}
            <TransitionSeries.Sequence durationInFrames={tl.hewan[i].durasi} name={h.nama}>
              <AdeganHewan hewan={h} timing={tl.hewan[i]} />
            </TransitionSeries.Sequence>
          </React.Fragment>
        ))}
        <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={timing} />
        <TransitionSeries.Sequence durationInFrames={tl.outro.durasi} name="Outro">
          <OutroHewan daftar={daftarHewan} timing={tl.outro} />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
