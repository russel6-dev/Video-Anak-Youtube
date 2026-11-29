import React from "react";
import { Img, staticFile } from "remotion";
import type { IdHewan } from "../data/hewan";

/** Hewan yang aset 3D-nya ikut membawa tempat bertengger (tiang/batang): versi 2D hanya hewannya. */
const KHUSUS_2D: ReadonlySet<string> = new Set(["burung", "koala"]);

/** Potongan foto asli hewan (tanpa latar) dengan bayangan lembut. */
export const FotoHewan: React.FC<{ id: IdHewan; tinggi: number; lebarMaks?: number }> = ({ id, tinggi, lebarMaks }) => (
  <Img
    src={staticFile(KHUSUS_2D.has(id) ? `hewan2d/${id}.png` : `hewan3d/${id}.png`)}
    style={{
      height: tinggi,
      maxWidth: lebarMaks,
      objectFit: "contain",
      objectPosition: "50% 100%",
      filter: "drop-shadow(0 14px 14px rgba(0,0,0,0.3))",
    }}
  />
);
