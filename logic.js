// Logika inti Habit Tracker — fungsi murni, tanpa DOM, supaya gampang dites.
// Dipakai bareng oleh app.js (browser) dan test_logic.js (Node).
(function (root) {
  "use strict";

  var KATEGORI = ["Kesehatan", "Belajar", "Kerja", "Ibadah", "Keuangan", "Umum"];

  // --- Tanggal: semua pakai kunci lokal "YYYY-MM-DD", bukan UTC ---
  function dateKey(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function parseKey(key) {
    var p = key.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  function addDays(key, n) {
    var d = parseKey(key);
    d.setDate(d.getDate() + n);
    return dateKey(d);
  }

  // Senin sebagai awal minggu (konvensi Indonesia).
  function startOfWeek(key) {
    var d = parseKey(key);
    var dow = d.getDay(); // 0=Minggu ... 6=Sabtu
    var diff = dow === 0 ? -6 : 1 - dow;
    d.setDate(d.getDate() + diff);
    return dateKey(d);
  }

  function weekKeys(key) {
    var start = startOfWeek(key);
    var out = [];
    for (var i = 0; i < 7; i++) out.push(addDays(start, i));
    return out;
  }

  function isValidKey(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key || "")) return false;
    return dateKey(parseKey(key)) === key;
  }

  // --- Habit ---
  // habit = { id, nama, kategori, targetPerMinggu (1-7), warna, checks: { "YYYY-MM-DD": true } }
  function validateHabit(input) {
    var errors = [];
    var nama = (input.nama || "").trim();
    if (!nama) errors.push("Nama habit wajib diisi.");
    if (nama.length > 60) errors.push("Nama habit maksimal 60 karakter.");
    var target = Number(input.targetPerMinggu);
    if (!Number.isInteger(target) || target < 1 || target > 7) {
      errors.push("Target per minggu harus angka 1 sampai 7.");
    }
    var kategori = (input.kategori || "Umum").trim() || "Umum";
    if (kategori.length > 30) errors.push("Kategori maksimal 30 karakter.");
    return {
      ok: errors.length === 0,
      errors: errors,
      value: { nama: nama, kategori: kategori, targetPerMinggu: target },
    };
  }

  function isChecked(habit, key) {
    return !!(habit.checks && habit.checks[key]);
  }

  // Toggle satu hari. Tanggal masa depan tidak boleh dicentang.
  function toggleCheck(habit, key, todayKey) {
    if (!isValidKey(key)) return { ok: false, error: "Tanggal tidak valid." };
    if (key > todayKey) return { ok: false, error: "Tanggal masa depan belum bisa dicentang." };
    var checks = Object.assign({}, habit.checks || {});
    if (checks[key]) delete checks[key];
    else checks[key] = true;
    return { ok: true, habit: Object.assign({}, habit, { checks: checks }) };
  }

  function countInRange(habit, fromKey, toKey) {
    var n = 0;
    var k = fromKey;
    while (k <= toKey) {
      if (isChecked(habit, k)) n++;
      k = addDays(k, 1);
    }
    return n;
  }

  // Streak saat ini: rentetan hari berturut-turut yang berakhir hari ini,
  // atau kemarin kalau hari ini belum dicentang (streak belum putus).
  function currentStreak(habit, todayKey) {
    var cursor = isChecked(habit, todayKey) ? todayKey : addDays(todayKey, -1);
    if (!isChecked(habit, cursor)) return 0;
    var streak = 0;
    while (isChecked(habit, cursor)) {
      streak++;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  function longestStreak(habit, todayKey) {
    var keys = Object.keys(habit.checks || {}).filter(function (k) {
      return isValidKey(k) && k <= todayKey;
    }).sort();
    var best = 0, run = 0, prev = null;
    keys.forEach(function (k) {
      run = prev !== null && addDays(prev, 1) === k ? run + 1 : 1;
      if (run > best) best = run;
      prev = k;
    });
    return best;
  }

  function weeklyProgress(habit, refKey) {
    var keys = weekKeys(refKey);
    var done = keys.filter(function (k) { return isChecked(habit, k); }).length;
    var target = habit.targetPerMinggu || 7;
    return {
      done: done,
      target: target,
      percent: Math.min(100, Math.round((done / target) * 100)),
      tercapai: done >= target,
    };
  }

  // Persen 30 hari terakhir dibanding target mingguan (bukan dibanding 30 hari penuh,
  // supaya habit 3x seminggu tidak kelihatan selalu gagal).
  function rate30(habit, todayKey) {
    var from = addDays(todayKey, -29);
    var done = countInRange(habit, from, todayKey);
    var expected = Math.max(1, Math.round(((habit.targetPerMinggu || 7) * 30) / 7));
    return {
      done: done,
      expected: expected,
      percent: Math.min(100, Math.round((done / expected) * 100)),
    };
  }

  function habitStats(habit, todayKey) {
    return {
      streak: currentStreak(habit, todayKey),
      longest: longestStreak(habit, todayKey),
      mingguIni: weeklyProgress(habit, todayKey),
      rate30: rate30(habit, todayKey),
      totalCheck: Object.keys(habit.checks || {}).length,
      hariIni: isChecked(habit, todayKey),
    };
  }

  function summary(habits, todayKey) {
    var total = habits.length;
    var selesaiHariIni = habits.filter(function (h) { return isChecked(h, todayKey); }).length;
    var targetTercapai = habits.filter(function (h) {
      return weeklyProgress(h, todayKey).tercapai;
    }).length;
    var streakTerpanjang = habits.reduce(function (m, h) {
      return Math.max(m, currentStreak(h, todayKey));
    }, 0);
    return {
      totalHabit: total,
      selesaiHariIni: selesaiHariIni,
      persenHariIni: total === 0 ? 0 : Math.round((selesaiHariIni / total) * 100),
      targetMingguanTercapai: targetTercapai,
      streakTerpanjang: streakTerpanjang,
    };
  }

  function csvEscape(v) {
    var s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  // Ekspor riwayat centang 30 hari terakhir, satu baris per habit per hari.
  function toCSV(habits, todayKey) {
    var lines = ["habit,kategori,tanggal,status"];
    habits.forEach(function (h) {
      for (var i = 29; i >= 0; i--) {
        var k = addDays(todayKey, -i);
        lines.push([csvEscape(h.nama), csvEscape(h.kategori), k,
          isChecked(h, k) ? "selesai" : "belum"].join(","));
      }
    });
    return lines.join("\n") + "\n";
  }

  var api = {
    KATEGORI: KATEGORI,
    dateKey: dateKey, parseKey: parseKey, addDays: addDays,
    startOfWeek: startOfWeek, weekKeys: weekKeys, isValidKey: isValidKey,
    validateHabit: validateHabit, isChecked: isChecked, toggleCheck: toggleCheck,
    countInRange: countInRange, currentStreak: currentStreak,
    longestStreak: longestStreak, weeklyProgress: weeklyProgress,
    rate30: rate30, habitStats: habitStats, summary: summary, toCSV: toCSV,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HabitLogic = api;
})(typeof window !== "undefined" ? window : this);
