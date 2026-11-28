import type { Habitat } from "../components/LatarHabitat";

export type IdHewan =
  | "kucing" | "anjing" | "burung" | "kudanil" | "kuda"
  | "panda" | "beruang" | "harimau" | "serigala" | "koala";

export type Hewan = {
  id: IdHewan;
  /** Nama Indonesia (tampil di layar) */
  nama: string;
  /** Nama Inggris */
  english: string;
  /** Tulisan di balon suara saat hewan bersuara */
  bunyi: string;
  /** Warna aksen (judul & label) */
  warna: string;
  /** Warna latar adegan */
  latar: string;
  /** Pemandangan latar belakang */
  habitat: Habitat;
};

export const DAFTAR_HEWAN: Hewan[] = [
  { id: "kucing", nama: "Kucing", english: "Cat", bunyi: "Meong!", warna: "#EF6C00", latar: "#FFF3E0", habitat: "taman" },
  { id: "anjing", nama: "Anjing", english: "Dog", bunyi: "Guk guk!", warna: "#8D5A3B", latar: "#EFEBE9", habitat: "halaman" },
  { id: "burung", nama: "Burung", english: "Bird", bunyi: "Cuit cuit!", warna: "#0288D1", latar: "#E1F5FE", habitat: "pohon" },
  { id: "kudanil", nama: "Kuda Nil", english: "Hippo", bunyi: "Hrooo!", warna: "#5C6BC0", latar: "#E8EAF6", habitat: "kolam" },
  { id: "kuda", nama: "Kuda", english: "Horse", bunyi: "Hiiihiii!", warna: "#6D4C41", latar: "#F1F8E9", habitat: "padang" },
  { id: "panda", nama: "Panda", english: "Panda", bunyi: "Ngiik!", warna: "#263238", latar: "#E8F5E9", habitat: "bambu" },
  { id: "beruang", nama: "Beruang", english: "Bear", bunyi: "Grrr!", warna: "#795548", latar: "#FBE9E7", habitat: "hutan" },
  { id: "harimau", nama: "Harimau", english: "Tiger", bunyi: "Aummm!", warna: "#E65100", latar: "#FFF8E1", habitat: "rimba" },
  { id: "serigala", nama: "Serigala", english: "Wolf", bunyi: "Auuuu!", warna: "#455A64", latar: "#E3F2FD", habitat: "malam" },
  { id: "koala", nama: "Koala", english: "Koala", bunyi: "Hrrr!", warna: "#546E7A", latar: "#F3E5F5", habitat: "pohon" },
];
