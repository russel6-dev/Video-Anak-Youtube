import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { MusikLatar } from "./components/MusikLatar";
import { DAFTAR_HEWAN, type IdHewan } from "./data/hewan";
import { buatTimelineHewan } from "./data/timeline-hewan";
import { FPS } from "./data/warna";
import { AdeganHewan3D } from "./scenes/hewan/AdeganHewan3D";

export type ShortHewanProps = { id: IdHewan; pakaiMusik: boolean };

/** Ekor video Shorts: sisa waktu setelah hewan bersuara sebelum memudar. */
export const EKOR_SHORT = Math.round(1.2 * FPS);

export const timelineShort = (id: IdHewan) => {
  const h = DAFTAR_HEWAN.find((x) => x.id === id)!;
  const tl = buatTimelineHewan([h]);
  const adegan = tl.hewan[0];
  // adegan di Shorts tidak diawali transisi: mulai lebih cepat
  const geser = 15;
  const timing = {
    ...adegan,
    nama: { ...adegan.nama, mulai: adegan.nama.mulai - geser },
    english: { ...adegan.english, mulai: adegan.english.mulai - geser },
    ajakan: { ...adegan.ajakan, mulai: adegan.ajakan.mulai - geser },
    suara: adegan.suara ? { ...adegan.suara, mulai: adegan.suara.mulai - geser } : null,
    bersuara: [adegan.bersuara[0] - geser, adegan.bersuara[1] - geser] as [number, number],
    durasi: adegan.durasi - geser + EKOR_SHORT,
  };
  const intervalSuara: [number, number][] = [
    [timing.nama.mulai, timing.ajakan.mulai + timing.ajakan.durasi],
    timing.bersuara,
  ];
  return { hewan: h, timing, intervalSuara, total: timing.durasi };
};

/** YouTube Shorts 9:16 untuk satu hewan. */
export const ShortHewan: React.FC<ShortHewanProps> = ({ id, pakaiMusik }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const s = useMemo(() => timelineShort(id), [id]);
  const pudar = interpolate(frame, [durationInFrames - 15, durationInFrames - 1], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {pakaiMusik && <MusikLatar intervalNarasi={s.intervalSuara} />}
      <AbsoluteFill style={{ opacity: pudar }}>
        <Sequence durationInFrames={s.total}>
          <AdeganHewan3D hewan={s.hewan} timing={s.timing} vertikal />
        </Sequence>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
