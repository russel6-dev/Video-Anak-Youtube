import durasiNarasi from "./durasi-narasi-hewan.json";
import durasiSuara from "./durasi-suara-hewan.json";
import type { Hewan } from "./hewan";
import { akhir, pembuatKlip, type Klip } from "./timeline";
import { DURASI_TRANSISI, FPS } from "./warna";

export type TimingIntroHewan = { durasi: number; narasi: Klip };
export type TimingHewan = {
  durasi: number;
  nama: Klip;
  english: Klip;
  ajakan: Klip;
  /** Suara asli hewan; null jika file suara belum ada */
  suara: Klip | null;
  /** Rentang frame hewan "bersuara" (mulut terbuka & balon suara) */
  bersuara: [number, number];
};
export type TimingOutroHewan = { durasi: number; buka: Klip; hewan: Klip[]; tutup: Klip };

export type TimelineHewan = {
  intro: TimingIntroHewan;
  hewan: TimingHewan[];
  outro: TimingOutroHewan;
  intervalSuara: [number, number][];
  total: number;
};

const JEDA = {
  introMulai: 25,
  introAkhir: 20,
  hewanMulai: DURASI_TRANSISI + 5,
  antarKalimat: 10,
  sebelumSuara: 6,
  hewanAkhir: 30,
  outroMulai: 15,
  antarHewanOutro: 6,
  outroAkhir: 45,
  /** lama "bersuara" jika suara asli belum tersedia */
  suaraCadangan: 2 * FPS,
};

const narasi = pembuatKlip(
  durasiNarasi as Record<string, number>,
  "narasi-hewan",
  "python tools/buat_narasi_elevenlabs.py --proyek hewan",
);
const peta = durasiSuara as Record<string, number>;
const suaraAsli = (id: string, mulai: number): Klip | null =>
  peta[id] === undefined
    ? null
    : { id: `suara-${id}`, src: `suara-hewan/${id}.mp3`, mulai, durasi: Math.ceil(peta[id] * FPS) };

export const buatTimelineHewan = (daftar: Hewan[]): TimelineHewan => {
  const n = narasi("intro", JEDA.introMulai);
  const intro = { narasi: n, durasi: Math.max(4 * FPS, akhir(n) + JEDA.introAkhir) };

  const hewan = daftar.map((h): TimingHewan => {
    const nama = narasi(`${h.id}-nama`, JEDA.hewanMulai);
    const english = narasi(`${h.id}-english`, akhir(nama) + JEDA.antarKalimat);
    const ajakan = narasi(`${h.id}-suara`, akhir(english) + JEDA.antarKalimat);
    const mulaiSuara = akhir(ajakan) + JEDA.sebelumSuara;
    const suara = suaraAsli(h.id, mulaiSuara);
    const selesai = suara ? akhir(suara) : mulaiSuara + JEDA.suaraCadangan;
    return { nama, english, ajakan, suara, bersuara: [mulaiSuara, selesai], durasi: selesai + JEDA.hewanAkhir };
  });

  const buka = narasi("outro-buka", JEDA.outroMulai);
  const klipHewan: Klip[] = [];
  let t = akhir(buka) + JEDA.antarKalimat;
  for (const h of daftar) {
    const k = narasi(`outro-${h.id}`, t);
    klipHewan.push(k);
    t = akhir(k) + JEDA.antarHewanOutro;
  }
  const tutup = narasi("outro-tutup", t + JEDA.antarKalimat);
  const outro = { buka, hewan: klipHewan, tutup, durasi: akhir(tutup) + JEDA.outroAkhir };

  const durasiAdegan = [intro.durasi, ...hewan.map((h) => h.durasi), outro.durasi];
  const awal: number[] = [];
  let pos = 0;
  for (const d of durasiAdegan) {
    awal.push(pos);
    pos += d - DURASI_TRANSISI;
  }
  const rentang = (i: number, a: number, b: number): [number, number] => [awal[i] + a, awal[i] + b];
  const intervalSuara: [number, number][] = [
    rentang(0, intro.narasi.mulai, akhir(intro.narasi)),
    ...hewan.flatMap((h, i) => [
      rentang(i + 1, h.nama.mulai, akhir(h.ajakan)),
      rentang(i + 1, h.bersuara[0], h.bersuara[1]),
    ]),
    rentang(daftar.length + 1, outro.buka.mulai, akhir(outro.tutup)),
  ];
  return { intro, hewan, outro, intervalSuara, total: pos + DURASI_TRANSISI };
};
