# Struktur Template Notion — Tracking Habit Harian & Mingguan

Brief Portolabs aslinya minta template Notion. Di repo ini saya bangun versi web app-nya
supaya logikanya bisa jalan dan dites, dan struktur Notion-nya saya tulis di sini supaya
brief-nya tetap terjawab dua-duanya. Struktur di bawah ini bisa dibuat ulang manual di Notion
dalam beberapa menit.

## Database 1: `Habits`

Satu baris = satu habit.

| Properti | Tipe | Isi |
|---|---|---|
| Nama | Title | Nama habit, mis. "Baca buku 15 menit" |
| Kategori | Select | Kesehatan, Belajar, Kerja, Ibadah, Keuangan, Umum |
| Target per minggu | Number | 1–7 |
| Aktif | Checkbox | Habit yang sedang dijalankan |
| Log | Relation | Ke database `Habit Log` |

## Database 2: `Habit Log`

Satu baris = satu centang di satu hari. Ini yang bikin streak dan statistik bisa dihitung,
bukan checkbox mingguan yang di-reset manual.

| Properti | Tipe | Isi |
|---|---|---|
| Judul | Title | Otomatis: nama habit + tanggal |
| Habit | Relation | Ke database `Habits` |
| Tanggal | Date | Hari habit dilakukan |
| Selesai | Checkbox | Centang kalau dilakukan |

## View yang disarankan

1. **Hari ini** (di `Habit Log`): filter `Tanggal = Today`, tampilkan sebagai list.
   Buat baris hari ini untuk tiap habit aktif, lalu centang yang selesai.
2. **Minggu ini** (di `Habit Log`): filter `Tanggal` dalam minggu berjalan,
   group by `Habit`, supaya kelihatan sudah berapa kali dari target mingguan.
3. **Kalender**: view Calendar di `Habit Log` berdasarkan `Tanggal`,
   buat lihat pola bolongnya di mana.
4. **Semua habit** (di `Habits`): tabel habit aktif + target mingguan.

## Rollup & formula

Di database `Habits`, tambahkan:

- **Total centang** — Rollup dari `Log`, hitung `Count` baris dengan `Selesai` tercentang.
- **Terakhir dilakukan** — Rollup dari `Log`, ambil `Latest date` dari `Tanggal`.
- **Hari sejak terakhir** — Formula:
  `dateBetween(now(), prop("Terakhir dilakukan"), "days")`
  Kalau hasilnya 0 berarti hari ini sudah, 1 berarti kemarin (streak belum putus),
  lebih dari 1 berarti streak putus.

Catatan jujur: streak berturut-turut yang persis seperti di web app (hitung mundur hari
per hari sampai ketemu bolong) tidak bisa dihitung murni pakai formula Notion tanpa bantuan
database perantara, jadi di template Notion cukup pakai indikator "hari sejak terakhir" di atas.
Di web app repo ini streak-nya dihitung persis, lihat `currentStreak` di `logic.js`.
