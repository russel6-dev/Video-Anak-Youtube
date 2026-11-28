"""Mengunduh suara asli hewan berlisensi bebas dari Wikimedia Commons.

Daftar file ada di tools/suara-hewan.json:
  { "kucing": {"file": "File:Contoh.ogg", "mulai": 0.0, "maks": 3.5}, ... }
    file  : judul file di commons.wikimedia.org
    mulai : (opsional) detik awal potongan yang dipakai
    maks  : (opsional) panjang maksimal (detik)

Hasil:
  public/suara-hewan/<id>.mp3          suara yang sudah dirapikan
  src/data/durasi-suara-hewan.json     durasi tiap suara (untuk timing video)
  public/suara-hewan/KREDIT.md         judul, pembuat, lisensi & tautan tiap suara.
                                       WAJIB dicantumkan di deskripsi YouTube untuk
                                       lisensi CC BY / CC BY-SA.

Pemakaian: python tools/ambil_suara_hewan.py [id ...]   (butuh ffmpeg)
"""
import json
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

AKAR = Path(__file__).resolve().parent.parent
DAFTAR = AKAR / "tools" / "suara-hewan.json"
KELUARAN = AKAR / "public" / "suara-hewan"
DURASI = AKAR / "src" / "data" / "durasi-suara-hewan.json"
KREDIT = KELUARAN / "KREDIT.md"
INFO = KELUARAN / "info.json"
UA = {"User-Agent": "KidsVideoSoundFinder/1.0 (educational video project)"}
LOUDNESS = -18


def ambil(url: str) -> bytes:
    for _ in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            tunggu = int(e.headers.get("retry-after", 20)) + 5
            print(f"  (dibatasi Wikimedia, tunggu {tunggu} detik)", flush=True)
            time.sleep(tunggu)
    sys.exit("Wikimedia terus membatasi permintaan; coba lagi nanti.")


def info_file(judul: str) -> dict:
    q = urllib.parse.urlencode(dict(action="query", titles=judul, prop="imageinfo",
                                    iiprop="url|extmetadata", format="json"))
    data = json.loads(ambil(f"https://commons.wikimedia.org/w/api.php?{q}"))
    hal = next(iter(data["query"]["pages"].values()))
    if "imageinfo" not in hal:
        sys.exit(f"File tidak ditemukan di Commons: {judul}")
    ii = hal["imageinfo"][0]
    m = ii.get("extmetadata", {})
    bersih = lambda k: re.sub(r"<[^>]+>", "", m.get(k, {}).get("value", "")).strip()
    return dict(
        judul=judul,
        url=ii["url"],
        halaman=ii.get("descriptionurl", ""),
        lisensi=bersih("LicenseShortName"),
        pembuat=bersih("Artist") or "tidak diketahui",
    )


def durasi(path: Path) -> float:
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                   "-of", "default=nw=1:nk=1", str(path)])
    return round(float(out), 3)


def rapikan(mentah: Path, tujuan: Path, mulai: float, maks: float):
    af = (
        "silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.03,"
        f"atrim=0:{maks},"
        "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.1,areverse,"
        f"afade=t=in:d=0.02,loudnorm=I={LOUDNESS}:TP=-1.5:LRA=11"
    )
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(mulai), "-i", str(mentah), "-af", af,
                    "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-q:a", "2", str(tujuan)], check=True)
    # fade-out halus di 0,25 detik terakhir
    d = durasi(tujuan)
    tmp = tujuan.with_suffix(".tmp.mp3")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(tujuan), "-af",
                    f"afade=t=out:st={max(0, d - 0.25)}:d=0.25", "-c:a", "libmp3lame", "-q:a", "2", str(tmp)], check=True)
    tmp.replace(tujuan)


def main():
    daftar = json.loads(DAFTAR.read_text())
    pilih = sys.argv[1:] or list(daftar)
    KELUARAN.mkdir(parents=True, exist_ok=True)
    dur = json.loads(DURASI.read_text()) if DURASI.exists() else {}
    info = json.loads(INFO.read_text()) if INFO.exists() else {}

    for id_ in pilih:
        c = daftar[id_]
        i = info_file(c["file"])
        print(f"{id_:10s} [{i['lisensi']}] {c['file']} — {i['pembuat'][:40]}", flush=True)
        with tempfile.TemporaryDirectory() as tmp:
            mentah = Path(tmp) / ("asli" + Path(urllib.parse.urlparse(i["url"]).path).suffix)
            mentah.write_bytes(ambil(i["url"]))
            rapikan(mentah, KELUARAN / f"{id_}.mp3", c.get("mulai", 0.0), c.get("maks", 3.5))
        dur[id_] = durasi(KELUARAN / f"{id_}.mp3")
        info[id_] = i
        time.sleep(3)

    urut = [k for k in daftar if k in dur]
    DURASI.write_text(json.dumps({k: dur[k] for k in urut}, indent=2) + "\n")
    INFO.write_text(json.dumps({k: info[k] for k in urut}, indent=2, ensure_ascii=False) + "\n")
    baris = ["# Kredit suara hewan", "",
             "Suara asli hewan dari Wikimedia Commons. Untuk lisensi CC BY / CC BY-SA, cantumkan kredit ini",
             "di deskripsi video YouTube.", ""]
    for k in urut:
        i = info[k]
        baris.append(f"- **{k}**: \"{i['judul'][5:]}\" oleh {i['pembuat']}, lisensi {i['lisensi']} — {i['halaman']}")
    KREDIT.write_text("\n".join(baris) + "\n")
    print(f"\nSelesai. Kredit: {KREDIT.relative_to(AKAR)}")


if __name__ == "__main__":
    main()
