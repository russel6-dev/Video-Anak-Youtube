"""Mengunduh suara asli hewan berlisensi bebas dari Wikimedia Commons.

Daftar file ada di tools/suara-hewan.json:
  { "kucing": {"file": "File:Contoh.ogg", "mulai": 0.0, "maks": 3.5}, ... }
    file  : judul file di commons.wikimedia.org
    mulai : (opsional) detik awal potongan, atau "auto" = cari bagian paling ramai
    maks  : (opsional) panjang maksimal (detik)
  Atau suara dari ElevenLabs Sound Effects (butuh izin Sound Effects pada API key):
  { "anjing": {"elevenlabs": "small cute puppy barking twice", "maks": 2.5} }

Hasil:
  public/suara-hewan/<id>.mp3          suara yang sudah dirapikan
  src/data/durasi-suara-hewan.json     durasi tiap suara (untuk timing video)
  public/suara-hewan/KREDIT.md         judul, pembuat, lisensi & tautan tiap suara.
                                       WAJIB dicantumkan di deskripsi YouTube untuk
                                       lisensi CC BY / CC BY-SA.

Pemakaian: python tools/ambil_suara_hewan.py [id ...] [--ulang]   (butuh ffmpeg)
  Suara yang sudah ada dan sumbernya tidak berubah dilewati (pakai --ulang untuk memaksa).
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
LOUDNESS = -11  # lebih kencang dari narasi (~-16) supaya suara hewan menonjol


def ambil(url: str) -> bytes:
    for _ in range(40):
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


def cari_bagian_ramai(path: Path, panjang: float) -> float:
    """Cari detik awal potongan sepanjang `panjang` dengan energi suara terbesar."""
    raw = subprocess.check_output(["ffmpeg", "-loglevel", "error", "-i", str(path), "-ac", "1", "-ar", "8000",
                                   "-f", "s16le", "-"])
    import array
    x = array.array("h", raw)
    blok = 800  # 0,1 detik
    energi = [sum(v * v for v in x[i:i + blok]) / blok for i in range(0, len(x) - blok, blok)]
    n = max(1, int(panjang * 10))
    if len(energi) <= n:
        return 0.0
    jumlah = [sum(energi[i:i + n]) for i in range(len(energi) - n)]
    terbaik = max(range(len(jumlah)), key=jumlah.__getitem__)
    return max(0.0, terbaik / 10 - 0.1)


def sound_effect_elevenlabs(deskripsi: str, detik: float) -> bytes:
    body = json.dumps({"text": deskripsi, "duration_seconds": detik, "prompt_influence": 0.6}).encode()
    req = urllib.request.Request(
        "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128", data=body,
        headers={"xi-api-key": __import__("os").environ.get("ELEVENLABS_API_KEY", "sk_proxy-injected"),
                 "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=180) as r:
        return r.read()


def rapikan(mentah: Path, tujuan: Path, mulai, maks: float):
    if mulai == "auto":
        mulai = cari_bagian_ramai(mentah, maks)
    af = (
        "silenceremove=start_periods=1:start_threshold=-40dB:start_silence=0.03,"
        f"atrim=0:{maks},"
        "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.1,areverse,"
        f"afade=t=in:d=0.02,loudnorm=I={LOUDNESS}:TP=-1:LRA=11"
    )
    perintah = lambda f: ["ffmpeg", "-loglevel", "error", "-y", "-ss", str(mulai), "-i", str(mentah), "-af", f,
                          "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-q:a", "2", str(tujuan)]
    try:
        subprocess.run(perintah(af), check=True, timeout=60)
    except subprocess.TimeoutExpired:
        # silenceremove kadang macet pada suara yang tidak pernah hening; potong tanpa itu
        subprocess.run(perintah(f"atrim=0:{maks},afade=t=in:d=0.02,loudnorm=I={LOUDNESS}:TP=-1:LRA=11"), check=True)
    # fade-out halus di 0,25 detik terakhir
    d = durasi(tujuan)
    tmp = tujuan.with_suffix(".tmp.mp3")
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(tujuan), "-af",
                    f"afade=t=out:st={max(0, d - 0.25)}:d=0.25", "-c:a", "libmp3lame", "-q:a", "2", str(tmp)], check=True)
    tmp.replace(tujuan)


def simpan(daftar, dur, info):
    urut = [k for k in daftar if k in dur]
    DURASI.write_text(json.dumps({k: dur[k] for k in urut}, indent=2) + "\n")
    INFO.write_text(json.dumps({k: info[k] for k in urut}, indent=2, ensure_ascii=False) + "\n")
    baris = ["# Kredit suara hewan", "",
             "Suara asli hewan dari Wikimedia Commons. Untuk lisensi CC BY / CC BY-SA, cantumkan kredit ini",
             "di deskripsi video YouTube.", ""]
    for k in urut:
        i = info[k]
        if i["halaman"]:
            baris.append(f"- **{k}**: \"{i['judul'][5:]}\" oleh {i['pembuat']}, lisensi {i['lisensi']} — {i['halaman']}")
        else:
            baris.append(f"- **{k}**: dibuat dengan ElevenLabs Sound Effects ({i['pembuat']})")
    KREDIT.write_text("\n".join(baris) + "\n")


def main():
    daftar = json.loads(DAFTAR.read_text())
    pilih = [a for a in sys.argv[1:] if not a.startswith("--")] or list(daftar)
    KELUARAN.mkdir(parents=True, exist_ok=True)
    dur = json.loads(DURASI.read_text()) if DURASI.exists() else {}
    info = json.loads(INFO.read_text()) if INFO.exists() else {}

    ulang = "--ulang" in sys.argv
    pilih = [p for p in pilih if not p.startswith("--")]
    for id_ in pilih:
        c = daftar[id_]
        sumber = c.get("file") or c.get("elevenlabs")
        if not ulang and (KELUARAN / f"{id_}.mp3").exists() and info.get(id_, {}).get("sumber") == sumber:
            continue  # sudah ada & sumbernya sama
        if "elevenlabs" in c:
            i = dict(judul="ElevenLabs Sound Effects", url="", halaman="",
                     lisensi="ElevenLabs (lihat syarat paket)", pembuat=f'AI: "{c["elevenlabs"]}"')
        elif "url" in c:  # info sudah diketahui dari hasil pencarian, hemat permintaan ke API
            i = dict(judul=c["file"], url=c["url"], lisensi=c["lisensi"], pembuat=c["pembuat"],
                     halaman="https://commons.wikimedia.org/wiki/" + urllib.parse.quote(c["file"].replace(" ", "_")))
        else:
            i = info_file(c["file"])
        print(f"{id_:10s} [{i['lisensi']}] {i['judul']} — {i['pembuat'][:40]}", flush=True)
        with tempfile.TemporaryDirectory() as tmp:
            if "elevenlabs" in c:
                mentah = Path(tmp) / "asli.mp3"
                mentah.write_bytes(sound_effect_elevenlabs(c["elevenlabs"], c.get("durasi_buat", 3.0)))
            else:
                mentah = Path(tmp) / ("asli" + Path(urllib.parse.urlparse(i["url"]).path).suffix)
                mentah.write_bytes(ambil(i["url"]))
            rapikan(mentah, KELUARAN / f"{id_}.mp3", c.get("mulai", 0.0), c.get("maks", 3.5))
        dur[id_] = durasi(KELUARAN / f"{id_}.mp3")
        info[id_] = dict(i, sumber=sumber)
        simpan(daftar, dur, info)
        time.sleep(3)

    simpan(daftar, dur, info)
    print(f"\nSelesai. Kredit: {KREDIT.relative_to(AKAR)}")


if __name__ == "__main__":
    main()
