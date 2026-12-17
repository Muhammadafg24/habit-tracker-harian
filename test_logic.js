// Tes logika Habit Tracker. Jalankan: node test_logic.js
"use strict";
const L = require("./logic.js");

let pass = 0, fail = 0;
function eq(actual, expected, label) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a === e) { pass++; }
  else { fail++; console.log(`GAGAL: ${label} — dapat ${a}, harusnya ${e}`); }
}
function habit(checks, target = 7) {
  const c = {};
  checks.forEach((k) => (c[k] = true));
  return { id: "h1", nama: "Baca buku", kategori: "Belajar", targetPerMinggu: target, checks: c };
}

// Tanggal
eq(L.dateKey(new Date(2026, 11, 17)), "2026-12-17", "dateKey");
eq(L.addDays("2026-12-31", 1), "2027-01-01", "addDays lewat tahun");
eq(L.addDays("2026-03-01", -1), "2026-02-28", "addDays mundur lewat bulan");
eq(L.isValidKey("2026-02-30"), false, "tanggal mustahil ditolak");
eq(L.isValidKey("17-12-2026"), false, "format salah ditolak");

// Minggu (Senin–Minggu). 17 Des 2026 itu Kamis, minggunya mulai Senin 14 Des.
eq(L.startOfWeek("2026-12-17"), "2026-12-14", "awal minggu Kamis");
eq(L.startOfWeek("2026-12-20"), "2026-12-14", "awal minggu Minggu");
eq(L.startOfWeek("2026-12-14"), "2026-12-14", "awal minggu Senin");
eq(L.weekKeys("2026-12-17").length, 7, "seminggu 7 hari");
eq(L.weekKeys("2026-12-17")[6], "2026-12-20", "akhir minggu Minggu");

// Validasi
eq(L.validateHabit({ nama: "  Lari pagi ", kategori: "Kesehatan", targetPerMinggu: 3 }).ok, true, "habit valid");
eq(L.validateHabit({ nama: "   ", targetPerMinggu: 3 }).ok, false, "nama kosong ditolak");
eq(L.validateHabit({ nama: "Lari", targetPerMinggu: 8 }).ok, false, "target 8 ditolak");
eq(L.validateHabit({ nama: "Lari", targetPerMinggu: 0 }).ok, false, "target 0 ditolak");
eq(L.validateHabit({ nama: "Lari", targetPerMinggu: 2.5 }).ok, false, "target pecahan ditolak");

// Toggle
const h0 = habit([]);
const t1 = L.toggleCheck(h0, "2026-12-17", "2026-12-17");
eq(t1.ok && L.isChecked(t1.habit, "2026-12-17"), true, "toggle menyalakan");
eq(L.isChecked(L.toggleCheck(t1.habit, "2026-12-17", "2026-12-17").habit, "2026-12-17"), false, "toggle mematikan");
eq(L.toggleCheck(h0, "2026-12-18", "2026-12-17").ok, false, "masa depan ditolak");
eq(L.isChecked(h0, "2026-12-17"), false, "habit asli tidak berubah (immutable)");

// Streak
eq(L.currentStreak(habit(["2026-12-15", "2026-12-16", "2026-12-17"]), "2026-12-17"), 3, "streak 3 hari");
eq(L.currentStreak(habit(["2026-12-15", "2026-12-16"]), "2026-12-17"), 2, "hari ini belum centang, streak belum putus");
eq(L.currentStreak(habit(["2026-12-14", "2026-12-15"]), "2026-12-17"), 0, "bolong kemarin, streak putus");
eq(L.currentStreak(habit([]), "2026-12-17"), 0, "belum pernah centang");
eq(L.longestStreak(habit(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-05", "2026-12-06"]), "2026-12-17"), 3, "streak terpanjang");

// Progres mingguan (minggu 14–20 Des 2026)
const hw = habit(["2026-12-14", "2026-12-16", "2026-12-17"], 3);
eq(L.weeklyProgress(hw, "2026-12-17"), { done: 3, target: 3, percent: 100, tercapai: true }, "target mingguan tercapai");
eq(L.weeklyProgress(habit(["2026-12-14"], 4), "2026-12-17").percent, 25, "persen mingguan 25%");
eq(L.weeklyProgress(habit(["2026-12-07", "2026-12-08"], 2), "2026-12-17").done, 0, "minggu lalu tidak ikut hitung");

// Rate 30 hari: target 7x/minggu -> ekspektasi 30; 15 centang = 50%
const many = [];
for (let i = 0; i < 15; i++) many.push(L.addDays("2026-12-17", -i));
eq(L.rate30(habit(many, 7), "2026-12-17").percent, 50, "rate30 15/30 = 50%");
eq(L.rate30(habit(many, 7), "2026-12-17").expected, 30, "ekspektasi target harian");
// Target 3x/minggu -> ekspektasi 13; 13 centang = 100%
eq(L.rate30(habit(many.slice(0, 13), 3), "2026-12-17").percent, 100, "rate30 sesuai target mingguan");

// Ringkasan
const s = L.summary([
  habit(["2026-12-17", "2026-12-16"], 2),
  habit(["2026-12-14"], 5),
], "2026-12-17");
eq(s.totalHabit, 2, "ringkasan total");
eq(s.selesaiHariIni, 1, "ringkasan selesai hari ini");
eq(s.persenHariIni, 50, "ringkasan persen hari ini");
eq(s.targetMingguanTercapai, 1, "ringkasan target tercapai");
eq(s.streakTerpanjang, 2, "ringkasan streak terpanjang");
eq(L.summary([], "2026-12-17").persenHariIni, 0, "ringkasan kosong aman");

// CSV
const csv = L.toCSV([habit(["2026-12-17"])], "2026-12-17");
eq(csv.split("\n")[0], "habit,kategori,tanggal,status", "header CSV");
eq(csv.trim().split("\n").length, 31, "CSV 30 baris data + header");
eq(csv.includes("Baca buku,Belajar,2026-12-17,selesai"), true, "baris CSV selesai");
eq(L.toCSV([{ nama: 'Baca, "Buku"', kategori: "Belajar", targetPerMinggu: 7, checks: {} }], "2026-12-17")
  .includes('"Baca, ""Buku"""'), true, "CSV escape koma dan petik");

console.log(`\n${pass} lulus, ${fail} gagal dari ${pass + fail} tes.`);
process.exit(fail === 0 ? 0 : 1);
