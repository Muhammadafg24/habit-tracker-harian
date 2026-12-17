# Habit Tracker Harian & Mingguan

Web app buat nyentang habit tiap hari, jaga streak, dan lihat target mingguan tercapai
atau belum. Saya bangun pakai HTML, CSS, dan JavaScript biasa, tanpa framework dan tanpa
build step, jadi tinggal dibuka saja.

> **Proyek konsep untuk portofolio.** Saya buat berdasarkan brief Portolabs
> ["Pembuatan Template Notion untuk Tracking Habit Harian & Mingguan"](https://portolabs.id/app/brief/pembuatan-template-notion-untuk-tracking-habit-harian-and-mingguan)
> oleh Portolabs. Ini bukan pekerjaan klien berbayar. Brief aslinya minta template Notion;
> saya bangun versi web app-nya supaya logikanya benar-benar jalan dan bisa saya tes,
> sedangkan struktur template Notion-nya saya tulis di [`template-notion.md`](template-notion.md).
> Habit yang muncul pertama kali itu data contoh, bukan data pengguna beneran.

## Fitur

- **Checklist hari ini** — centang habit yang sudah dilakukan, lengkap dengan streak dan
  progres minggu berjalan per habit.
- **Grid mingguan Senin–Minggu** — klik kotak hari untuk centang atau batalkan, bisa
  pindah ke minggu lalu/depan. Hari yang belum lewat tidak bisa dicentang.
- **Target per minggu** — tiap habit punya target 1–7 kali seminggu, jadi habit olahraga
  3x seminggu tidak dihitung gagal di hari istirahatnya.
- **Streak** — rentetan hari berturut-turut. Kalau hari ini belum dicentang tapi kemarin
  sudah, streak belum dianggap putus.
- **Statistik 30 hari** — persen tercapai dibanding target mingguan, bukan dibanding
  30 hari penuh, plus streak terpanjang dan total centang.
- **Tambah / edit / hapus habit**, dengan kategori dan warna sendiri, plus filter kategori.
- **Ekspor CSV** riwayat 30 hari terakhir, satu baris per habit per hari.
- Data tersimpan di `localStorage` browser kamu. Tidak ada server, tidak ada akun,
  tidak ada data yang dikirim ke mana-mana.
- Responsif buat HP dan desktop, dan SEO dasar (meta description, Open Graph,
  JSON-LD, `robots.txt`, `sitemap.xml`).

## Cara jalanin

Paling gampang, buka `index.html` langsung di browser.

Kalau mau lewat server lokal:

```bash
python3 -m http.server 8000
# lalu buka http://localhost:8000
```

## Tes

Logika hitungnya saya pisah di `logic.js` sebagai fungsi murni (tanggal, streak,
progres mingguan, rate 30 hari, CSV), jadi bisa dites tanpa browser:

```bash
node test_logic.js
# 40 lulus, 0 gagal dari 40 tes.
```

Yang dites antara lain: awal minggu Senin (termasuk hari Minggu), toggle centang dan
penolakan tanggal masa depan, streak yang belum putus kalau hari ini belum dicentang,
target mingguan, rate 30 hari sesuai target, ringkasan, dan escape CSV.

## Struktur file

| File | Isi |
|---|---|
| `index.html` | Halaman utama + SEO |
| `styles.css` | Tampilan, responsif |
| `logic.js` | Logika inti: tanggal, streak, progres, statistik, CSV |
| `app.js` | UI, render, form, `localStorage`, data contoh |
| `test_logic.js` | Tes logika (Node, tanpa dependency) |
| `template-notion.md` | Struktur template Notion sesuai brief aslinya |
| `robots.txt`, `sitemap.xml` | SEO |

## Catatan saya

Bagian yang paling perlu hati-hati di project ini soal tanggal. Saya pakai kunci tanggal
lokal `YYYY-MM-DD` di mana-mana, bukan `toISOString()` yang pakai UTC, karena kalau pakai
UTC centangan jam 5 pagi di Indonesia bisa tercatat di hari kemarin. Awal minggu saya pakai
Senin, sesuai kebiasaan di sini. Data contoh saya buat relatif terhadap hari ini, jadi
kapan pun halaman ini dibuka, streak dan grid-nya langsung kelihatan hidup.

Dibuat oleh Muhammad Aditiya Fieri Gunawan.
