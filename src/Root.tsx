import React from "react";
import { Composition } from "remotion";
import { BelajarWarna, type BelajarWarnaProps } from "./BelajarWarna";
import { BelajarHewan, type BelajarHewanProps } from "./BelajarHewan";
import { DAFTAR_HEWAN } from "./data/hewan";
import { Panggung3D } from "./components/Panggung3D";
import { ShortHewan, timelineShort } from "./ShortHewan";
import { buatTimeline } from "./data/timeline";
import { buatTimelineHewan } from "./data/timeline-hewan";
import { DAFTAR_WARNA, FPS } from "./data/warna";

const defaultProps: BelajarWarnaProps = {
  judul: "Belajar Warna",
  daftarWarna: DAFTAR_WARNA,
  pakaiMusik: true,
};

const propsHewan: BelajarHewanProps = {
  judul: "Mengenal Hewan",
  daftarHewan: DAFTAR_HEWAN,
  pakaiMusik: true,
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Video utama YouTube (16:9, Full HD). Durasi mengikuti panjang narasi. */}
      <Composition
        id="BelajarWarna"
        component={BelajarWarna}
        width={1920}
        height={1080}
        fps={FPS}
        durationInFrames={buatTimeline(DAFTAR_WARNA).total}
        defaultProps={defaultProps}
        calculateMetadata={({ props }) => ({
          durationInFrames: buatTimeline(props.daftarWarna).total,
        })}
      />
      {/* Video nama hewan (Indonesia & Inggris) dengan suara asli hewan */}
      <Composition
        id="BelajarHewan"
        component={BelajarHewan}
        width={1920}
        height={1080}
        fps={FPS}
        durationInFrames={buatTimelineHewan(DAFTAR_HEWAN).total}
        defaultProps={propsHewan}
        calculateMetadata={({ props }) => ({
          durationInFrames: buatTimelineHewan(props.daftarHewan).total,
        })}
      />
      {/* YouTube Shorts 9:16: satu video per hewan */}
      {DAFTAR_HEWAN.map((h) => (
        <Composition
          key={h.id}
          id={`Short-${h.id}`}
          component={ShortHewan}
          width={1080}
          height={1920}
          fps={FPS}
          durationInFrames={timelineShort(h.id).total}
          defaultProps={{ id: h.id, pakaiMusik: true }}
        />
      ))}
      {/* Uji tampilan hewan 3D (sementara, untuk pratinjau) */}
      <Composition
        id="Uji3D"
        component={Panggung3D}
        width={1920}
        height={1080}
        fps={FPS}
        durationInFrames={240}
        defaultProps={{ hewan: "anjing", latar: "latar3d/uji.jpg", bersuara: [120, 190] as [number, number] }}
      />
    </>
  );
};
