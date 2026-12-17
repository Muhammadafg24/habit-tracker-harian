// UI Habit Tracker. Logika hitung ada di logic.js, file ini urusan tampilan + localStorage.
(function () {
  "use strict";
  var L = window.HabitLogic;
  var STORAGE_KEY = "habitku-v1";
  var NAMA_HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
  var NAMA_BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
    "Agustus", "September", "Oktober", "November", "Desember"];

  var todayKey = L.dateKey(new Date());
  var weekRef = todayKey; // minggu yang sedang ditampilkan di grid
  var editId = null;
  var habits = load();

  function uid() {
    return "h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // Data contoh dibuat relatif terhadap hari ini supaya streak & grid langsung kelihatan hidup.
  // Ini data contoh, bukan data pengguna beneran.
  function seedContoh() {
    function checksDari(pola) {
      // pola: array offset hari ke belakang yang dicentang, 0 = hari ini
      var c = {};
      pola.forEach(function (off) { c[L.addDays(todayKey, -off)] = true; });
      return c;
    }
    return [
      { id: uid(), nama: "Baca buku 15 menit", kategori: "Belajar", targetPerMinggu: 5, warna: "#0f766e",
        checks: checksDari([0, 1, 2, 3, 5, 6, 7, 8, 10, 12, 13, 15]) },
      { id: uid(), nama: "Olahraga pagi", kategori: "Kesehatan", targetPerMinggu: 3, warna: "#b45309",
        checks: checksDari([1, 3, 6, 8, 10, 13]) },
      { id: uid(), nama: "Catat pengeluaran", kategori: "Keuangan", targetPerMinggu: 7, warna: "#1d4ed8",
        checks: checksDari([0, 1, 2, 4, 5, 6, 7, 9, 10, 11, 12]) },
      { id: uid(), nama: "Belajar coding 1 jam", kategori: "Kerja", targetPerMinggu: 5, warna: "#7c3aed",
        checks: checksDari([0, 2, 3, 4, 7, 9, 11, 14]) },
      { id: uid(), nama: "Tidur sebelum jam 23.00", kategori: "Kesehatan", targetPerMinggu: 6, warna: "#be185d",
        checks: checksDari([1, 2, 3, 4, 5, 8, 9, 10]) },
    ];
  }

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) { /* localStorage tidak tersedia / rusak: pakai contoh */ }
    var seed = seedContoh();
    save(seed);
    return seed;
  }

  function save(data) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data || habits)); } catch (e) {}
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function formatTanggal(key) {
    var d = L.parseKey(key);
    var hari = NAMA_HARI[(d.getDay() + 6) % 7];
    return hari + ", " + d.getDate() + " " + NAMA_BULAN[d.getMonth()] + " " + d.getFullYear();
  }

  function formatSingkat(key) {
    var d = L.parseKey(key);
    return d.getDate() + " " + NAMA_BULAN[d.getMonth()].slice(0, 3);
  }

  var $ = function (id) { return document.getElementById(id); };

  function render() {
    todayKey = L.dateKey(new Date());
    $("tanggal-hari-ini").textContent = formatTanggal(todayKey);

    var s = L.summary(habits, todayKey);
    $("stat-hari-ini").textContent = s.selesaiHariIni + " / " + s.totalHabit;
    $("stat-persen").textContent = s.persenHariIni + "%";
    $("stat-target").textContent = s.targetMingguanTercapai + " / " + s.totalHabit;
    $("stat-streak").textContent = s.streakTerpanjang + " hari";

    renderHariIni();
    renderGrid();
    renderStatistik();
  }

  function habitTerfilter() {
    var kat = $("filter-kategori").value;
    return kat ? habits.filter(function (h) { return h.kategori === kat; }) : habits;
  }

  function renderHariIni() {
    var list = $("list-hari-ini");
    var tampil = habitTerfilter();
    $("kosong-hari-ini").hidden = tampil.length > 0;
    list.innerHTML = tampil.map(function (h) {
      var st = L.habitStats(h, todayKey);
      return '<li class="habit-item' + (st.hariIni ? " selesai" : "") + '">' +
        '<button type="button" class="check-btn" data-toggle="' + h.id + '" data-hari="' + todayKey + '"' +
        ' aria-label="Centang ' + esc(h.nama) + ' hari ini" aria-pressed="' + st.hariIni + '">✓</button>' +
        '<div class="habit-main"><div class="habit-nama"><span class="dot" style="background:' + esc(h.warna || "#0f766e") + '"></span>' + esc(h.nama) + "</div>" +
        '<div class="habit-meta">' + esc(h.kategori) + " · target " + h.targetPerMinggu + "x/minggu" +
        " · minggu ini " + st.mingguIni.done + "/" + st.mingguIni.target +
        (st.streak > 0 ? " · 🔥 streak " + st.streak + " hari" : "") + "</div></div>" +
        '<div class="habit-actions">' +
        '<button type="button" class="btn btn-ghost btn-small" data-edit="' + h.id + '">Edit</button>' +
        '<button type="button" class="btn btn-danger-ghost btn-small" data-hapus="' + h.id + '">Hapus</button>' +
        "</div></li>";
    }).join("");
  }

  function renderGrid() {
    var keys = L.weekKeys(weekRef);
    $("label-minggu").textContent = "(" + formatSingkat(keys[0]) + " – " + formatSingkat(keys[6]) + ")";
    var head = "<thead><tr><th style=\"text-align:left\">Habit</th>" + keys.map(function (k, i) {
      return '<th class="' + (k === todayKey ? "hari-ini" : "") + '">' + NAMA_HARI[i].slice(0, 3) +
        "<br>" + formatSingkat(k) + "</th>";
    }).join("") + "<th>Target</th></tr></thead>";
    var body = "<tbody>" + habitTerfilter().map(function (h) {
      var prog = L.weeklyProgress(h, weekRef);
      var cells = keys.map(function (k) {
        var on = L.isChecked(h, k);
        var future = k > todayKey;
        return '<td class="' + (k === todayKey ? "hari-ini" : "") + '">' +
          '<button type="button" class="cell-btn' + (on ? " on" : "") + '" data-toggle="' + h.id +
          '" data-hari="' + k + '"' + (future ? " disabled" : "") +
          ' aria-label="' + esc(h.nama) + " " + formatTanggal(k) + '" aria-pressed="' + on + '">✓</button></td>';
      }).join("");
      return '<tr><td class="nama"><span class="dot" style="background:' + esc(h.warna || "#0f766e") + '"></span>' +
        esc(h.nama) + "</td>" + cells +
        "<td>" + prog.done + "/" + prog.target + (prog.tercapai ? " ✓" : "") + "</td></tr>";
    }).join("") + "</tbody>";
    $("grid-minggu").innerHTML = head + body;
  }

  function renderStatistik() {
    $("list-statistik").innerHTML = habitTerfilter().map(function (h) {
      var st = L.habitStats(h, todayKey);
      return '<div class="stat-row"><div class="stat-row-head"><strong>' +
        '<span class="dot" style="background:' + esc(h.warna || "#0f766e") + '"></span>' + esc(h.nama) + "</strong>" +
        '<span class="stat-nums">streak ' + st.streak + " hari · terpanjang " + st.longest +
        " hari · total centang " + st.totalCheck + "</span></div>" +
        '<div class="bar" role="progressbar" aria-valuenow="' + st.rate30.percent + '" aria-valuemin="0" aria-valuemax="100">' +
        '<div style="width:' + st.rate30.percent + "%;background:" + esc(h.warna || "#0f766e") + '"></div></div>' +
        '<div class="bar-label">30 hari terakhir: ' + st.rate30.done + " dari target ±" + st.rate30.expected +
        " (" + st.rate30.percent + "%)</div></div>";
    }).join("") || '<p class="empty">Belum ada habit untuk dihitung.</p>';
  }

  function toggle(id, hari) {
    var idx = habits.findIndex(function (h) { return h.id === id; });
    if (idx < 0) return;
    var hasil = L.toggleCheck(habits[idx], hari, todayKey);
    if (!hasil.ok) { alert(hasil.error); return; }
    habits[idx] = hasil.habit;
    save();
    render();
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-toggle],[data-edit],[data-hapus]");
    if (!t) return;
    if (t.dataset.toggle) toggle(t.dataset.toggle, t.dataset.hari);
    else if (t.dataset.edit) mulaiEdit(t.dataset.edit);
    else if (t.dataset.hapus) hapusHabit(t.dataset.hapus);
  });

  function mulaiEdit(id) {
    var h = habits.find(function (x) { return x.id === id; });
    if (!h) return;
    editId = id;
    $("form-judul").textContent = "Edit habit";
    $("input-nama").value = h.nama;
    $("input-kategori").value = L.KATEGORI.includes(h.kategori) ? h.kategori : "Umum";
    $("input-target").value = String(h.targetPerMinggu);
    $("input-warna").value = h.warna || "#0f766e";
    $("btn-simpan").textContent = "Simpan perubahan";
    $("btn-batal-edit").hidden = false;
    $("input-nama").focus();
    $("form-habit").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function selesaiEdit() {
    editId = null;
    $("form-judul").textContent = "Tambah habit baru";
    $("btn-simpan").textContent = "Tambah habit";
    $("btn-batal-edit").hidden = true;
    $("form-habit").reset();
    $("input-target").value = "5";
    $("input-warna").value = "#0f766e";
  }

  function hapusHabit(id) {
    var h = habits.find(function (x) { return x.id === id; });
    if (!h) return;
    if (!confirm('Hapus habit "' + h.nama + '" beserta riwayat centangnya?')) return;
    habits = habits.filter(function (x) { return x.id !== id; });
    if (editId === id) selesaiEdit();
    save();
    render();
  }

  $("form-habit").addEventListener("submit", function (e) {
    e.preventDefault();
    var hasil = L.validateHabit({
      nama: $("input-nama").value,
      kategori: $("input-kategori").value,
      targetPerMinggu: $("input-target").value,
    });
    var errEl = $("form-error");
    if (!hasil.ok) {
      errEl.textContent = hasil.errors.join(" ");
      errEl.hidden = false;
      return;
    }
    errEl.hidden = true;
    if (editId) {
      var idx = habits.findIndex(function (h) { return h.id === editId; });
      habits[idx] = Object.assign({}, habits[idx], hasil.value, { warna: $("input-warna").value });
    } else {
      habits.push(Object.assign({ id: uid(), warna: $("input-warna").value, checks: {} }, hasil.value));
    }
    save();
    selesaiEdit();
    render();
  });

  $("btn-batal-edit").addEventListener("click", selesaiEdit);
  $("filter-kategori").addEventListener("change", render);
  $("minggu-lalu").addEventListener("click", function () { weekRef = L.addDays(weekRef, -7); renderGrid(); });
  $("minggu-depan").addEventListener("click", function () { weekRef = L.addDays(weekRef, 7); renderGrid(); });
  $("minggu-sekarang").addEventListener("click", function () { weekRef = todayKey; renderGrid(); });

  $("btn-export").addEventListener("click", function () {
    var blob = new Blob([L.toCSV(habits, todayKey)], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "habit-tracker-" + todayKey + ".csv";
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $("btn-reset-contoh").addEventListener("click", function () {
    if (!confirm("Ganti semua data sekarang dengan data contoh?")) return;
    habits = seedContoh();
    weekRef = todayKey;
    selesaiEdit();
    save();
    render();
  });

  $("btn-hapus-semua").addEventListener("click", function () {
    if (!confirm("Hapus SEMUA habit dan riwayat centang? Tindakan ini tidak bisa dibatalkan.")) return;
    habits = [];
    selesaiEdit();
    save();
    render();
  });

  // Isi pilihan kategori di form + filter
  $("input-kategori").innerHTML = L.KATEGORI.map(function (k) {
    return '<option value="' + k + '">' + k + "</option>";
  }).join("");
  $("filter-kategori").innerHTML = '<option value="">Semua</option>' + L.KATEGORI.map(function (k) {
    return '<option value="' + k + '">' + k + "</option>";
  }).join("");

  render();
})();
