/**
 * BACKEND - GOOGLE APPS SCRIPT
 * Aplikasi: Keuangan Pasar UMKM - DKM Al Ikhlas Top Putra
 * Author: Dzulfikri A, S.Pd
 *
 * SPREADSHEET ID: 1WyWCq7o0pWFTzUPCHYva1ts_OumzdhJr4eDcL6zxP0c
 * SUPPORTED SHEET NAMES:
 * 1. Petugas / Master_Petugas
 * 2. StandDagang / Master_Lapak      (Relasi aktif via ID_Pedagang)
 * 3. Retribusi / Trans_Retribusi     (Mencatat ID_Pedagang pada transaksi baru)
 * 4. TransMasuk / Trans_Umum
 * 5. TransKeluar / Trans_Operasional
 * 6. RekapHarian / Rekap_Harian      (6 Kolom tanpa Kas Masjid/Blok)
 * 7. HariAktif
 * 8. MasterKategori
 * 9. MasterPedagang                  (Sumber kebenaran identitas, Daftar Tunggu & Arsip Non-Aktif)
 * 10. Audit_Log                      (Riwayat pengecekan & perbaikan struktur database)
 */

var SS_ID = "1WyWCq7o0pWFTzUPCHYva1ts_OumzdhJr4eDcL6zxP0c";

/**
 * FUNGSI RUN MANUAL (Editor Google Apps Script)
 * Pilih 'sinkronkanStrukturDatabase' di dropdown toolbar GAS lalu klik Run
 * untuk mengecek seluruh 9 sheet panduan, menambahkan sheet/kolom/isi awal
 * yang belum ada tanpa menggeser data lama, dan mencatat hasil ke Audit_Log.
 */
function sinkronkanStrukturDatabase() {
  var ss = SpreadsheetApp.openById(SS_ID);
  var report = auditAndRepairDatabaseSchema(ss, { force: true, trigger: "MANUAL_RUN" });
  Logger.log(JSON.stringify(report, null, 2));
  return report;
}

function getSheet(ss, primaryName, fallbackName) {
  if (!ss) return null;
  var sheet = ss.getSheetByName(primaryName);
  if (!sheet && fallbackName) {
    sheet = ss.getSheetByName(fallbackName);
  }
  return sheet;
}

// --- HTTP API ROUTER ---

function doGet(e) {
  if (!e || !e.parameter || !e.parameter.action) {
    try {
      var template = HtmlService.createTemplateFromFile('index');
      return template.evaluate()
          .setTitle('Aplikasi Pasar UMKM')
          .setSandboxMode(HtmlService.SandboxMode.IFRAME)
          .addMetaTag('viewport', 'width=device-width, initial-scale=1');
    } catch (err) {
      return responseJSON({ status: "SUCCESS", message: "API Backend Keuangan Pasar UMKM Ready" });
    }
  }

  var action = e.parameter.action;
  var result = {};

  try {
    switch (action) {
      case 'ping':
        result = { status: "SUCCESS", message: "Pong" };
        break;

      case 'login':
        result = processLogin(e.parameter.username || e.parameter.loginInput, e.parameter.password);
        break;

      case 'cekStatusPasar':
        result = cekStatusPasar(e.parameter.username);
        break;

      case 'getInitialData':
        result = getInitialData(e.parameter.username);
        break;

      case 'getAllMasterData':
        result = getAllMasterData();
        break;

      case 'getMerchantLists':
        result = getMerchantLists();
        break;

      case 'getDashboardData':
        result = getDashboardData();
        break;

      case 'getRekapData':
        result = getRekapData(e.parameter.date);
        break;

      case 'getDaftarIDLapak':
        result = getDaftarIDLapak();
        break;

      case 'getDaftarPetugas':
        result = getDaftarPetugas();
        break;

      case 'getKategoriList':
        result = getKategoriList();
        break;

      case 'getAttendanceReport':
        result = getAttendanceReport();
        break;

      case 'getAdminTransactionHistory':
        result = getAdminTransactionHistory(e.parameter.date || '');
        break;

      case 'getPedagangContact':
        result = getPedagangContact(e.parameter.idLapak || '');
        break;

      case 'syncDatabaseSchema':
        result = auditAndRepairDatabaseSchema(SpreadsheetApp.openById(SS_ID), { force: true, trigger: "API_SYNC" });
        break;

      default:
        result = { status: "ERROR", message: "Action GET tidak dikenal: " + action };
    }
  } catch (err) {
    result = { status: "ERROR", message: String(err) };
  }

  return responseJSON(result);
}

function doPost(e) {
  var data = {};
  if (e && e.postData && e.postData.contents) {
    try {
      data = JSON.parse(e.postData.contents);
    } catch (err) {
      data = e.parameter || {};
    }
  } else if (e && e.parameter) {
    data = e.parameter;
  }

  var action = data.action;
  var result = {};

  try {
    switch (action) {
      case 'login':
        result = processLogin(data.username || data.loginInput, data.password);
        break;

      case 'simpanRetribusi':
        result = simpanRetribusi(data.form || data);
        break;

      case 'simpanTransMasuk':
        result = simpanTransMasuk(data.form || data);
        break;

      case 'simpanTransKeluar':
        result = simpanTransKeluar(data.form || data);
        break;

      case 'prosesTutupBuku':
        result = prosesTutupBuku(data.dataRekap, data.petugas, data.username);
        break;

      case 'getRekapData':
        result = getRekapData(data.date);
        break;

      case 'updateTransactionData':
        result = updateTransactionData(data.form || data);
        break;

      case 'deleteTransactionData':
        result = deleteTransactionData(data.form || data);
        break;

      case 'updateTenantName':
        result = updateTenantName(data.idLapak, data.newName);
        break;

      case 'updateMerchantData':
        result = updateMerchantData(data.form || data);
        break;

      case 'replaceMerchantOnStall':
        result = replaceMerchantOnStall(data.form || data);
        break;

      case 'manageStallBinding':
        result = manageStallBinding(data.form || data);
        break;

      case 'addWaitingListMerchant':
        result = addWaitingListMerchant(data.form || data);
        break;

      case 'getPedagangContact':
        result = getPedagangContact(data.idLapak);
        break;

      case 'syncDatabaseSchema':
        result = auditAndRepairDatabaseSchema(SpreadsheetApp.openById(SS_ID), { force: true, trigger: "API_SYNC" });
        break;

      default:
        result = { status: "ERROR", message: "Action POST tidak dikenal: " + action };
    }
  } catch (err) {
    result = { status: "ERROR", message: String(err) };
  }

  return responseJSON(result);
}

function responseJSON(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// --- HELPER TANGGAL & FORMAT ---

function normalizeDateStr(val) {
  if (!val && val !== 0) return "";
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), "dd/MM/yyyy");
  }
  var str = String(val).trim();
  if (!str) return "";

  var datePart = str.split(" ")[0];
  if (datePart.indexOf("/") !== -1) {
    var parts = datePart.split("/");
    if (parts.length === 3) {
      var d = ("0" + parseInt(parts[0], 10)).slice(-2);
      var m = ("0" + parseInt(parts[1], 10)).slice(-2);
      var y = parts[2].length === 2 ? "20" + parts[2] : parts[2];
      return d + "/" + m + "/" + y;
    }
  }

  if (datePart.indexOf("-") !== -1) {
    var dashParts = datePart.split("-");
    if (dashParts.length === 3) {
      if (dashParts[0].length === 4) {
        var y1 = dashParts[0];
        var m1 = ("0" + parseInt(dashParts[1], 10)).slice(-2);
        var d1 = ("0" + parseInt(dashParts[2], 10)).slice(-2);
        return d1 + "/" + m1 + "/" + y1;
      } else {
        var d2 = ("0" + parseInt(dashParts[0], 10)).slice(-2);
        var m2 = ("0" + parseInt(dashParts[1], 10)).slice(-2);
        var y2 = dashParts[2].length === 2 ? "20" + dashParts[2] : dashParts[2];
        return d2 + "/" + m2 + "/" + y2;
      }
    }
  }

  var parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, Session.getScriptTimeZone(), "dd/MM/yyyy");
  }
  return str;
}

function parseDateSafe(val) {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val.getTime())) {
    return new Date(val.getFullYear(), val.getMonth(), val.getDate());
  }
  var norm = normalizeDateStr(val);
  var parts = norm.split("/");
  if (parts.length === 3) {
    var d = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10) - 1;
    var y = parseInt(parts[2], 10);
    if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
      return new Date(y, m, d);
    }
  }
  var fallback = new Date(val);
  if (!isNaN(fallback.getTime())) {
    return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
  }
  return null;
}

function formatIsoDate(val) {
  var d = parseDateSafe(val);
  if (!d) return null;
  return Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd");
}

function dateStrToScore(dStr) {
  if (!dStr) return 0;
  var parts = String(dStr).split("/");
  if (parts.length !== 3) return 0;
  var day = parseInt(parts[0], 10) || 0;
  var month = parseInt(parts[1], 10) || 0;
  var year = parseInt(parts[2], 10) || 0;
  return year * 10000 + month * 100 + day;
}

function getLatestDateFromSheet(sheet, skipTutupBuku) {
  if (!sheet || sheet.getLastRow() <= 1) return "";
  var data = sheet.getDataRange().getValues();
  var bestDateStr = "";
  var bestScore = 0;

  for (var i = data.length - 1; i >= 1; i--) {
    if (skipTutupBuku && String(data[i][2]) === "TUTUP_BUKU") {
      continue;
    }
    var dStr = normalizeDateStr(data[i][0]);
    var score = dateStrToScore(dStr);
    if (score > bestScore) {
      bestScore = score;
      bestDateStr = dStr;
    }
  }
  return bestDateStr;
}

function formatJoinDateLabel(joinDateObj, dateMeta) {
  if (!joinDateObj) return "-";
  var dStr = Utilities.formatDate(joinDateObj, Session.getScriptTimeZone(), "dd/MM/yyyy");
  var meta = dateMeta && dateMeta[dStr];
  if (meta) {
    var yearShort = Utilities.formatDate(joinDateObj, Session.getScriptTimeZone(), "yy");
    var monthShort = String(meta.bulan).substring(0, 3);
    return "M" + meta.minggu + "-" + monthShort + yearShort;
  }
  return Utilities.formatDate(joinDateObj, Session.getScriptTimeZone(), "dd MMM yy");
}

// --- BLUEPRINT 9 SHEET + AUDIT_LOG, AUDITOR KOLOM & MIGRASI (PDG-YYMMNNN) ---

function isChronoPedagangCode(idStr) {
  return /^PDG-\d{4}\d{3,}$/i.test(String(idStr || "").trim());
}

function normalizeNameKey(name) {
  return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizeHeaderKey(name) {
  return String(name || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function findHeaderColIndex(headers, candidates, defaultZeroIdx) {
  if (headers && headers.length > 0) {
    var candNorms = [];
    for (var c = 0; c < candidates.length; c++) {
      candNorms.push(normalizeHeaderKey(candidates[c]));
    }
    for (var i = 0; i < headers.length; i++) {
      var hNorm = normalizeHeaderKey(headers[i]);
      if (!hNorm) continue;
      if (candNorms.indexOf(hNorm) !== -1) return i;
    }
  }
  return defaultZeroIdx;
}

function getSheetColIdx(sheet, candidates, defaultZeroIdx) {
  if (!sheet || sheet.getLastColumn() < 1) return defaultZeroIdx;
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  return findHeaderColIndex(headers, candidates, defaultZeroIdx);
}

function getMasterPedagangColMap(sheetMaster) {
  var headers = (sheetMaster && sheetMaster.getLastColumn() >= 1)
    ? sheetMaster.getRange(1, 1, 1, sheetMaster.getLastColumn()).getValues()[0]
    : [];
  return {
    idPedagang: findHeaderColIndex(headers, ["ID_Pedagang", "No"], 0),
    status: findHeaderColIndex(headers, ["Status"], 1),
    nama: findHeaderColIndex(headers, ["Nama_Pedagang", "Nama"], 2),
    warga: findHeaderColIndex(headers, ["Status_Warga", "Kategori_Warga"], 3),
    wa: findHeaderColIndex(headers, ["No_WA", "WA"], 4),
    kategori: findHeaderColIndex(headers, ["Kategori_Dagangan", "Kategori"], 5),
    catatan: findHeaderColIndex(headers, ["Catatan"], 6),
    daftarLapak: findHeaderColIndex(headers, ["Daftar_ID_Lapak", "ID_Lapak"], 7),
    detailJenis: findHeaderColIndex(headers, ["Detail_Jenis", "Jenis"], 8),
    surat: findHeaderColIndex(headers, ["Surat"], 9),
    tanggalGabung: findHeaderColIndex(headers, ["Tanggal_Gabung", "Join_Date"], 10),
    tanggalKeluar: findHeaderColIndex(headers, ["Tanggal_Keluar", "Exit_Date"], 11)
  };
}

function formatPedagangCode(seqNum, dateVal) {
  var d = parseDateSafe(dateVal) || new Date();
  var tz = Session.getScriptTimeZone();
  var yy = Utilities.formatDate(d, tz, "yy");
  var mm = Utilities.formatDate(d, tz, "MM");
  var seq = Math.max(1, parseInt(seqNum, 10) || 1);
  var seqStr = String(seq);
  while (seqStr.length < 3) seqStr = "0" + seqStr;
  return "PDG-" + yy + mm + seqStr;
}

function extractPedagangSeq(idStr) {
  var str = String(idStr || "").trim();
  var mChrono = str.match(/^PDG-\d{4}(\d{3,})$/i);
  if (mChrono) return parseInt(mChrono[1], 10);
  var mLegacy = str.match(/^PDG-(\d+)$/i);
  return mLegacy ? parseInt(mLegacy[1], 10) : 0;
}

function buildDefaultHariAktifRows() {
  var bulanIndo = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  var base = new Date();
  base = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  var dayOfWeek = base.getDay(); // 0 = Minggu
  var offsetToSunday = dayOfWeek === 0 ? 0 : (7 - dayOfWeek);
  var rows = [];
  for (var w = 0; w < 4; w++) {
    var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetToSunday + (w * 7));
    var mingguKe = Math.ceil(d.getDate() / 7);
    var namaBulan = bulanIndo[d.getMonth()] || "";
    rows.push([d, mingguKe, namaBulan]);
  }
  return rows;
}

function getDatabaseSchemaBlueprint() {
  return [
    {
      primaryName: "Petugas",
      fallbackName: "Master_Petugas",
      columns: [
        { header: "Username", aliases: ["User", "Username"] },
        { header: "Password", aliases: ["Pass", "Password"] },
        { header: "Nama_Lengkap", aliases: ["Nama", "Nama_Petugas", "Nama_Lengkap"] },
        { header: "Role", aliases: ["Hak_Akses", "Role"] }
      ],
      seedIfEmpty: function() {
        return [["admin", "123456", "Admin Pasar", "Admin"]];
      }
    },
    {
      primaryName: "StandDagang",
      fallbackName: "Master_Lapak",
      columns: [
        { header: "ID_Lapak", aliases: ["Lapak", "ID_Lapak"] },
        { header: "Nama_Penyewa", aliases: ["Nama", "Nama_Pedagang", "Nama_Penyewa"] },
        { header: "Jenis", aliases: ["Detail_Jenis", "Jenis"] },
        { header: "Status", aliases: ["Status"] },
        { header: "Group_ID", aliases: ["Group", "Group_ID"] },
        { header: "Retribusi", aliases: ["Tarif_Retribusi", "Retribusi"] },
        { header: "Listrik", aliases: ["Tarif_Listrik", "Listrik"] },
        { header: "Join_Date", aliases: ["Tanggal_Gabung", "Join_Date"] },
        { header: "Kategori_Warga", aliases: ["Status_Warga", "Warga", "Kategori_Warga"] },
        { header: "Surat", aliases: ["Surat"] },
        { header: "No_WA", aliases: ["WA", "No_HP", "No_WA"] },
        { header: "Kategori_Dagangan", aliases: ["Kategori", "Kategori_Dagangan"] },
        { header: "ID_Pedagang", aliases: ["ID_Pedagang"] }
      ]
    },
    {
      primaryName: "Retribusi",
      fallbackName: "Trans_Retribusi",
      columns: [
        { header: "Timestamp", aliases: ["Tanggal", "Timestamp"] },
        { header: "ID_Transaksi", aliases: ["ID_Transaksi"] },
        { header: "ID_Lapak", aliases: ["ID_Lapak"] },
        { header: "Nama_Penyewa", aliases: ["Nama_Pedagang", "Nama_Penyewa"] },
        { header: "Retribusi", aliases: ["Retribusi"] },
        { header: "Listrik", aliases: ["Listrik"] },
        { header: "Petugas", aliases: ["Petugas"] },
        { header: "ID_Pedagang", aliases: ["ID_Pedagang"] }
      ]
    },
    {
      primaryName: "TransMasuk",
      fallbackName: "Trans_Umum",
      columns: [
        { header: "Timestamp", aliases: ["Tanggal", "Timestamp"] },
        { header: "ID_Transaksi", aliases: ["ID_Transaksi"] },
        { header: "Kategori", aliases: ["Kategori"] },
        { header: "Keterangan", aliases: ["Keterangan"] },
        { header: "Nominal", aliases: ["Nominal"] },
        { header: "Petugas", aliases: ["Petugas"] }
      ]
    },
    {
      primaryName: "TransKeluar",
      fallbackName: "Trans_Operasional",
      columns: [
        { header: "Timestamp", aliases: ["Tanggal", "Timestamp"] },
        { header: "ID_Transaksi", aliases: ["ID_Transaksi"] },
        { header: "Kategori", aliases: ["Kategori"] },
        { header: "Item", aliases: ["Keterangan", "Item"] },
        { header: "Nominal", aliases: ["Nominal"] },
        { header: "Link_Foto", aliases: ["Link_Foto", "Foto"] },
        { header: "Petugas", aliases: ["Petugas"] }
      ]
    },
    {
      primaryName: "RekapHarian",
      fallbackName: "Rekap_Harian",
      columns: [
        { header: "Tanggal", aliases: ["Tanggal"] },
        { header: "Total_Pemasukan", aliases: ["Total_Pemasukan", "Masuk"] },
        { header: "Total_Pengeluaran", aliases: ["Total_Pengeluaran", "Keluar"] },
        { header: "Laba_Bersih", aliases: ["Laba_Bersih", "Saldo"] },
        { header: "Jam_Tutup", aliases: ["Jam_Tutup", "Waktu_Kunci"] },
        { header: "Petugas", aliases: ["Petugas", "Petugas_Kunci"] }
      ]
    },
    {
      primaryName: "HariAktif",
      fallbackName: "HariAktif",
      columns: [
        { header: "Tanggal", aliases: ["Tanggal"] },
        { header: "Minggu_Ke", aliases: ["Minggu_Ke", "Minggu"] },
        { header: "Bulan", aliases: ["Bulan"] }
      ],
      seedIfEmpty: buildDefaultHariAktifRows
    },
    {
      primaryName: "MasterKategori",
      fallbackName: "MasterKategori",
      columns: [
        { header: "Pemasukan", aliases: ["Pemasukan"] },
        { header: "Pengeluaran", aliases: ["Pengeluaran"] }
      ],
      seedIfEmpty: function() {
        return [
          ["Parkir", "Kebersihan"],
          ["Retribusi manual", "Konsumsi Panitia"],
          ["Sewa Lapak", "ATK"],
          ["Lainnya", "Keamanan"],
          ["", "Perawatan"],
          ["", "Lainnya"]
        ];
      }
    },
    {
      primaryName: "MasterPedagang",
      fallbackName: "MasterPedagang",
      columns: [
        { header: "ID_Pedagang", aliases: ["ID_Pedagang", "No"], upgradeCol0FromNo: true },
        { header: "Status", aliases: ["Status"] },
        { header: "Nama_Pedagang", aliases: ["Nama_Pedagang", "Nama"] },
        { header: "Status_Warga", aliases: ["Status_Warga", "Kategori_Warga"] },
        { header: "No_WA", aliases: ["No_WA", "WA"] },
        { header: "Kategori_Dagangan", aliases: ["Kategori_Dagangan", "Kategori"] },
        { header: "Catatan", aliases: ["Catatan"] },
        { header: "Daftar_ID_Lapak", aliases: ["Daftar_ID_Lapak", "ID_Lapak"] },
        { header: "Detail_Jenis", aliases: ["Detail_Jenis", "Jenis"] },
        { header: "Surat", aliases: ["Surat"] },
        { header: "Tanggal_Gabung", aliases: ["Tanggal_Gabung", "Join_Date"] },
        { header: "Tanggal_Keluar", aliases: ["Tanggal_Keluar", "Exit_Date"] }
      ]
    },
    {
      primaryName: "Audit_Log",
      fallbackName: "Audit_Log",
      columns: [
        { header: "Timestamp", aliases: ["Timestamp"] },
        { header: "Pemicu", aliases: ["Pemicu"] },
        { header: "Status", aliases: ["Status"] },
        { header: "Sheet_Ditambah", aliases: ["Sheet_Ditambah"] },
        { header: "Kolom_Ditambah", aliases: ["Kolom_Ditambah"] },
        { header: "Baris_Diisi", aliases: ["Baris_Diisi"] },
        { header: "Ringkasan", aliases: ["Ringkasan"] }
      ]
    }
  ];
}

function styleNewHeaderRow(sheet, colCount) {
  try {
    var range = sheet.getRange(1, 1, 1, colCount);
    range.setFontWeight("bold");
    range.setBackground("#EEF2FF");
    sheet.setFrozenRows(1);
  } catch (e) {}
}

/**
 * Mengaudit & melengkapi satu sheet secara non-destruktif:
 * - Membuat sheet jika belum ada
 * - Menambahkan kolom panduan yang belum ditemukan di kanan tanpa menggeser data lama
 * - Mengisi seedRows default bila sheet baru atau masih kosong (<= 1 baris)
 */
function ensureSheetMatchesSpec(ss, spec, report) {
  var sheet = getSheet(ss, spec.primaryName, spec.fallbackName);
  var expectedHeaders = [];
  for (var c = 0; c < spec.columns.length; c++) {
    expectedHeaders.push(spec.columns[c].header);
  }

  var isNewSheet = false;
  if (!sheet) {
    sheet = ss.insertSheet(spec.primaryName);
    sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
    styleNewHeaderRow(sheet, expectedHeaders.length);
    report.sheetsCreated.push(spec.primaryName);
    isNewSheet = true;
  } else {
    var lastRow = sheet.getLastRow();
    var lastCol = Math.max(sheet.getLastColumn(), 0);
    if (lastRow === 0 || lastCol === 0) {
      sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
      styleNewHeaderRow(sheet, expectedHeaders.length);
      for (var eh = 0; eh < expectedHeaders.length; eh++) {
        report.columnsAdded.push(spec.primaryName + "." + expectedHeaders[eh]);
      }
    } else {
      var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
      var existingNorm = {};
      var allHeadersBlank = true;
      for (var h = 0; h < headers.length; h++) {
        var hNorm = normalizeHeaderKey(headers[h]);
        if (hNorm) {
          allHeadersBlank = false;
          existingNorm[hNorm] = h;
        }
      }

      if (allHeadersBlank) {
        sheet.getRange(1, 1, 1, expectedHeaders.length).setValues([expectedHeaders]);
        styleNewHeaderRow(sheet, expectedHeaders.length);
        for (var bh = 0; bh < expectedHeaders.length; bh++) {
          report.columnsAdded.push(spec.primaryName + "." + expectedHeaders[bh]);
        }
      } else {
        var nextCol = lastCol + 1;
        for (var k = 0; k < spec.columns.length; k++) {
          var colSpec = spec.columns[k];
          if (colSpec.upgradeCol0FromNo && normalizeHeaderKey(headers[0]) === "no") {
            sheet.getRange(1, 1).setValue(colSpec.header);
            sheet.getRange(1, 1).setFontWeight("bold");
            existingNorm[normalizeHeaderKey(colSpec.header)] = 0;
            report.columnsAdded.push(spec.primaryName + ".No->" + colSpec.header);
            continue;
          }

          var found = false;
          if (existingNorm[normalizeHeaderKey(colSpec.header)] !== undefined) {
            found = true;
          } else if (colSpec.aliases) {
            for (var a = 0; a < colSpec.aliases.length; a++) {
              if (existingNorm[normalizeHeaderKey(colSpec.aliases[a])] !== undefined) {
                found = true;
                break;
              }
            }
          }

          if (!found) {
            sheet.getRange(1, nextCol).setValue(colSpec.header);
            sheet.getRange(1, nextCol).setFontWeight("bold");
            existingNorm[normalizeHeaderKey(colSpec.header)] = nextCol - 1;
            report.columnsAdded.push(spec.primaryName + "." + colSpec.header);
            nextCol++;
          }
        }
      }
    }
  }

  // Isi default rows jika sheet baru dibuat atau masih kosong (tidak ada baris data)
  if (typeof spec.seedIfEmpty === "function") {
    var curLastRow = sheet.getLastRow();
    var hasAnyData = false;
    if (curLastRow > 1) {
      var previewData = sheet.getRange(2, 1, curLastRow - 1, Math.min(sheet.getLastColumn(), 4)).getValues();
      for (var p = 0; p < previewData.length; p++) {
        if (String(previewData[p][0] || "").trim() !== "" || String(previewData[p][1] || "").trim() !== "") {
          hasAnyData = true;
          break;
        }
      }
    }
    if (!hasAnyData || isNewSheet) {
      var seedRows = spec.seedIfEmpty();
      if (seedRows && seedRows.length > 0) {
        var width = seedRows[0].length;
        sheet.getRange(2, 1, seedRows.length, width).setValues(seedRows);
        report.rowsPopulated += seedRows.length;
        report.notes.push("Seed " + spec.primaryName + " (" + seedRows.length + " baris)");
      }
    }
  }

  return sheet;
}

/**
 * Menulis nilai ke sel secara aman terhadap aturan Data Validation dropdown Google Sheets:
 * - Jika nilai kosong / "-" dan sel punya validasi -> clearContent() agar tidak melanggar dropdown
 * - Jika sel punya VALUE_IN_LIST / VALUE_IN_RANGE dan nilai tidak termasuk -> fallback ke opsi yang valid (prioritaskan preferredFallback / "Non Warga TPR") atau lewati tanpa crash
 */
function safeSetValidatedValue(range, value, preferredFallback) {
  var strVal = (value === null || value === undefined) ? "" : String(value).trim();
  if (!strVal || strVal === "-") {
    try {
      var emptyRule = range.getDataValidation();
      if (emptyRule) {
        range.clearContent();
        return false;
      }
    } catch (e) {}
    range.setValue(value);
    return false;
  }

  var rule = null;
  try { rule = range.getDataValidation(); } catch (e) {}
  if (!rule) {
    range.setValue(value);
    return true;
  }

  var allowed = [];
  try {
    var criteriaType = rule.getCriteriaType();
    var args = rule.getCriteriaValues() || [];
    if (criteriaType === SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST && Array.isArray(args[0])) {
      for (var i = 0; i < args[0].length; i++) {
        var opt = String(args[0][i] || "").trim();
        if (opt) allowed.push(opt);
      }
    } else if (criteriaType === SpreadsheetApp.DataValidationCriteria.VALUE_IN_RANGE && args[0]) {
      var vals = args[0].getValues();
      for (var r = 0; r < vals.length; r++) {
        for (var c = 0; c < vals[r].length; c++) {
          var rOpt = String(vals[r][c] || "").trim();
          if (rOpt) allowed.push(rOpt);
        }
      }
    }
  } catch (e) {}

  if (allowed.length > 0) {
    var valLow = strVal.toLowerCase();
    for (var a = 0; a < allowed.length; a++) {
      if (allowed[a].toLowerCase() === valLow) {
        range.setValue(allowed[a]);
        return true;
      }
    }
    var prefList = [preferredFallback, "Non Warga TPR"];
    for (var p = 0; p < prefList.length; p++) {
      var pref = String(prefList[p] || "").trim().toLowerCase();
      if (!pref) continue;
      for (var b = 0; b < allowed.length; b++) {
        if (allowed[b].toLowerCase() === pref) {
          range.setValue(allowed[b]);
          return true;
        }
      }
    }
    // Jika tetap tidak ada opsi yang cocok, lewati agar tidak memicu exception validasi data
    return false;
  }

  try {
    range.setValue(value);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Mengaudit seluruh 9 sheet panduan + Audit_Log, mengisi data awal sheet kosong,
 * mengonversi ID_Pedagang ke PDG-YYMMNNN berbasis histori Retribusi sejak awal,
 * menautkan StandDagang & Retribusi, serta mencatat laporan ke Audit_Log.
 */
function auditAndRepairDatabaseSchema(ss, options) {
  options = options || {};
  var trigger = options.trigger || "AUTO_API";
  var force = Boolean(options.force);

  var report = {
    status: "SUCCESS",
    trigger: trigger,
    auditStatus: "SEHAT",
    sheetsCreated: [],
    columnsAdded: [],
    rowsPopulated: 0,
    notes: [],
    message: ""
  };

  if (!ss) {
    report.status = "ERROR";
    report.message = "Spreadsheet tidak ditemukan.";
    return report;
  }

  // Jalur cepat permanen agar API lapangan tetap cepat & tidak memindai ulang Retribusi tiap 5 menit
  var props = null;
  var cache = null;
  try { props = PropertiesService.getScriptProperties(); } catch (e) {}
  try { cache = CacheService.getScriptCache(); } catch (e) {}
  if (!force) {
    if (cache && cache.get("SCHEMA_AUDIT_OK_V3") === "1") {
      return report;
    }
    if (props && props.getProperty("SCHEMA_AUDIT_DONE_V3") === "1") {
      if (cache) { try { cache.put("SCHEMA_AUDIT_OK_V3", "1", 21600); } catch (e) {} }
      return report;
    }
  }

  // 1. Audit seluruh 9 sheet inti + Audit_Log secara non-destruktif
  var blueprint = getDatabaseSchemaBlueprint();
  var sheetByPrimary = {};
  for (var b = 0; b < blueprint.length; b++) {
    sheetByPrimary[blueprint[b].primaryName] = ensureSheetMatchesSpec(ss, blueprint[b], report);
  }

  var sheetMaster = sheetByPrimary["MasterPedagang"] || getSheet(ss, "MasterPedagang", "MasterPedagang");
  var sheetStand = sheetByPrimary["StandDagang"] || getSheet(ss, "StandDagang", "Master_Lapak");
  var sheetRet = sheetByPrimary["Retribusi"] || getSheet(ss, "Retribusi", "Trans_Retribusi");
  var sheetAudit = sheetByPrimary["Audit_Log"] || getSheet(ss, "Audit_Log", "Audit_Log");

  // 2. Cek apakah relasi MasterPedagang / StandDagang / Retribusi perlu migrasi atau backfill profil
  var mCols = getMasterPedagangColMap(sheetMaster);
  var standIdPdgCol = getSheetColIdx(sheetStand, ["ID_Pedagang"], 12);
  var retIdPdgCol = getSheetColIdx(sheetRet, ["ID_Pedagang"], 7);

  var mData = sheetMaster ? sheetMaster.getDataRange().getValues() : [];
  var sData = sheetStand ? sheetStand.getDataRange().getValues() : [];
  var rData = sheetRet ? sheetRet.getDataRange().getValues() : [];

  var maxValidSeq = 0;
  var masterNeedsWork = false;
  for (var i = 1; i < mData.length; i++) {
    var rawId = String(mData[i][mCols.idPedagang] || "").trim();
    var mName = String(mData[i][mCols.nama] || "").trim();
    var mStat = String(mData[i][mCols.status] || "").trim();
    if (isChronoPedagangCode(rawId)) {
      var seq = extractPedagangSeq(rawId);
      if (seq > maxValidSeq) maxValidSeq = seq;
      if (mName && (!String(mData[i][mCols.warga] || "").trim() || !mData[i][mCols.tanggalGabung])) {
        masterNeedsWork = true;
      }
    } else if (mName || mStat) {
      masterNeedsWork = true;
    }
  }

  var standNeedsWork = false;
  for (var j = 1; j < sData.length; j++) {
    var lapakId = String(sData[j][0] || "").trim();
    var namaP = String(sData[j][1] || "").trim();
    var statusP = String(sData[j][3] || "").trim();
    var idP = String(sData[j][standIdPdgCol] || "").trim();
    if (lapakId && namaP && namaP.toLowerCase() !== "kosong" && statusP.toLowerCase() !== "kosong") {
      if (!isChronoPedagangCode(idP)) {
        standNeedsWork = true;
        break;
      }
    }
  }

  var retNeedsBackfill = false;
  for (var rrCheck = 1; rrCheck < rData.length; rrCheck++) {
    var rNameChk = String(rData[rrCheck][3] || "").trim();
    var rPdgChk = String(rData[rrCheck][retIdPdgCol] || "").trim();
    if (rNameChk && rNameChk.toLowerCase() !== "kosong" && !isChronoPedagangCode(rPdgChk)) {
      retNeedsBackfill = true;
      break;
    }
  }

  if (masterNeedsWork || standNeedsWork || retNeedsBackfill) {
    // 3A. Pindai Retribusi secara kronologis dari awal untuk menentukan tanggal pertama & urutan tampil
    var retEvents = [];
    for (var r = 1; r < rData.length; r++) {
      var rawRDate = rData[r][0];
      var rDateObj = parseDateSafe(rawRDate);
      var rLapak = String(rData[r][2] || "").trim();
      var rNama = String(rData[r][3] || "").trim();
      var rNamaKey = normalizeNameKey(rNama);
      if (!rDateObj || !rNamaKey || rNamaKey === "kosong" || rNamaKey === "-") continue;
      var exactTimeMs = (rawRDate instanceof Date && !isNaN(rawRDate.getTime())) ? rawRDate.getTime() : rDateObj.getTime();
      retEvents.push({
        rowIdx: r,
        dateObj: rDateObj,
        timeMs: rDateObj.getTime(),
        exactTimeMs: exactTimeMs,
        lapakId: rLapak,
        nameKey: rNamaKey
      });
    }
    retEvents.sort(function(a, b) {
      if (a.timeMs !== b.timeMs) return a.timeMs - b.timeMs;
      if (a.exactTimeMs !== b.exactTimeMs) return a.exactTimeMs - b.exactTimeMs;
      return a.rowIdx - b.rowIdx;
    });

    var firstRetByNameKey = {};
    var appearanceSeq = 0;
    for (var ev = 0; ev < retEvents.length; ev++) {
      var eItem = retEvents[ev];
      if (!firstRetByNameKey[eItem.nameKey]) {
        firstRetByNameKey[eItem.nameKey] = {
          dateObj: eItem.dateObj,
          orderIdx: appearanceSeq++
        };
      }
    }

    // 3B. Kumpulkan seluruh entitas pedagang dari MasterPedagang & StandDagang
    var migrationDate = new Date();
    var entities = [];
    var entityByOldId = {};
    var entityByNameKey = {};
    var entityByGroupKey = {};
    var sourceCounter = 0;

    for (var i = 1; i < mData.length; i++) {
      var rawColA = String(mData[i][mCols.idPedagang] || "").trim();
      var mStatus = String(mData[i][mCols.status] || "").trim();
      var mNama = String(mData[i][mCols.nama] || "").trim();
      if (!mNama && !mStatus) continue;

      var nameKey = normalizeNameKey(mNama);
      var alreadyValid = isChronoPedagangCode(rawColA);
      var entity = {
        masterRowIdx: i,
        oldId: rawColA,
        finalId: alreadyValid ? rawColA : "",
        status: mStatus || "Aktif",
        nama: mNama,
        nameKey: nameKey,
        warga: String(mData[i][mCols.warga] || "").trim(),
        wa: String(mData[i][mCols.wa] || "").trim(),
        kategori: String(mData[i][mCols.kategori] || "").trim(),
        catatan: String(mData[i][mCols.catatan] || "").trim(),
        lapaksRaw: String(mData[i][mCols.daftarLapak] || "").trim(),
        jenis: String(mData[i][mCols.detailJenis] || "").trim(),
        hasSurat: (mData[i][mCols.surat] === true || String(mData[i][mCols.surat]).toUpperCase() === "TRUE"),
        suratProvided: (mData[i][mCols.surat] !== "" && mData[i][mCols.surat] !== null && mData[i][mCols.surat] !== undefined),
        tanggalGabung: parseDateSafe(mData[i][mCols.tanggalGabung]),
        tanggalKeluar: mData[i][mCols.tanggalKeluar] || "",
        standJoinDate: null,
        lapakIds: [],
        standRowIndices: [],
        sourceOrder: sourceCounter++
      };

      entities.push(entity);
      if (rawColA) entityByOldId[rawColA] = entity;
      if (nameKey) {
        if (!entityByNameKey[nameKey] || mStatus.toLowerCase() === "aktif") {
          entityByNameKey[nameKey] = entity;
        }
      }
    }

    for (var j = 1; j < sData.length; j++) {
      var sID = String(sData[j][0] || "").trim();
      var sNama = String(sData[j][1] || "").trim();
      var sJenis = String(sData[j][2] || "").trim();
      var sStatus = String(sData[j][3] || "").trim();
      var sGroup = String(sData[j][4] || "").trim();
      var sJoin = parseDateSafe(sData[j][7]);
      var sWarga = String(sData[j][8] || "").trim();
      var sSurat = (sData[j][9] === true || String(sData[j][9]).toUpperCase() === "TRUE");
      var sWA = String(sData[j][10] || "").trim();
      var sKategori = String(sData[j][11] || "").trim();
      var curPdgId = String(sData[j][standIdPdgCol] || "").trim();

      if (!sID) continue;
      if (!sNama || sNama.toLowerCase() === "kosong" || sStatus.toLowerCase() === "kosong") {
        continue;
      }

      var sNameKey = normalizeNameKey(sNama);
      var groupKey = sGroup ? (sGroup.toLowerCase() + "::" + sNameKey) : "";
      var targetEnt = null;

      if (curPdgId && entityByOldId[curPdgId]) {
        targetEnt = entityByOldId[curPdgId];
      } else if (groupKey && entityByGroupKey[groupKey]) {
        targetEnt = entityByGroupKey[groupKey];
      } else if (sNameKey && entityByNameKey[sNameKey]) {
        targetEnt = entityByNameKey[sNameKey];
      } else {
        targetEnt = {
          masterRowIdx: -1,
          oldId: curPdgId,
          finalId: isChronoPedagangCode(curPdgId) ? curPdgId : "",
          status: "Aktif",
          nama: sNama,
          nameKey: sNameKey,
          warga: sWarga || "Non Warga TPR",
          wa: sWA || "-",
          kategori: sKategori || "Kuliner",
          catatan: "",
          lapaksRaw: sID,
          jenis: sJenis || "Stand Dagang",
          hasSurat: sSurat,
          suratProvided: true,
          tanggalGabung: sJoin,
          tanggalKeluar: "",
          standJoinDate: sJoin,
          lapakIds: [],
          standRowIndices: [],
          sourceOrder: sourceCounter++
        };
        entities.push(targetEnt);
        if (sNameKey) entityByNameKey[sNameKey] = targetEnt;
      }

      if (groupKey) entityByGroupKey[groupKey] = targetEnt;
      targetEnt.lapakIds.push(sID);
      targetEnt.standRowIndices.push(j);

      if (sJoin && (!targetEnt.standJoinDate || sJoin.getTime() < targetEnt.standJoinDate.getTime())) {
        targetEnt.standJoinDate = sJoin;
      }
      if (!targetEnt.warga && sWarga) targetEnt.warga = sWarga;
      if (!targetEnt.wa && sWA) targetEnt.wa = sWA;
      if (!targetEnt.kategori && sKategori) targetEnt.kategori = sKategori;
      if (!targetEnt.jenis && sJenis) targetEnt.jenis = sJenis;
      if (!targetEnt.suratProvided) {
        targetEnt.hasSurat = sSurat;
        targetEnt.suratProvided = true;
      }
    }

    // 3C. Hitung tanggal efektif & urutkan berdasarkan Retribusi sejak awal -> Join_Date -> Tanggal Migrasi
    var needsIdEntities = [];
    for (var eIdx = 0; eIdx < entities.length; eIdx++) {
      var ent = entities[eIdx];
      var retMeta = ent.nameKey ? firstRetByNameKey[ent.nameKey] : null;
      ent.hasRetribusi = Boolean(retMeta);
      ent.retOrder = retMeta ? retMeta.orderIdx : 999999999;
      ent.effectiveDate = (retMeta && retMeta.dateObj)
        || ent.tanggalGabung
        || ent.standJoinDate
        || migrationDate;

      if (!ent.tanggalGabung) {
        ent.tanggalGabung = ent.effectiveDate;
      }
      if (!ent.finalId) {
        needsIdEntities.push(ent);
      }
    }

    needsIdEntities.sort(function(a, b) {
      if (a.hasRetribusi && b.hasRetribusi) {
        return a.retOrder - b.retOrder;
      }
      if (a.hasRetribusi !== b.hasRetribusi) {
        return a.hasRetribusi ? -1 : 1;
      }
      var tA = a.effectiveDate ? a.effectiveDate.getTime() : 0;
      var tB = b.effectiveDate ? b.effectiveDate.getTime() : 0;
      if (tA !== tB) return tA - tB;
      return a.sourceOrder - b.sourceOrder;
    });

    var nextSeq = maxValidSeq;
    for (var nIdx = 0; nIdx < needsIdEntities.length; nIdx++) {
      nextSeq++;
      needsIdEntities[nIdx].finalId = formatPedagangCode(nextSeq, needsIdEntities[nIdx].effectiveDate);
    }

    // 3D. Tulis ulang kolom terstruktur MasterPedagang secara aman (tanpa menggeser kolom kustom)
    var mWidth = Math.max(sheetMaster.getLastColumn(), 12);
    var masterGrid = [];
    for (var mRow = 1; mRow < mData.length; mRow++) {
      var rowCopy = [];
      for (var col = 0; col < mWidth; col++) {
        rowCopy.push(mData[mRow][col] !== undefined ? mData[mRow][col] : "");
      }
      masterGrid.push(rowCopy);
    }

    var nameKeyToFinalId = {};
    var lapakNameToFinalId = {};
    var masterUpdatedCount = 0;

    for (var eOut = 0; eOut < entities.length; eOut++) {
      var item = entities[eOut];
      var finalLapaksStr = item.lapakIds.length > 0 ? item.lapakIds.join(", ") : item.lapaksRaw;
      var finalStatus = item.lapakIds.length > 0 ? "Aktif" : item.status;

      var targetRowArr;
      if (item.masterRowIdx >= 1 && (item.masterRowIdx - 1) < masterGrid.length) {
        targetRowArr = masterGrid[item.masterRowIdx - 1];
      } else {
        targetRowArr = [];
        for (var cEmpty = 0; cEmpty < mWidth; cEmpty++) targetRowArr.push("");
        masterGrid.push(targetRowArr);
        masterUpdatedCount++;
      }

      if (String(targetRowArr[mCols.idPedagang] || "").trim() !== item.finalId) masterUpdatedCount++;

      targetRowArr[mCols.idPedagang] = item.finalId;
      targetRowArr[mCols.status] = finalStatus;
      targetRowArr[mCols.nama] = item.nama;
      targetRowArr[mCols.warga] = item.warga || "Non Warga TPR";
      targetRowArr[mCols.wa] = item.wa || "-";
      targetRowArr[mCols.kategori] = item.kategori || "Kuliner";
      targetRowArr[mCols.catatan] = item.catatan || "";
      targetRowArr[mCols.daftarLapak] = finalLapaksStr;
      targetRowArr[mCols.detailJenis] = item.jenis || "Stand Dagang";
      targetRowArr[mCols.surat] = Boolean(item.hasSurat);
      targetRowArr[mCols.tanggalGabung] = item.tanggalGabung || item.effectiveDate;
      targetRowArr[mCols.tanggalKeluar] = item.tanggalKeluar || "";

      if (item.nameKey) {
        if (!nameKeyToFinalId[item.nameKey] || String(finalStatus).toLowerCase() === "aktif") {
          nameKeyToFinalId[item.nameKey] = item.finalId;
        }
        for (var lp = 0; lp < item.lapakIds.length; lp++) {
          lapakNameToFinalId[item.lapakIds[lp] + "::" + item.nameKey] = item.finalId;
        }
      }
    }

    if (masterGrid.length > 0) {
      sheetMaster.getRange(2, 1, masterGrid.length, mWidth).setValues(masterGrid);
      if (masterUpdatedCount > 0) {
        report.rowsPopulated += masterUpdatedCount;
        report.notes.push("MasterPedagang diperbarui (" + masterUpdatedCount + ")");
      }
    }

    // 3E. Tulis kolom ID_Pedagang ke StandDagang + lengkapi kolom Join_Date/Warga/WA/Kategori yang kosong
    if (sheetStand && sData.length > 1) {
      var standColIdPdg = [];
      var standChanged = 0;
      var standProfileFilled = 0;

      for (var sr = 1; sr < sData.length; sr++) {
        standColIdPdg.push([String(sData[sr][standIdPdgCol] || "").trim()]);
      }
      for (var eSt = 0; eSt < entities.length; eSt++) {
        var stEnt = entities[eSt];
        for (var idx = 0; idx < stEnt.standRowIndices.length; idx++) {
          var rIdx = stEnt.standRowIndices[idx];
          if (rIdx >= 1 && (rIdx - 1) < standColIdPdg.length) {
            if (standColIdPdg[rIdx - 1][0] !== stEnt.finalId) {
              standColIdPdg[rIdx - 1][0] = stEnt.finalId;
              standChanged++;
            }
            var sheetRowNum = rIdx + 1;
            if (!sData[rIdx][7] && (stEnt.tanggalGabung || stEnt.effectiveDate)) {
              sheetStand.getRange(sheetRowNum, 8).setValue(stEnt.tanggalGabung || stEnt.effectiveDate);
              standProfileFilled++;
            }
            if (!String(sData[rIdx][8] || "").trim() && stEnt.warga) {
              if (safeSetValidatedValue(sheetStand.getRange(sheetRowNum, 9), stEnt.warga, "Non Warga TPR")) {
                standProfileFilled++;
              }
            }
            if (!String(sData[rIdx][10] || "").trim() && stEnt.wa) {
              sheetStand.getRange(sheetRowNum, 11).setValue(stEnt.wa);
              standProfileFilled++;
            }
            if (!String(sData[rIdx][11] || "").trim() && stEnt.kategori) {
              if (safeSetValidatedValue(sheetStand.getRange(sheetRowNum, 12), stEnt.kategori, "Kuliner")) {
                standProfileFilled++;
              }
            }
          }
        }
      }
      if (standChanged > 0) {
        sheetStand.getRange(2, standIdPdgCol + 1, standColIdPdg.length, 1).setValues(standColIdPdg);
        report.rowsPopulated += standChanged;
        report.notes.push("StandDagang ditautkan (" + standChanged + " lapak)");
      }
      if (standProfileFilled > 0) {
        report.rowsPopulated += standProfileFilled;
      }
    }

    // 3F. Backfill kolom ID_Pedagang pada histori Retribusi yang cocok namanya
    if (sheetRet && rData.length > 1) {
      var retColVals = [];
      var retBackfilled = 0;
      for (var rr = 1; rr < rData.length; rr++) {
        var curRetPdg = String(rData[rr][retIdPdgCol] || "").trim();
        if (!isChronoPedagangCode(curRetPdg)) {
          var rrLapak = String(rData[rr][2] || "").trim();
          var rrNameKey = normalizeNameKey(rData[rr][3]);
          var matchedId = lapakNameToFinalId[rrLapak + "::" + rrNameKey] || nameKeyToFinalId[rrNameKey] || "";
          if (matchedId) {
            curRetPdg = matchedId;
            retBackfilled++;
          }
        }
        retColVals.push([curRetPdg]);
      }
      if (retBackfilled > 0) {
        sheetRet.getRange(2, retIdPdgCol + 1, retColVals.length, 1).setValues(retColVals);
        report.rowsPopulated += retBackfilled;
        report.notes.push("Retribusi ditautkan (" + retBackfilled + " baris)");
      }
    }
  }

  var hasRepairs = (report.sheetsCreated.length > 0 || report.columnsAdded.length > 0 || report.rowsPopulated > 0);
  report.auditStatus = hasRepairs ? "DIPERBAIKI" : "SEHAT";
  report.message = hasRepairs
    ? ("Struktur diperbarui: " + report.sheetsCreated.length + " sheet ditambah, " + report.columnsAdded.length + " kolom ditambah, " + report.rowsPopulated + " data diisi.")
    : "Seluruh 9 sheet dan kolom sudah sesuai panduan.";

  // 4. Catat hasil audit ke sheet Audit_Log
  if (sheetAudit && (hasRepairs || trigger === "MANUAL_RUN" || trigger === "API_SYNC")) {
    sheetAudit.appendRow([
      new Date(),
      trigger,
      report.auditStatus,
      report.sheetsCreated.length > 0 ? report.sheetsCreated.join(", ") : "-",
      report.columnsAdded.length > 0 ? report.columnsAdded.join(", ") : "-",
      report.rowsPopulated,
      report.message + (report.notes.length > 0 ? (" [" + report.notes.join("; ") + "]") : "")
    ]);
  }

  if (props) {
    try { props.setProperty("SCHEMA_AUDIT_DONE_V3", "1"); } catch (e) {}
  }
  if (cache) {
    try { cache.put("SCHEMA_AUDIT_OK_V3", "1", 21600); } catch (e) {}
  }
  return report;
}

function ensureRelationalSchema(ss) {
  return auditAndRepairDatabaseSchema(ss, { force: false, trigger: "AUTO_API" });
}

function nextPedagangId(sheetMaster, refDate) {
  var mCols = getMasterPedagangColMap(sheetMaster);
  var data = sheetMaster.getDataRange().getValues();
  var maxSeq = 0;
  for (var i = 1; i < data.length; i++) {
    var seq = extractPedagangSeq(data[i][mCols.idPedagang]);
    if (seq > maxSeq) maxSeq = seq;
  }
  return formatPedagangCode(maxSeq + 1, refDate || new Date());
}

/**
 * Menyinkronkan Daftar_ID_Lapak dan Status (Aktif <-> Non-Aktif) di MasterPedagang
 * berdasarkan kondisi nyata di StandDagang untuk ID_Pedagang tertentu.
 */
function reconcilePedagangStatus(ss, idPedagang, reasonIfEmpty) {
  if (!idPedagang) return;
  var sheetStand = getSheet(ss, "StandDagang", "Master_Lapak");
  var sheetMaster = getSheet(ss, "MasterPedagang", "MasterPedagang");
  if (!sheetStand || !sheetMaster) return;

  var standIdPdgCol = getSheetColIdx(sheetStand, ["ID_Pedagang"], 12);
  var mCols = getMasterPedagangColMap(sheetMaster);

  var standData = sheetStand.getDataRange().getValues();
  var activeLapaks = [];
  for (var i = 1; i < standData.length; i++) {
    if (String(standData[i][standIdPdgCol] || "").trim() === String(idPedagang).trim()) {
      var sId = String(standData[i][0] || "").trim();
      if (sId) activeLapaks.push(sId);
    }
  }

  var mData = sheetMaster.getDataRange().getValues();
  for (var r = 1; r < mData.length; r++) {
    if (String(mData[r][mCols.idPedagang] || "").trim() === String(idPedagang).trim()) {
      var rowNum = r + 1;
      if (activeLapaks.length > 0) {
        sheetMaster.getRange(rowNum, mCols.status + 1).setValue("Aktif");
        sheetMaster.getRange(rowNum, mCols.daftarLapak + 1).setValue(activeLapaks.join(", "));
        sheetMaster.getRange(rowNum, mCols.tanggalKeluar + 1).setValue("");
      } else {
        var curStatus = String(mData[r][mCols.status] || "").trim();
        if (curStatus.toLowerCase() !== "daftar tunggu") {
          sheetMaster.getRange(rowNum, mCols.status + 1).setValue("Non-Aktif");
          sheetMaster.getRange(rowNum, mCols.daftarLapak + 1).setValue("");
          sheetMaster.getRange(rowNum, mCols.tanggalKeluar + 1).setValue(new Date());
          if (reasonIfEmpty) {
            var oldNote = String(mData[r][mCols.catatan] || "").trim();
            var newNote = oldNote ? (oldNote + " | " + reasonIfEmpty) : reasonIfEmpty;
            sheetMaster.getRange(rowNum, mCols.catatan + 1).setValue(newNote);
          }
        }
      }
      break;
    }
  }
}

/**
 * Menulis profil lengkap pedagang ke baris StandDagang agar kolom tampilan lama tetap sinkron
 */
function writeStandMerchantFields(sheetStand, rowNum, idPedagang, profile) {
  var standIdPdgCol = getSheetColIdx(sheetStand, ["ID_Pedagang"], 12);
  if (!idPedagang || !profile) {
    sheetStand.getRange(rowNum, 2).setValue("Kosong");
    sheetStand.getRange(rowNum, 3).setValue("-");
    sheetStand.getRange(rowNum, 4).setValue("Kosong");
    sheetStand.getRange(rowNum, 5).clearContent();
    sheetStand.getRange(rowNum, 8).clearContent();
    safeSetValidatedValue(sheetStand.getRange(rowNum, 9), "", "");
    sheetStand.getRange(rowNum, 10).setValue(false);
    sheetStand.getRange(rowNum, 11).setValue("-");
    safeSetValidatedValue(sheetStand.getRange(rowNum, 12), "", "");
    sheetStand.getRange(rowNum, standIdPdgCol + 1).clearContent();
    return;
  }

  sheetStand.getRange(rowNum, 2).setValue(profile.nama || "Kosong");
  if (profile.jenis !== undefined) sheetStand.getRange(rowNum, 3).setValue(profile.jenis || "Stand Dagang");
  sheetStand.getRange(rowNum, 4).setValue("Aktif");
  sheetStand.getRange(rowNum, 5).clearContent(); // Putuskan Group_ID lama; relasi kini lewat ID_Pedagang
  if (profile.retribusi !== undefined && profile.retribusi !== null && profile.retribusi !== "") {
    sheetStand.getRange(rowNum, 6).setValue(Number(profile.retribusi) || 0);
  }
  if (profile.listrik !== undefined && profile.listrik !== null && profile.listrik !== "") {
    sheetStand.getRange(rowNum, 7).setValue(Number(profile.listrik) || 0);
  }
  if (profile.joinDate !== undefined) {
    sheetStand.getRange(rowNum, 8).setValue(parseDateSafe(profile.joinDate) || new Date());
  }
  if (profile.warga !== undefined) {
    safeSetValidatedValue(sheetStand.getRange(rowNum, 9), profile.warga || "Non Warga TPR", "Non Warga TPR");
  }
  if (profile.surat !== undefined) sheetStand.getRange(rowNum, 10).setValue(Boolean(profile.surat));
  if (profile.wa !== undefined) sheetStand.getRange(rowNum, 11).setValue(profile.wa || "-");
  if (profile.kategori !== undefined) {
    safeSetValidatedValue(sheetStand.getRange(rowNum, 12), profile.kategori || "Kuliner", "Kuliner");
  }
  sheetStand.getRange(rowNum, standIdPdgCol + 1).setValue(idPedagang);
}

// --- LOGIKA UTAMA BACKEND ---

function getInitialData(username) {
  var ss = SpreadsheetApp.openById(SS_ID);
  ensureRelationalSchema(ss);
  return {
    statusPasar: cekStatusPasar(username),
    dashboard: getDashboardData(),
    masterData: getAllMasterData(),
    kategori: getKategoriList()
  };
}

function processLogin(loginInput, password) {
  var ss = SpreadsheetApp.openById(SS_ID);
  var sheet = getSheet(ss, "Petugas", "Master_Petugas");
  if (!sheet) return { status: "ERROR", message: "Sheet 'Petugas' atau 'Master_Petugas' tidak ditemukan" };

  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    var dbUser = data[i][0];
    var dbPass = data[i][1];
    var dbName = data[i][2];
    var dbRole = data[i][3];

    if ((String(dbName).trim().toLowerCase() == String(loginInput).trim().toLowerCase() || String(dbUser).trim().toLowerCase() == String(loginInput).trim().toLowerCase()) && String(dbPass) == String(password)) {
      return {
        status: "SUCCESS",
        nama: dbName,
        username: dbUser,
        role: dbRole,
        isAdmin: (String(dbRole).toLowerCase() === "admin")
      };
    }
  }
  return { status: "FAILED", message: "Nama Petugas atau Password salah" };
}

function cekStatusPasar(username) {
  var ss = SpreadsheetApp.openById(SS_ID);

  if (username) {
    var sheetPetugas = getSheet(ss, "Petugas", "Master_Petugas");
    if (sheetPetugas) {
      var dataPetugas = sheetPetugas.getDataRange().getValues();
      for (var i = 1; i < dataPetugas.length; i++) {
        var dbUser = dataPetugas[i][0];
        var dbRole = dataPetugas[i][3];
        if (String(dbUser) == String(username) && String(dbRole).toLowerCase() == "admin") {
          return { isOpen: true, message: "Mode Admin (Bypass Jadwal)" };
        }
      }
    }
  }

  var sheet = getSheet(ss, "HariAktif", "HariAktif");
  if (!sheet) return { isOpen: true, message: "Pasar Buka (HariAktif Default)" };

  var data = sheet.getDataRange().getValues();
  var todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy");
  var isOpen = false;

  for (var i = 1; i < data.length; i++) {
    var rowDate = data[i][0];
    if (rowDate instanceof Date) {
      var dStr = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "dd/MM/yyyy");
      if (dStr == todayStr) {
        isOpen = true;
        break;
      }
    }
  }

  return {
    isOpen: isOpen,
    message: isOpen ? "Pasar Buka" : "Pasar Tutup. Tanggal " + todayStr + " tidak terdaftar di HariAktif."
  };
}

function getDateMetadata() {
  var ss = SpreadsheetApp.openById(SS_ID);
  var sheet = getSheet(ss, "HariAktif", "HariAktif");
  var map = {};
  if (!sheet) return map;

  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    var d = data[i][0];
    if (d instanceof Date) {
      var key = Utilities.formatDate(d, Session.getScriptTimeZone(), "dd/MM/yyyy");
      map[key] = {
        minggu: data[i][1],
        bulan: data[i][2]
      };
    }
  }
  return map;
}

function buildMasterPedagangLookup(ss) {
  var sheetMaster = getSheet(ss, "MasterPedagang", "MasterPedagang");
  var map = {};
  if (!sheetMaster) return map;
  var mCols = getMasterPedagangColMap(sheetMaster);
  var data = sheetMaster.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    var idP = String(data[i][mCols.idPedagang] || "").trim();
    if (!idP) continue;
    map[idP] = {
      idPedagang: idP,
      status: String(data[i][mCols.status] || "Aktif").trim(),
      nama: String(data[i][mCols.nama] || "").trim(),
      warga: String(data[i][mCols.warga] || "").trim(),
      wa: String(data[i][mCols.wa] || "-").trim(),
      kategori: String(data[i][mCols.kategori] || "").trim(),
      catatan: String(data[i][mCols.catatan] || "").trim(),
      lapaksRaw: String(data[i][mCols.daftarLapak] || "").trim(),
      jenis: String(data[i][mCols.detailJenis] || "").trim(),
      hasSurat: (data[i][mCols.surat] === true || String(data[i][mCols.surat]).toUpperCase() === "TRUE"),
      joinDateObj: parseDateSafe(data[i][mCols.tanggalGabung]),
      exitDateObj: parseDateSafe(data[i][mCols.tanggalKeluar])
    };
  }
  return map;
}

function getRecentActiveMarketDates(ss, limit) {
  var sheetHari = getSheet(ss, "HariAktif", "HariAktif");
  var tz = Session.getScriptTimeZone();
  var todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  var seen = {};
  var list = [];
  if (sheetHari && sheetHari.getLastRow() > 1) {
    var dataHari = sheetHari.getDataRange().getValues();
    for (var h = 1; h < dataHari.length; h++) {
      var dObj = parseDateSafe(dataHari[h][0]);
      if (dObj && dObj <= todayEnd) {
        var dStr = Utilities.formatDate(dObj, tz, "dd/MM/yyyy");
        if (!seen[dStr]) {
          seen[dStr] = true;
          list.push({
            dateObj: dObj,
            dateStr: dStr,
            shortDate: Utilities.formatDate(dObj, tz, "dd/MM"),
            minggu: String(dataHari[h][1] || "-"),
            bulan: String(dataHari[h][2] || "-")
          });
        }
      }
    }
  }
  list.sort(function(a, b) { return b.dateObj.getTime() - a.dateObj.getTime(); });
  var maxItems = limit || 5;
  var sliced = list.slice(0, maxItems);
  var minDateObj = sliced.length > 0 ? sliced[sliced.length - 1].dateObj : null;
  return { dates: sliced, minDateObj: minDateObj };
}

function getRecentRetribusiRows(sheetRet, minScanDateObj, chunkSize) {
  if (!sheetRet || sheetRet.getLastRow() <= 1) return [];
  var lastRow = sheetRet.getLastRow();
  var lastCol = Math.max(8, sheetRet.getLastColumn());
  var size = chunkSize || 300;
  var minCutoffMs = 0;
  if (minScanDateObj) {
    minCutoffMs = new Date(
      minScanDateObj.getFullYear(),
      minScanDateObj.getMonth(),
      minScanDateObj.getDate() - 2
    ).getTime();
  }

  var collected = [];
  var olderStreak = 0;
  var endRow = lastRow;

  while (endRow >= 2) {
    var startRow = Math.max(2, endRow - size + 1);
    var numRows = endRow - startRow + 1;
    var values = sheetRet.getRange(startRow, 1, numRows, lastCol).getValues();
    var stopScanning = false;

    for (var r = values.length - 1; r >= 0; r--) {
      var parsedDate = parseDateSafe(values[r][0]);
      if (!parsedDate) continue;
      if (minCutoffMs && parsedDate.getTime() < minCutoffMs) {
        olderStreak++;
        if (olderStreak >= 25) {
          stopScanning = true;
          break;
        }
      } else {
        olderStreak = 0;
        collected.push(values[r]);
      }
    }

    if (stopScanning || startRow <= 2) break;
    endRow = startRow - 1;
  }

  return collected;
}

function getAllMasterData() {
  var ss = SpreadsheetApp.openById(SS_ID);
  ensureRelationalSchema(ss);

  var tz = Session.getScriptTimeZone();
  var dateMeta = getDateMetadata();
  var pedagangById = buildMasterPedagangLookup(ss);

  var today = new Date();
  var todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  var todayStr = Utilities.formatDate(today, tz, "dd/MM/yyyy");

  var activeWindow = getRecentActiveMarketDates(ss, 5);
  var recent5Dates = activeWindow.dates;
  var minScanDate = (activeWindow.minDateObj && activeWindow.minDateObj < todayStart)
    ? activeWindow.minDateObj
    : todayStart;

  var sheetLapak = getSheet(ss, "StandDagang", "Master_Lapak");
  var standIdPdgCol = getSheetColIdx(sheetLapak, ["ID_Pedagang"], 12);
  var dataLapak = sheetLapak ? sheetLapak.getDataRange().getValues() : [];

  var lapakMap = {};
  var lapaksByPedagang = {};
  var lapaksByLegacyGroup = {};

  for (var i = 1; i < dataLapak.length; i++) {
    var id = String(dataLapak[i][0] || "").trim();
    if (!id) continue;

    var idPedagang = String(dataLapak[i][standIdPdgCol] || "").trim();
    var mProf = idPedagang ? pedagangById[idPedagang] : null;

    var rawNama = String(dataLapak[i][1] || "").trim();
    var rawStatus = String(dataLapak[i][3] || "").trim();
    var isVacant = (!idPedagang && (!rawNama || rawNama.toLowerCase() === "kosong" || rawStatus.toLowerCase() === "kosong"));

    var nama = isVacant ? "Kosong" : ((mProf && mProf.nama) ? mProf.nama : (rawNama || "Kosong"));
    var jenis = isVacant ? "-" : ((mProf && mProf.jenis) ? mProf.jenis : (String(dataLapak[i][2] || "").trim() || "Stand Dagang"));
    var status = isVacant ? "Kosong" : (rawStatus || "Aktif");
    var groupID = String(dataLapak[i][4] || "").trim();

    var tarifRetribusi = Number(dataLapak[i][5]) || 0;
    var tarifListrik = Number(dataLapak[i][6]) || 0;

    var joinDateObj = isVacant ? null : ((mProf && mProf.joinDateObj) ? mProf.joinDateObj : parseDateSafe(dataLapak[i][7]));
    var joinDateLabel = isVacant ? "-" : formatJoinDateLabel(joinDateObj, dateMeta);

    var labelWarga = isVacant ? "-" : ((mProf && mProf.warga) ? mProf.warga : (String(dataLapak[i][8] || "").trim() || "Pedagang Pasar"));
    var hasSurat = isVacant ? false : (mProf ? mProf.hasSurat : (dataLapak[i][9] === true || String(dataLapak[i][9]).toUpperCase() === "TRUE"));
    var labelKategori = isVacant ? "-" : ((mProf && mProf.kategori) ? mProf.kategori : (String(dataLapak[i][11] || "").trim() || "Kuliner"));

    lapakMap[id] = {
      id: id,
      idPedagang: idPedagang || "",
      nama: nama,
      jenis: jenis,
      status: status,
      groupID: idPedagang || groupID,
      tarifRetribusi: tarifRetribusi,
      tarifListrik: tarifListrik,
      joinDate: joinDateObj ? formatIsoDate(joinDateObj) : null,
      joinDateLabel: joinDateLabel,
      warga: labelWarga,
      hasSurat: hasSurat,
      kategori: labelKategori,
      linkedLapak: [id],
      history: []
    };

    if (idPedagang) {
      if (!lapaksByPedagang[idPedagang]) lapaksByPedagang[idPedagang] = [];
      lapaksByPedagang[idPedagang].push(id);
    } else if (groupID && !isVacant) {
      if (!lapaksByLegacyGroup[groupID]) lapaksByLegacyGroup[groupID] = [];
      lapaksByLegacyGroup[groupID].push(id);
    }
  }

  for (var key in lapakMap) {
    var lItem = lapakMap[key];
    if (lItem.idPedagang && lapaksByPedagang[lItem.idPedagang]) {
      lItem.linkedLapak = lapaksByPedagang[lItem.idPedagang];
    } else if (lItem.groupID && lapaksByLegacyGroup[lItem.groupID]) {
      lItem.linkedLapak = lapaksByLegacyGroup[lItem.groupID];
    }
  }

  // Hitung paidMap hari ini dan riwayat 5 hari pasar aktif terakhir di HariAktif (tail-read Retribusi)
  var sheetRet = getSheet(ss, "Retribusi", "Trans_Retribusi");
  var retIdPdgCol = getSheetColIdx(sheetRet, ["ID_Pedagang"], 7);
  var paidMap = {};
  var paidDatesByLapak = {};

  if (sheetRet) {
    var recentRetRows = getRecentRetribusiRows(sheetRet, minScanDate, 300);

    for (var j = 0; j < recentRetRows.length; j++) {
      var rowDateOnly = parseDateSafe(recentRetRows[j][0]);
      var rowID = String(recentRetRows[j][2] || "").trim();
      var rowName = String(recentRetRows[j][3] || "").trim();
      var rowPedagangId = String(recentRetRows[j][retIdPdgCol] || "").trim();
      var lapakInfo = lapakMap[rowID];

      if (rowDateOnly && lapakInfo && lapakInfo.status !== "Kosong") {
        // Pastikan transaksi hanya dihitung untuk penyewa saat ini jika ada pemisahan ID_Pedagang atau JoinDate
        if (rowPedagangId && lapakInfo.idPedagang && rowPedagangId !== lapakInfo.idPedagang) {
          continue;
        }
        if (lapakInfo.joinDate) {
          var jObj = parseDateSafe(lapakInfo.joinDate);
          if (jObj && rowDateOnly < jObj) {
            continue;
          }
        }
        if (!rowPedagangId && lapakInfo.nama && rowName && lapakInfo.nama.toLowerCase() !== rowName.toLowerCase()) {
          // Abaikan transaksi historis milik penyewa lama di lapak yang sudah berganti pemilik
          continue;
        }

        var tglStr = Utilities.formatDate(rowDateOnly, tz, "dd/MM/yyyy");
        if (tglStr === todayStr) {
          paidMap[rowID] = true;
        }
        if (!paidDatesByLapak[rowID]) paidDatesByLapak[rowID] = {};
        paidDatesByLapak[rowID][tglStr] = true;
      }
    }
  }

  for (var k in lapakMap) {
    var lItemOut = lapakMap[k];
    if (lItemOut.status === "Kosong") {
      lItemOut.history = [];
      continue;
    }
    var tenantJoinObj = lItemOut.joinDate ? parseDateSafe(lItemOut.joinDate) : null;
    for (var dIdx = 0; dIdx < recent5Dates.length; dIdx++) {
      var activeD = recent5Dates[dIdx];
      if (tenantJoinObj && activeD.dateObj < tenantJoinObj) {
        lItemOut.history.push({
          tgl: activeD.shortDate,
          minggu: activeD.minggu,
          bulan: activeD.bulan,
          status: -1
        });
      } else {
        var wasPaid = Boolean(paidDatesByLapak[k] && paidDatesByLapak[k][activeD.dateStr]);
        lItemOut.history.push({
          tgl: activeD.shortDate,
          minggu: activeD.minggu,
          bulan: activeD.bulan,
          status: wasPaid ? 1 : 0
        });
      }
    }
    while (lItemOut.history.length < 5) {
      lItemOut.history.push({ tgl: "-", minggu: "", bulan: "", status: -1 });
    }
  }

  return {
    lapak: lapakMap,
    paid: paidMap
  };
}

/**
 * Endpoint khusus untuk Manajemen Lapak, Daftar Tunggu, dan Arsip Non-Aktif
 */
function getMerchantLists() {
  var ss = SpreadsheetApp.openById(SS_ID);
  ensureRelationalSchema(ss);

  var sheetMaster = getSheet(ss, "MasterPedagang", "MasterPedagang");
  var sheetStand = getSheet(ss, "StandDagang", "Master_Lapak");
  var standIdPdgCol = getSheetColIdx(sheetStand, ["ID_Pedagang"], 12);
  var mCols = getMasterPedagangColMap(sheetMaster);

  var lapaksByPedagang = {};
  var emptyStalls = [];
  var wargaSet = {};
  var kategoriSet = {};

  if (sheetStand) {
    var sData = sheetStand.getDataRange().getValues();
    for (var i = 1; i < sData.length; i++) {
      var sId = String(sData[i][0] || "").trim();
      if (!sId) continue;
      var pdgId = String(sData[i][standIdPdgCol] || "").trim();
      var sNama = String(sData[i][1] || "").trim();
      var sStatus = String(sData[i][3] || "").trim();
      var sWarga = String(sData[i][8] || "").trim();
      var sKat = String(sData[i][11] || "").trim();

      if (sWarga && sWarga !== "-") wargaSet[sWarga] = true;
      if (sKat && sKat !== "-") kategoriSet[sKat] = true;

      if (pdgId) {
        if (!lapaksByPedagang[pdgId]) lapaksByPedagang[pdgId] = [];
        lapaksByPedagang[pdgId].push(sId);
      } else if (!sNama || sNama.toLowerCase() === "kosong" || sStatus.toLowerCase() === "kosong") {
        emptyStalls.push({
          id: sId,
          tarifRetribusi: Number(sData[i][5]) || 10000,
          tarifListrik: Number(sData[i][6]) || 0
        });
      }
    }
  }

  var activeMerchants = [];
  var waitingList = [];
  var nonActiveList = [];

  if (sheetMaster) {
    var mData = sheetMaster.getDataRange().getValues();
    for (var r = 1; r < mData.length; r++) {
      var idP = String(mData[r][mCols.idPedagang] || "").trim();
      var status = String(mData[r][mCols.status] || "").trim();
      var nama = String(mData[r][mCols.nama] || "").trim();
      if (!idP || !nama) continue;

      var warga = String(mData[r][mCols.warga] || "").trim();
      var kat = String(mData[r][mCols.kategori] || "").trim();
      if (warga && warga !== "-") wargaSet[warga] = true;
      if (kat && kat !== "-") kategoriSet[kat] = true;

      var boundLapaks = lapaksByPedagang[idP] || [];
      var item = {
        idPedagang: idP,
        status: status || (boundLapaks.length > 0 ? "Aktif" : "Non-Aktif"),
        nama: nama,
        warga: warga || "Pedagang Pasar",
        wa: String(mData[r][mCols.wa] || "-").trim(),
        kategori: kat || "Kuliner",
        catatan: String(mData[r][mCols.catatan] || "").trim(),
        lapakIds: boundLapaks,
        lastLapakRaw: String(mData[r][mCols.daftarLapak] || "").trim(),
        jenis: String(mData[r][mCols.detailJenis] || "").trim() || "-",
        hasSurat: (mData[r][mCols.surat] === true || String(mData[r][mCols.surat]).toUpperCase() === "TRUE"),
        joinDate: formatIsoDate(mData[r][mCols.tanggalGabung]),
        exitDate: formatIsoDate(mData[r][mCols.tanggalKeluar])
      };

      var stLow = item.status.toLowerCase();
      if (stLow === "daftar tunggu") {
        waitingList.push(item);
      } else if (stLow === "non-aktif" || stLow === "non aktif" || (boundLapaks.length === 0 && stLow !== "aktif")) {
        nonActiveList.push(item);
      } else {
        activeMerchants.push(item);
      }
    }
  }

  activeMerchants.sort(function(a, b) { return a.nama.localeCompare(b.nama); });
  waitingList.sort(function(a, b) { return (a.joinDate || "").localeCompare(b.joinDate || ""); });
  nonActiveList.sort(function(a, b) { return (b.exitDate || "").localeCompare(a.exitDate || ""); });

  return {
    activeMerchants: activeMerchants,
    waitingList: waitingList,
    nonActiveList: nonActiveList,
    emptyStalls: emptyStalls,
    wargaOptions: Object.keys(wargaSet).sort(),
    kategoriDaganganOptions: Object.keys(kategoriSet).sort()
  };
}

/**
 * Mengganti penyewa lapak secara fleksibel:
 * - scope: "SINGLE" (hanya 1 lapak ini) | "ALL" (borongan semua lapak milik penyewa lama)
 * - replacementType: "NEW" (pedagang baru) | "WAITING" (dari Daftar Tunggu) | "EXISTING" (pedagang aktif / tambah lapak) | "VACATE" (kosongkan lapak)
 */
function replaceMerchantOnStall(form) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return { status: "FAILED", message: "Server sibuk, coba lagi." }; }

  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    ensureRelationalSchema(ss);

    var sheetStand = getSheet(ss, "StandDagang", "Master_Lapak");
    var sheetMaster = getSheet(ss, "MasterPedagang", "MasterPedagang");
    if (!sheetStand || !sheetMaster) return { status: "FAILED", message: "Sheet StandDagang / MasterPedagang tidak ditemukan." };

    var standIdPdgCol = getSheetColIdx(sheetStand, ["ID_Pedagang"], 12);
    var mCols = getMasterPedagangColMap(sheetMaster);

    var targetLapakId = String(form.targetLapakId || "").trim();
    if (!targetLapakId) return { status: "FAILED", message: "ID Lapak tujuan wajib diisi." };

    var standData = sheetStand.getDataRange().getValues();
    var targetRowIdx = -1;
    var outgoingPedagangId = "";

    for (var i = 1; i < standData.length; i++) {
      if (String(standData[i][0] || "").trim() === targetLapakId) {
        targetRowIdx = i + 1;
        outgoingPedagangId = String(standData[i][standIdPdgCol] || "").trim();
        break;
      }
    }
    if (targetRowIdx === -1) return { status: "FAILED", message: "Lapak " + targetLapakId + " tidak ditemukan." };

    var scope = String(form.scope || "SINGLE").toUpperCase();
    var affectedRows = [];
    var affectedIds = [];

    if (scope === "ALL" && outgoingPedagangId) {
      for (var j = 1; j < standData.length; j++) {
        if (String(standData[j][standIdPdgCol] || "").trim() === outgoingPedagangId) {
          affectedRows.push(j + 1);
          affectedIds.push(String(standData[j][0] || "").trim());
        }
      }
    }
    if (affectedRows.length === 0) {
      affectedRows.push(targetRowIdx);
      affectedIds.push(targetLapakId);
    }

    var repType = String(form.replacementType || "NEW").toUpperCase();
    var incomingPedagangId = "";
    var incomingProfile = null;

    if (repType === "VACATE") {
      incomingPedagangId = "";
      incomingProfile = null;
    } else if (repType === "WAITING" || repType === "EXISTING") {
      incomingPedagangId = String(form.existingPedagangId || "").trim();
      if (!incomingPedagangId) return { status: "FAILED", message: "Pilih pedagang terlebih dahulu." };

      var mData = sheetMaster.getDataRange().getValues();
      var mRowFound = -1;
      for (var r = 1; r < mData.length; r++) {
        if (String(mData[r][mCols.idPedagang] || "").trim() === incomingPedagangId) {
          mRowFound = r + 1;
          var joinObj = (repType === "WAITING")
            ? (parseDateSafe(form.joinDate) || new Date())
            : (parseDateSafe(mData[r][mCols.tanggalGabung]) || new Date());

          incomingProfile = {
            nama: String(mData[r][mCols.nama] || "").trim(),
            warga: String(mData[r][mCols.warga] || "Pedagang Pasar").trim(),
            wa: String(mData[r][mCols.wa] || "-").trim(),
            kategori: String(mData[r][mCols.kategori] || "Kuliner").trim(),
            jenis: String(mData[r][mCols.detailJenis] || "Stand Dagang").trim(),
            surat: (mData[r][mCols.surat] === true || String(mData[r][mCols.surat]).toUpperCase() === "TRUE"),
            joinDate: joinObj
          };

          if (repType === "WAITING") {
            sheetMaster.getRange(mRowFound, mCols.status + 1).setValue("Aktif");
            sheetMaster.getRange(mRowFound, mCols.tanggalGabung + 1).setValue(joinObj);
            sheetMaster.getRange(mRowFound, mCols.tanggalKeluar + 1).setValue("");
          }
          break;
        }
      }
      if (mRowFound === -1) return { status: "FAILED", message: "Pedagang " + incomingPedagangId + " tidak ditemukan." };
    } else {
      var nm = form.newMerchant || {};
      var nmNama = String(nm.nama || "").trim();
      if (!nmNama) return { status: "FAILED", message: "Nama pedagang baru wajib diisi." };

      var nmJoin = parseDateSafe(nm.joinDate) || new Date();
      incomingPedagangId = nextPedagangId(sheetMaster, nmJoin);
      incomingProfile = {
        nama: nmNama,
        warga: nm.warga || "Pedagang Pasar",
        wa: nm.wa || "-",
        kategori: nm.kategori || "Kuliner",
        jenis: nm.jenis || "Stand Dagang",
        surat: Boolean(nm.surat),
        joinDate: nmJoin,
        retribusi: nm.retribusi,
        listrik: nm.listrik
      };

      var newMRow = sheetMaster.getLastRow() + 1;
      sheetMaster.getRange(newMRow, mCols.idPedagang + 1).setValue(incomingPedagangId);
      sheetMaster.getRange(newMRow, mCols.status + 1).setValue("Aktif");
      sheetMaster.getRange(newMRow, mCols.nama + 1).setValue(incomingProfile.nama);
      sheetMaster.getRange(newMRow, mCols.warga + 1).setValue(incomingProfile.warga);
      sheetMaster.getRange(newMRow, mCols.wa + 1).setValue(incomingProfile.wa);
      sheetMaster.getRange(newMRow, mCols.kategori + 1).setValue(incomingProfile.kategori);
      sheetMaster.getRange(newMRow, mCols.catatan + 1).setValue(nm.catatan || "");
      sheetMaster.getRange(newMRow, mCols.daftarLapak + 1).setValue(affectedIds.join(", "));
      sheetMaster.getRange(newMRow, mCols.detailJenis + 1).setValue(incomingProfile.jenis);
      sheetMaster.getRange(newMRow, mCols.surat + 1).setValue(incomingProfile.surat);
      sheetMaster.getRange(newMRow, mCols.tanggalGabung + 1).setValue(nmJoin);
      sheetMaster.getRange(newMRow, mCols.tanggalKeluar + 1).setValue("");
    }

    // Perbarui baris lapak di StandDagang
    for (var k = 0; k < affectedRows.length; k++) {
      writeStandMerchantFields(sheetStand, affectedRows[k], incomingPedagangId, incomingProfile);
    }

    // Rekonsiliasi status pedagang lama (otomatis Non-Aktif jika 0 lapak, atau tetap Aktif dengan sisa lapak)
    if (outgoingPedagangId && outgoingPedagangId !== incomingPedagangId) {
      var reason = String(form.vacateReason || ("Keluar dari " + affectedIds.join(", ")));
      reconcilePedagangStatus(ss, outgoingPedagangId, reason);
    }

    if (incomingPedagangId) {
      reconcilePedagangStatus(ss, incomingPedagangId);
    }

    return {
      status: "SUCCESS",
      message: repType === "VACATE"
        ? ("Lapak " + affectedIds.join(", ") + " berhasil dikosongkan.")
        : ("Lapak " + affectedIds.join(", ") + " kini ditempati " + incomingProfile.nama + "."),
      affectedIds: affectedIds,
      incomingPedagangId: incomingPedagangId
    };
  } catch (e) {
    return { status: "FAILED", message: "Gagal memproses pergantian: " + e };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mengelola ikatan lapak fleksibel: MOVE (pindah ke lapak kosong), DETACH (lepas 1 lapak), ATTACH (tambah lapak kosong ke pedagang aktif)
 */
function manageStallBinding(form) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return { status: "FAILED", message: "Server sibuk, coba lagi." }; }

  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    ensureRelationalSchema(ss);

    var sheetStand = getSheet(ss, "StandDagang", "Master_Lapak");
    var sheetMaster = getSheet(ss, "MasterPedagang", "MasterPedagang");
    if (!sheetStand || !sheetMaster) return { status: "FAILED", message: "Sheet StandDagang / MasterPedagang tidak ditemukan." };

    var standIdPdgCol = getSheetColIdx(sheetStand, ["ID_Pedagang"], 12);
    var mCols = getMasterPedagangColMap(sheetMaster);

    var op = String(form.operation || "").toUpperCase();
    var standData = sheetStand.getDataRange().getValues();
    var mData = sheetMaster.getDataRange().getValues();

    function findStandRow(id) {
      for (var i = 1; i < standData.length; i++) {
        if (String(standData[i][0] || "").trim() === String(id || "").trim()) return i + 1;
      }
      return -1;
    }

    function findMasterProfile(pdgId) {
      for (var r = 1; r < mData.length; r++) {
        if (String(mData[r][mCols.idPedagang] || "").trim() === String(pdgId || "").trim()) {
          return {
            rowNum: r + 1,
            nama: String(mData[r][mCols.nama] || "").trim(),
            warga: String(mData[r][mCols.warga] || "Pedagang Pasar").trim(),
            wa: String(mData[r][mCols.wa] || "-").trim(),
            kategori: String(mData[r][mCols.kategori] || "Kuliner").trim(),
            jenis: String(mData[r][mCols.detailJenis] || "Stand Dagang").trim(),
            surat: (mData[r][mCols.surat] === true || String(mData[r][mCols.surat]).toUpperCase() === "TRUE"),
            joinDate: parseDateSafe(mData[r][mCols.tanggalGabung]) || new Date()
          };
        }
      }
      return null;
    }

    if (op === "DETACH") {
      var detachId = String(form.lapakId || "").trim();
      var dRow = findStandRow(detachId);
      if (dRow === -1) return { status: "FAILED", message: "Lapak tidak ditemukan." };
      var oldPdg = String(standData[dRow - 1][standIdPdgCol] || "").trim();
      writeStandMerchantFields(sheetStand, dRow, "", null);
      if (oldPdg) reconcilePedagangStatus(ss, oldPdg, "Lepas lapak " + detachId);
      return { status: "SUCCESS", message: "Lapak " + detachId + " dilepas dan kini berstatus Kosong." };
    }

    if (op === "ATTACH") {
      var attachLapakId = String(form.lapakId || "").trim();
      var targetPdg = String(form.idPedagang || "").trim();
      var aRow = findStandRow(attachLapakId);
      if (aRow === -1) return { status: "FAILED", message: "Lapak tujuan tidak ditemukan." };
      var prof = findMasterProfile(targetPdg);
      if (!prof) return { status: "FAILED", message: "Pedagang tidak ditemukan." };

      var prevOwner = String(standData[aRow - 1][standIdPdgCol] || "").trim();
      writeStandMerchantFields(sheetStand, aRow, targetPdg, prof);
      if (prevOwner && prevOwner !== targetPdg) reconcilePedagangStatus(ss, prevOwner, "Pindah kepemilikan " + attachLapakId);
      reconcilePedagangStatus(ss, targetPdg);
      return { status: "SUCCESS", message: "Lapak " + attachLapakId + " berhasil dihubungkan ke " + prof.nama + "." };
    }

    if (op === "MOVE") {
      var fromId = String(form.fromLapakId || "").trim();
      var toId = String(form.toLapakId || "").trim();
      var fromRow = findStandRow(fromId);
      var toRow = findStandRow(toId);
      if (fromRow === -1 || toRow === -1) return { status: "FAILED", message: "Lapak asal atau tujuan tidak ditemukan." };

      var moverPdg = String(standData[fromRow - 1][standIdPdgCol] || "").trim();
      if (!moverPdg) return { status: "FAILED", message: "Lapak asal dalam keadaan kosong." };

      var toOwner = String(standData[toRow - 1][standIdPdgCol] || "").trim();
      if (toOwner) return { status: "FAILED", message: "Lapak tujuan " + toId + " masih terisi. Kosongkan atau ganti penyewa terlebih dahulu." };

      var moverProf = findMasterProfile(moverPdg);
      if (!moverProf) return { status: "FAILED", message: "Profil pedagang tidak ditemukan." };

      writeStandMerchantFields(sheetStand, toRow, moverPdg, moverProf);
      writeStandMerchantFields(sheetStand, fromRow, "", null);
      reconcilePedagangStatus(ss, moverPdg);
      return { status: "SUCCESS", message: moverProf.nama + " berhasil dipindahkan dari " + fromId + " ke " + toId + "." };
    }

    return { status: "FAILED", message: "Operasi kelola lapak tidak dikenali." };
  } catch (e) {
    return { status: "FAILED", message: "Error: " + e };
  } finally {
    lock.releaseLock();
  }
}

function addWaitingListMerchant(form) {
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    ensureRelationalSchema(ss);
    var sheetMaster = getSheet(ss, "MasterPedagang", "MasterPedagang");
    if (!sheetMaster) return { status: "FAILED", message: "Sheet MasterPedagang tidak ditemukan." };

    var nama = String(form.nama || "").trim();
    if (!nama) return { status: "FAILED", message: "Nama pendaftar wajib diisi." };

    var mCols = getMasterPedagangColMap(sheetMaster);
    var regDate = parseDateSafe(form.joinDate) || new Date();
    var newId = nextPedagangId(sheetMaster, regDate);
    var newRowNum = sheetMaster.getLastRow() + 1;
    sheetMaster.getRange(newRowNum, mCols.idPedagang + 1).setValue(newId);
    sheetMaster.getRange(newRowNum, mCols.status + 1).setValue("Daftar Tunggu");
    sheetMaster.getRange(newRowNum, mCols.nama + 1).setValue(nama);
    sheetMaster.getRange(newRowNum, mCols.warga + 1).setValue(form.warga || "Pedagang Pasar");
    sheetMaster.getRange(newRowNum, mCols.wa + 1).setValue(form.wa || "-");
    sheetMaster.getRange(newRowNum, mCols.kategori + 1).setValue(form.kategori || "Kuliner");
    sheetMaster.getRange(newRowNum, mCols.catatan + 1).setValue(form.catatan || "Pendaftar baru");
    sheetMaster.getRange(newRowNum, mCols.daftarLapak + 1).setValue("");
    sheetMaster.getRange(newRowNum, mCols.detailJenis + 1).setValue(form.jenis || "-");
    sheetMaster.getRange(newRowNum, mCols.surat + 1).setValue(false);
    sheetMaster.getRange(newRowNum, mCols.tanggalGabung + 1).setValue(regDate);
    sheetMaster.getRange(newRowNum, mCols.tanggalKeluar + 1).setValue("");
    return { status: "SUCCESS", idPedagang: newId, message: nama + " ditambahkan ke Daftar Tunggu." };
  } catch (e) {
    return { status: "FAILED", message: "Gagal menambah daftar tunggu: " + e };
  }
}

function getDashboardData() {
  var ss = SpreadsheetApp.openById(SS_ID);
  var tz = Session.getScriptTimeZone();
  var today = new Date();
  var todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  var dateStr = Utilities.formatDate(today, tz, "dd/MM/yyyy");

  var retribusiSheet = getSheet(ss, "Retribusi", "Trans_Retribusi");
  var retribusiData = retribusiSheet ? getRecentRetribusiRows(retribusiSheet, todayStart, 150) : [];
  var totalRetribusiPokok = 0;
  var totalListrik = 0;
  var uniqueLapakToday = {};

  for (var i = 0; i < retribusiData.length; i++) {
    var rowDate = parseDateSafe(retribusiData[i][0]);
    if (rowDate) {
      var dStr = Utilities.formatDate(rowDate, tz, "dd/MM/yyyy");
      if (dStr === dateStr) {
        var idLapak = String(retribusiData[i][2]);
        if (!uniqueLapakToday[idLapak]) {
          totalRetribusiPokok += Number(retribusiData[i][4]) || 0;
          totalListrik += Number(retribusiData[i][5]) || 0;
          uniqueLapakToday[idLapak] = true;
        }
      }
    }
  }
  var totalRetribusiAll = totalRetribusiPokok + totalListrik;
  var countLapakBayar = Object.keys(uniqueLapakToday).length;

  var masukSheet = getSheet(ss, "TransMasuk", "Trans_Umum");
  var detailMasuk = getDailyCategorySums(masukSheet, 0, 2, 4, dateStr);
  var totalMasukLain = 0;
  for (var cat in detailMasuk) { totalMasukLain += detailMasuk[cat]; }

  var keluarSheet = getSheet(ss, "TransKeluar", "Trans_Operasional");
  var totalKeluarOperasional = 0;
  var totalSetoran = 0;
  var listKeluarItems = [];
  var detailKeluar = {};

  if (keluarSheet) {
    var dataKeluar = keluarSheet.getDataRange().getValues();
    for (var i = 1; i < dataKeluar.length; i++) {
      var rowDate = dataKeluar[i][0];
      if (rowDate instanceof Date) {
        var dStr = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "dd/MM/yyyy");
        if (dStr === dateStr) {
          var k = dataKeluar[i][2];
          var itm = dataKeluar[i][3];
          var v = Number(dataKeluar[i][4]) || 0;

          if (k === "TUTUP_BUKU") {
            totalSetoran += v;
          } else {
            totalKeluarOperasional += v;
            if (!detailKeluar[k]) detailKeluar[k] = 0;
            detailKeluar[k] += v;
            listKeluarItems.push({ kategori: k, item: itm, nominal: v });
          }
        }
      }
    }
  }

  var totalPemasukan = totalRetribusiAll + totalMasukLain;
  var saldoDiTangan = totalPemasukan - totalKeluarOperasional - totalSetoran;
  var recentTrans = getRecentTransactions(ss);

  return {
    tgl: dateStr,
    masuk: totalPemasukan,
    keluar: totalKeluarOperasional,
    saldo: saldoDiTangan,
    history: recentTrans,
    details: {
      retribusiPokok: totalRetribusiPokok,
      listrik: totalListrik,
      masukLain: detailMasuk,
      keluarItems: listKeluarItems,
      keluar: detailKeluar,
      jumlahLapak: countLapakBayar
    }
  };
}

function getRekapData(requestedDate) {
  var ss = SpreadsheetApp.openById(SS_ID);
  var today = new Date();
  var todayStr = Utilities.formatDate(today, Session.getScriptTimeZone(), "dd/MM/yyyy");

  var sheetRet = getSheet(ss, "Retribusi", "Trans_Retribusi");
  var sheetMasuk = getSheet(ss, "TransMasuk", "Trans_Umum");
  var sheetKeluar = getSheet(ss, "TransKeluar", "Trans_Operasional");
  var sheetRekap = getSheet(ss, "RekapHarian", "Rekap_Harian");

  var latestRekapDateStr = "";
  var latestRekapRow = null;
  if (sheetRekap && sheetRekap.getLastRow() > 1) {
    var dataRekap = sheetRekap.getDataRange().getValues();
    for (var r = dataRekap.length - 1; r >= 1; r--) {
      var rDateStr = normalizeDateStr(dataRekap[r][0]);
      if (rDateStr) {
        latestRekapDateStr = rDateStr;
        latestRekapRow = dataRekap[r];
        break;
      }
    }
  }

  if (requestedDate) {
    var targetDateStr = normalizeDateStr(requestedDate);
    var res = getDailySummaryByDate(ss, targetDateStr);
    var isTargetLocked = (targetDateStr === latestRekapDateStr);
    res.isLocked = isTargetLocked;
    res.isHistorical = isTargetLocked;
    res.isToday = !isTargetLocked;
    return res;
  }

  var latestRetDateStr = getLatestDateFromSheet(sheetRet, false);
  var latestMasukDateStr = getLatestDateFromSheet(sheetMasuk, false);
  var latestKeluarDateStr = getLatestDateFromSheet(sheetKeluar, true);

  var latestTransDateStr = latestRetDateStr;
  if (!latestTransDateStr) {
    var candidates = [latestMasukDateStr, latestKeluarDateStr];
    var maxScore = 0;
    for (var c = 0; c < candidates.length; c++) {
      var sc = dateStrToScore(candidates[c]);
      if (sc > maxScore) {
        maxScore = sc;
        latestTransDateStr = candidates[c];
      }
    }
  } else {
    var retScore = dateStrToScore(latestRetDateStr);
    var mScore = dateStrToScore(latestMasukDateStr);
    var kScore = dateStrToScore(latestKeluarDateStr);
    if (mScore > retScore && mScore >= kScore) latestTransDateStr = latestMasukDateStr;
    else if (kScore > retScore && kScore > mScore) latestTransDateStr = latestKeluarDateStr;
  }

  if (latestTransDateStr && latestTransDateStr !== latestRekapDateStr) {
    var activeSummary = getDailySummaryByDate(ss, latestTransDateStr);
    activeSummary.tgl = latestTransDateStr;
    activeSummary.isLocked = false;
    activeSummary.isHistorical = false;
    activeSummary.isToday = true;
    return activeSummary;
  }

  if (latestRekapDateStr) {
    var lockedSummary = getDailySummaryByDate(ss, latestRekapDateStr);
    lockedSummary.tgl = latestRekapDateStr;
    lockedSummary.isLocked = true;
    lockedSummary.isHistorical = true;
    lockedSummary.isToday = false;

    if (latestRekapRow) {
      var recMasuk = Number(latestRekapRow[1]);
      var recKeluar = Number(latestRekapRow[2]);
      var recSaldo = Number(latestRekapRow[3]);
      if (!isNaN(recMasuk) && recMasuk > 0) lockedSummary.masuk = recMasuk;
      if (!isNaN(recKeluar) && recKeluar >= 0 && lockedSummary.masuk > 0) lockedSummary.keluar = recKeluar;
      if (!isNaN(recSaldo) && (recMasuk > 0 || recKeluar > 0)) lockedSummary.saldo = recSaldo;

      var colE = latestRekapRow[4];
      var colF = latestRekapRow[5];
      var colG = latestRekapRow[6];
      var colH = latestRekapRow[7];

      if (colG !== undefined && colG !== "" && typeof colE === "number") {
        lockedSummary.waktuKunci = (colG instanceof Date)
          ? Utilities.formatDate(colG, Session.getScriptTimeZone(), "HH:mm")
          : String(colG || "");
        lockedSummary.petugasKunci = String(colH || "");
      } else {
        lockedSummary.waktuKunci = (colE instanceof Date)
          ? Utilities.formatDate(colE, Session.getScriptTimeZone(), "HH:mm")
          : String(colE || "");
        lockedSummary.petugasKunci = String(colF || "");
      }
    }
    return lockedSummary;
  }

  var fallbackSummary = getDailySummaryByDate(ss, todayStr);
  fallbackSummary.isLocked = false;
  fallbackSummary.isHistorical = false;
  fallbackSummary.isToday = true;
  return fallbackSummary;
}

function getDailySummaryByDate(ss, dateStr) {
  var targetNorm = normalizeDateStr(dateStr);
  var retribusiSheet = getSheet(ss, "Retribusi", "Trans_Retribusi");
  var retribusiData = retribusiSheet ? retribusiSheet.getDataRange().getValues() : [];
  var totalRetribusiPokok = 0;
  var totalListrik = 0;
  var uniqueLapak = {};

  for (var i = 1; i < retribusiData.length; i++) {
    var dStr = normalizeDateStr(retribusiData[i][0]);
    if (dStr && dStr === targetNorm) {
      var idLapak = String(retribusiData[i][2]);
      if (!uniqueLapak[idLapak]) {
        totalRetribusiPokok += Number(retribusiData[i][4]) || 0;
        totalListrik += Number(retribusiData[i][5]) || 0;
        uniqueLapak[idLapak] = true;
      }
    }
  }
  var totalRetribusiAll = totalRetribusiPokok + totalListrik;
  var countLapak = Object.keys(uniqueLapak).length;

  var masukSheet = getSheet(ss, "TransMasuk", "Trans_Umum");
  var detailMasuk = getDailyCategorySums(masukSheet, 0, 2, 4, targetNorm);
  var totalMasukLain = 0;
  for (var cat in detailMasuk) { totalMasukLain += detailMasuk[cat]; }

  var keluarSheet = getSheet(ss, "TransKeluar", "Trans_Operasional");
  var totalKeluarOperasional = 0;
  var listKeluarItems = [];
  var detailKeluar = {};

  if (keluarSheet) {
    var dataKeluar = keluarSheet.getDataRange().getValues();
    for (var i = 1; i < dataKeluar.length; i++) {
      var dStr = normalizeDateStr(dataKeluar[i][0]);
      if (dStr && dStr === targetNorm) {
        var k = dataKeluar[i][2];
        var itm = dataKeluar[i][3];
        var v = Number(dataKeluar[i][4]) || 0;

        if (k !== "TUTUP_BUKU") {
          totalKeluarOperasional += v;
          if (!detailKeluar[k]) detailKeluar[k] = 0;
          detailKeluar[k] += v;
          listKeluarItems.push({ kategori: k, item: itm, nominal: v });
        }
      }
    }
  }

  var totalPemasukan = totalRetribusiAll + totalMasukLain;
  var saldo = totalPemasukan - totalKeluarOperasional;

  return {
    tgl: targetNorm,
    masuk: totalPemasukan,
    keluar: totalKeluarOperasional,
    saldo: saldo,
    details: {
      retribusiPokok: totalRetribusiPokok,
      listrik: totalListrik,
      masukLain: detailMasuk,
      keluarItems: listKeluarItems,
      keluar: detailKeluar,
      jumlahLapak: countLapak
    }
  };
}

function getDaftarIDLapak() {
  var ss = SpreadsheetApp.openById(SS_ID);
  var sheet = getSheet(ss, "StandDagang", "Master_Lapak");
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  var listID = [];
  for (var i = 1; i < data.length; i++) {
    var id = data[i][0];
    if (id) listID.push(id);
  }
  return listID;
}

function getDaftarPetugas() {
  var ss = SpreadsheetApp.openById(SS_ID);
  var sheet = getSheet(ss, "Petugas", "Master_Petugas");
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < data.length; i++) {
    var nama = data[i][2];
    if (nama) list.push(nama);
  }
  return list;
}

function simpanRetribusi(form) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return { status: "FAILED", message: "Server sibuk, coba lagi." }; }

  try {
    var ss = SpreadsheetApp.openById(SS_ID);

    var sheet = getSheet(ss, "Retribusi", "Trans_Retribusi");
    if (!sheet) {
      return { status: "ERROR", message: "Sheet 'Retribusi' tidak ditemukan di Spreadsheet." };
    }
    var sheetStand = getSheet(ss, "StandDagang", "Master_Lapak");
    var tz = Session.getScriptTimeZone();

    var transDate = new Date();
    if (form.tanggalInput) {
      var parts = String(form.tanggalInput).split('-');
      if (parts.length === 3) {
        var now = new Date();
        transDate = new Date(
          parseInt(parts[0], 10),
          parseInt(parts[1], 10) - 1,
          parseInt(parts[2], 10),
          now.getHours(),
          now.getMinutes(),
          now.getSeconds()
        );
      }
    }

    var transDateOnly = new Date(transDate.getFullYear(), transDate.getMonth(), transDate.getDate());
    var transDateStr = Utilities.formatDate(transDate, tz, "dd/MM/yyyy");

    // Deduplikasi & bersihkan daftar lapak
    var rawList = Array.isArray(form.linkedLapak) && form.linkedLapak.length > 0
      ? form.linkedLapak
      : [form.idLapak];
    var lapakList = [];
    for (var l = 0; l < rawList.length; l++) {
      var cleanLapakId = String(rawList[l] || "").trim();
      if (cleanLapakId && lapakList.indexOf(cleanLapakId) === -1) {
        lapakList.push(cleanLapakId);
      }
    }
    if (lapakList.length === 0) {
      return { status: "FAILED", message: "ID Lapak tidak valid atau kosong." };
    }

    // Tail-read cepat untuk cek duplikasi pembayaran pada tanggal transaksi
    var recentRows = getRecentRetribusiRows(sheet, transDateOnly, 250);
    for (var i = 0; i < recentRows.length; i++) {
      var rowDateOnly = parseDateSafe(recentRows[i][0]);
      var rowID = String(recentRows[i][2] || "").trim();
      if (rowDateOnly) {
        var rowDateStr = Utilities.formatDate(rowDateOnly, tz, "dd/MM/yyyy");
        if (rowDateStr === transDateStr && lapakList.indexOf(rowID) !== -1) {
          return {
            status: "FAILED",
            message: "Lapak " + rowID + " sudah tercatat bayar pada tanggal " + transDateStr + "."
          };
        }
      }
    }

    // Baca StandDagang sekali untuk memetakan ID_Pedagang dan nama penyewa saat ini
    var standIdPdgCol = sheetStand ? getSheetColIdx(sheetStand, ["ID_Pedagang"], 12) : 12;
    var retIdPdgCol = getSheetColIdx(sheet, ["ID_Pedagang"], 7);

    var standInfoMap = {};
    if (sheetStand && sheetStand.getLastRow() > 1) {
      var sData = sheetStand.getDataRange().getValues();
      for (var s = 1; s < sData.length; s++) {
        var sLapakId = String(sData[s][0] || "").trim();
        if (!sLapakId) continue;
        standInfoMap[sLapakId] = {
          idPedagang: String(sData[s][standIdPdgCol] || "").trim(),
          nama: String(sData[s][1] || "").trim(),
          status: String(sData[s][3] || "").trim()
        };
      }
    }

    var jumlahLapak = lapakList.length;
    var retribusiPerLapak = (Number(form.retribusi) || 0) / jumlahLapak;
    var listrikPerLapak = (Number(form.listrik) || 0) / jumlahLapak;
    var submittedName = String(form.namaPenyewa || "").trim();

    var savedIds = [];
    var idTransList = [];

    for (var idx = 0; idx < lapakList.length; idx++) {
      var currentID = lapakList[idx];
      var standMeta = standInfoMap[currentID] || { idPedagang: "", nama: "", status: "" };
      var idTrans = "RET-" + Utilities.formatDate(transDate, tz, "yyMMdd") + "-" + Math.floor(1000 + Math.random() * 9000);
      var pdgId = String(form.idPedagang || standMeta.idPedagang || "").trim();
      var namaToSave = submittedName || standMeta.nama || "-";

      var retRow = [
        transDate,
        idTrans,
        currentID,
        namaToSave,
        retribusiPerLapak,
        listrikPerLapak,
        form.petugas || "Petugas"
      ];
      while (retRow.length <= retIdPdgCol) retRow.push("");
      retRow[retIdPdgCol] = pdgId;
      sheet.appendRow(retRow);

      // Perbarui StandDagang/MasterPedagang hanya bila nama penyewa benar-benar berubah atau status belum Aktif
      var isNameChanged = Boolean(submittedName && standMeta.nama && submittedName !== standMeta.nama);
      var isNotActive = Boolean(standMeta.status && standMeta.status.toLowerCase() !== "aktif");
      if (isNameChanged || isNotActive) {
        updatePenyewaLapak(currentID, namaToSave);
      }

      savedIds.push(currentID);
      idTransList.push(idTrans);
    }

    return {
      status: "SUCCESS",
      message: "Retribusi " + savedIds.join(", ") + " tersimpan.",
      savedIds: savedIds,
      idTransList: idTransList,
      transDateStr: transDateStr
    };
  } catch (e) {
    return { status: "FAILED", message: "Gagal menyimpan: " + e };
  } finally {
    lock.releaseLock();
  }
}

function simpanTransMasuk(form) {
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    var sheet = getSheet(ss, "TransMasuk", "Trans_Umum");
    var idTrans = "IN-" + Math.floor(Math.random() * 100000);
    sheet.appendRow([new Date(), idTrans, form.kategori, form.ket, form.nominal, form.petugas]);
    return { status: "SUCCESS" };
  } catch (e) {
    return { status: "FAILED", message: "Gagal menyimpan: " + e };
  }
}

function simpanTransKeluar(form) {
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    var sheet = getSheet(ss, "TransKeluar", "Trans_Operasional");
    var idTrans = "OUT-" + Math.floor(Math.random() * 100000);
    var linkFoto = form.linkFoto || "-";
    sheet.appendRow([new Date(), idTrans, form.kategori, form.ket || form.item || "-", form.nominal, linkFoto, form.petugas]);
    return { status: "SUCCESS" };
  } catch (e) {
    return { status: "FAILED", message: "Gagal menyimpan: " + e };
  }
}

function updatePenyewaLapak(id, nama) {
  var ss = SpreadsheetApp.openById(SS_ID);
  var sheet = getSheet(ss, "StandDagang", "Master_Lapak");
  if (!sheet) return;
  var standIdPdgCol = getSheetColIdx(sheet, ["ID_Pedagang"], 12);
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === String(id).trim()) {
      sheet.getRange(i + 1, 2).setValue(nama);
      sheet.getRange(i + 1, 4).setValue("Aktif");
      var pdgId = String(data[i][standIdPdgCol] || "").trim();
      if (pdgId) {
        var sheetMaster = getSheet(ss, "MasterPedagang", "MasterPedagang");
        if (sheetMaster) {
          var mCols = getMasterPedagangColMap(sheetMaster);
          var mData = sheetMaster.getDataRange().getValues();
          for (var r = 1; r < mData.length; r++) {
            if (String(mData[r][mCols.idPedagang] || "").trim() === pdgId) {
              sheetMaster.getRange(r + 1, mCols.nama + 1).setValue(nama);
              break;
            }
          }
        }
      }
      break;
    }
  }
}

function prosesTutupBuku(dataRekap, petugas, username) {
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    var sheet = getSheet(ss, "RekapHarian", "Rekap_Harian");
    if (!sheet) {
      return { status: "ERROR", message: "Sheet RekapHarian tidak ditemukan di Spreadsheet." };
    }

    var now = new Date();
    var tz = Session.getScriptTimeZone();
    var targetDateStr = (dataRekap && dataRekap.tgl)
      ? normalizeDateStr(dataRekap.tgl)
      : Utilities.formatDate(now, tz, "dd/MM/yyyy");
    var timeStr = Utilities.formatDate(now, tz, "HH:mm");

    if (sheet.getLastRow() > 1) {
      var dataExisting = sheet.getDataRange().getValues();
      for (var r = dataExisting.length - 1; r >= 1; r--) {
        var existingDateStr = normalizeDateStr(dataExisting[r][0]);
        if (existingDateStr && existingDateStr === targetDateStr) {
          return {
            status: "SUCCESS",
            alreadyLocked: true,
            message: "Data tanggal " + targetDateStr + " sudah pernah dikunci sebelumnya."
          };
        }
      }
    }

    var masukVal = Number(dataRekap && dataRekap.masuk);
    if (isNaN(masukVal)) masukVal = 0;
    var keluarVal = Number(dataRekap && dataRekap.keluar);
    if (isNaN(keluarVal)) keluarVal = 0;
    var rawSaldo = (dataRekap && dataRekap.saldo !== undefined && dataRekap.saldo !== null)
      ? Number(dataRekap.saldo)
      : NaN;
    var saldoVal = !isNaN(rawSaldo) ? rawSaldo : (masukVal - keluarVal);
    var petugasName = String(petugas || username || "Petugas").trim();

    sheet.appendRow([
      targetDateStr,
      masukVal,
      keluarVal,
      saldoVal,
      timeStr,
      petugasName
    ]);

    if (saldoVal > 0) {
      var sheetKeluar = getSheet(ss, "TransKeluar", "Trans_Operasional");
      if (sheetKeluar) {
        var idTrans = "SETOR-" + Math.floor(Math.random() * 100000);
        sheetKeluar.appendRow([now, idTrans, "TUTUP_BUKU", "Setoran Harian (" + targetDateStr + ")", saldoVal, "-", petugasName]);
      }
    }

    return {
      status: "SUCCESS",
      alreadyLocked: false,
      tgl: targetDateStr,
      waktuKunci: timeStr,
      petugasKunci: petugasName,
      message: "Tutup Buku Tanggal " + targetDateStr + " Berhasil! Data telah disimpan ke RekapHarian."
    };
  } catch (e) {
    return { status: "ERROR", message: "Gagal Tutup Buku: " + e };
  }
}

function getAttendanceReport() {
  var ss = SpreadsheetApp.openById(SS_ID);
  ensureRelationalSchema(ss);

  var sheetHari = getSheet(ss, "HariAktif", "HariAktif");
  var today = new Date();
  today.setHours(23, 59, 59, 999);

  var activeDates = [];
  if (sheetHari) {
    var dataHari = sheetHari.getDataRange().getValues();
    for (var h = 1; h < dataHari.length; h++) {
      var rowDate = parseDateSafe(dataHari[h][0]);
      if (rowDate && rowDate <= today) {
        activeDates.push({
          dateObj: rowDate,
          dateStr: Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "dd/MM/yyyy"),
          minggu: dataHari[h][1],
          bulan: dataHari[h][2]
        });
      }
    }
  }
  activeDates.sort(function(a, b) { return b.dateObj - a.dateObj; });

  var checkWindow = activeDates.slice(0, 30);
  var recentDates = activeDates.slice(0, 7);

  var pedagangById = buildMasterPedagangLookup(ss);
  var sheetLapak = getSheet(ss, "StandDagang", "Master_Lapak");
  var standIdPdgCol = getSheetColIdx(sheetLapak, ["ID_Pedagang"], 12);
  var dataLapak = sheetLapak ? sheetLapak.getDataRange().getValues() : [];

  var tenantMap = {};
  for (var i = 1; i < dataLapak.length; i++) {
    var id = String(dataLapak[i][0] || "").trim();
    var namaRaw = String(dataLapak[i][1] || "").trim();
    var statusRaw = String(dataLapak[i][3] || "").trim();
    var pdgId = String(dataLapak[i][standIdPdgCol] || "").trim();

    if (!id) continue;
    if (!pdgId && (!namaRaw || namaRaw.toLowerCase() === "kosong" || statusRaw.toLowerCase() === "kosong")) {
      continue;
    }

    var mProf = pdgId ? pedagangById[pdgId] : null;
    var cleanName = (mProf && mProf.nama) ? mProf.nama : namaRaw;
    var tenantKey = pdgId || cleanName;
    var joinDateObj = (mProf && mProf.joinDateObj) ? mProf.joinDateObj : parseDateSafe(dataLapak[i][7]);
    var jenisDagangan = (mProf && mProf.jenis) ? mProf.jenis : String(dataLapak[i][2] || "-").trim();
    var hasSurat = mProf ? mProf.hasSurat : (dataLapak[i][9] === true || String(dataLapak[i][9]).toUpperCase() === "TRUE");

    if (!tenantMap[tenantKey]) {
      tenantMap[tenantKey] = {
        idPedagang: pdgId || "",
        name: cleanName,
        ids: [],
        joinDate: joinDateObj,
        jenis: jenisDagangan,
        hasSurat: hasSurat
      };
    } else if (joinDateObj && (!tenantMap[tenantKey].joinDate || joinDateObj < tenantMap[tenantKey].joinDate)) {
      tenantMap[tenantKey].joinDate = joinDateObj;
    }
    if (tenantMap[tenantKey].ids.indexOf(id) === -1) {
      tenantMap[tenantKey].ids.push(id);
    }
  }

  var sheetRet = getSheet(ss, "Retribusi", "Trans_Retribusi");
  var retIdPdgCol = getSheetColIdx(sheetRet, ["ID_Pedagang"], 7);
  var dataRet = sheetRet ? sheetRet.getDataRange().getValues() : [];
  var presenceByPdg = {};
  var presenceByName = {};
  var paidTodayByPdg = {};
  var paidTodayByName = {};
  var todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy");

  for (var i = 1; i < dataRet.length; i++) {
    var rowDate = parseDateSafe(dataRet[i][0]);
    var rowName = String(dataRet[i][3] || "").trim().toLowerCase();
    var rowPdg = String(dataRet[i][retIdPdgCol] || "").trim();

    if (rowDate) {
      var dStr = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "dd/MM/yyyy");
      if (rowPdg) {
        if (!presenceByPdg[dStr]) presenceByPdg[dStr] = {};
        presenceByPdg[dStr][rowPdg] = true;
        if (dStr === todayStr) paidTodayByPdg[rowPdg] = true;
      } else if (rowName) {
        if (!presenceByName[dStr]) presenceByName[dStr] = {};
        presenceByName[dStr][rowName] = true;
        if (dStr === todayStr) paidTodayByName[rowName] = true;
      }
    }
  }

  var headerDates = recentDates.map(function(d) {
    var shortDate = Utilities.formatDate(d.dateObj, Session.getScriptTimeZone(), "dd/MM");
    return { date: shortDate, minggu: d.minggu, bulan: d.bulan };
  });

  var unpaidList = [];
  var rows = [];
  var warnings = [];
  var criticals = [];

  for (var key in tenantMap) {
    var tenant = tenantMap[key];
    var nameLow = tenant.name.toLowerCase();

    function wasPresentOn(dStr) {
      if (tenant.idPedagang && presenceByPdg[dStr] && presenceByPdg[dStr][tenant.idPedagang]) return true;
      if (presenceByName[dStr] && presenceByName[dStr][nameLow]) return true;
      return false;
    }

    var isPaidToday = Boolean(
      (tenant.idPedagang && paidTodayByPdg[tenant.idPedagang]) ||
      paidTodayByName[nameLow]
    );

    var totalDaysSinceJoin = 0;
    var totalPresentSinceJoin = 0;

    for (var k = 0; k < activeDates.length; k++) {
      var dObj = activeDates[k].dateObj;
      var dStr = activeDates[k].dateStr;
      if (tenant.joinDate && dObj < tenant.joinDate) break;
      totalDaysSinceJoin++;
      if (wasPresentOn(dStr)) totalPresentSinceJoin++;
    }

    var percentage = totalDaysSinceJoin > 0 ? (totalPresentSinceJoin / totalDaysSinceJoin) * 100 : 0;

    var totalFreq = 0;
    var statusPerDate = recentDates.map(function(d) {
      if (tenant.joinDate && d.dateObj < tenant.joinDate) return -1;
      var isPresent = wasPresentOn(d.dateStr) ? 1 : 0;
      if (isPresent) totalFreq++;
      return isPresent;
    });

    var consecutiveAbsence = 0;
    for (var k = 0; k < checkWindow.length; k++) {
      var dStr = checkWindow[k].dateStr;
      var dObj = checkWindow[k].dateObj;
      if (tenant.joinDate && dObj < tenant.joinDate) break;
      if (wasPresentOn(dStr)) break;
      consecutiveAbsence++;
    }

    var firstId = tenant.ids[0] || "-";

    if (consecutiveAbsence === 2) {
      warnings.push({ idPedagang: tenant.idPedagang, name: tenant.name, ids: tenant.ids.join(", "), days: consecutiveAbsence });
    } else if (consecutiveAbsence >= 3) {
      criticals.push({ idPedagang: tenant.idPedagang, name: tenant.name, ids: tenant.ids.join(", "), days: consecutiveAbsence, idRef: firstId });
    }

    if (!isPaidToday) {
      unpaidList.push({ id: tenant.ids.join(", "), idPedagang: tenant.idPedagang, name: tenant.name });
    }

    rows.push({
      idPedagang: tenant.idPedagang,
      name: tenant.name,
      ids: tenant.ids,
      jenis: tenant.jenis || "-",
      hasSurat: tenant.hasSurat,
      percentage: percentage,
      total: totalFreq,
      status: statusPerDate
    });
  }

  rows.sort(function(a, b) { return a.name.localeCompare(b.name); });

  return { dates: headerDates, rows: rows, unpaid: unpaidList, warnings: warnings, criticals: criticals };
}

function getKategoriList() {
  var ss = SpreadsheetApp.openById(SS_ID);
  ensureRelationalSchema(ss);
  var sheet = getSheet(ss, "MasterKategori", "MasterKategori");
  if (!sheet) return { pemasukan: ["Parkir", "Retribusi manual", "Lainnya"], pengeluaran: ["Kebersihan", "Konsumsi Panitia", "ATK", "Lainnya"] };
  var data = sheet.getDataRange().getValues();
  var pemasukan = [];
  var pengeluaran = [];
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] && data[i][0] !== "") pemasukan.push(data[i][0]);
    if (data[i][1] && data[i][1] !== "") pengeluaran.push(data[i][1]);
  }
  return { pemasukan: pemasukan, pengeluaran: pengeluaran };
}

function getDailyCategorySums(sheet, colDate, colCat, colNom, targetDateStr) {
  var sums = {};
  if (!sheet) return sums;
  var targetNorm = normalizeDateStr(targetDateStr);
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    var dStr = normalizeDateStr(data[i][colDate]);
    if (dStr && dStr === targetNorm) {
      var cat = data[i][colCat];
      var val = Number(data[i][colNom]) || 0;
      if (!sums[cat]) sums[cat] = 0;
      sums[cat] += val;
    }
  }
  return sums;
}

function getRecentTransactions(ss) {
  var list = [];
  var s1 = getSheet(ss, "Retribusi", "Trans_Retribusi");
  if (s1 && s1.getLastRow() > 1) {
    var startRow = Math.max(2, s1.getLastRow() - 9);
    var numRows = s1.getLastRow() - startRow + 1;
    var data = s1.getRange(startRow, 1, numRows, 7).getValues();
    data.forEach(function(r) {
      if (r[0] instanceof Date) {
        var total = (Number(r[4]) || 0) + (Number(r[5]) || 0);
        list.push({ timeObj: new Date(r[0]), time: Utilities.formatDate(r[0], Session.getScriptTimeZone(), "HH:mm"), type: 'IN', ket: 'Retribusi ' + r[2], nom: total });
      }
    });
  }
  var s2 = getSheet(ss, "TransMasuk", "Trans_Umum");
  if (s2 && s2.getLastRow() > 1) {
    var startRow = Math.max(2, s2.getLastRow() - 9);
    var numRows = s2.getLastRow() - startRow + 1;
    var data = s2.getRange(startRow, 1, numRows, 6).getValues();
    data.forEach(function(r) {
      if (r[0] instanceof Date) {
        list.push({ timeObj: new Date(r[0]), time: Utilities.formatDate(r[0], Session.getScriptTimeZone(), "HH:mm"), type: 'IN', ket: r[2] + (r[3] ? ' (' + r[3] + ')' : ''), nom: Number(r[4]) || 0 });
      }
    });
  }
  var s3 = getSheet(ss, "TransKeluar", "Trans_Operasional");
  if (s3 && s3.getLastRow() > 1) {
    var startRow = Math.max(2, s3.getLastRow() - 9);
    var numRows = s3.getLastRow() - startRow + 1;
    var data = s3.getRange(startRow, 1, numRows, 7).getValues();
    data.forEach(function(r) {
      if (r[0] instanceof Date) {
        if (r[2] !== "TUTUP_BUKU") {
          list.push({ timeObj: new Date(r[0]), time: Utilities.formatDate(r[0], Session.getScriptTimeZone(), "HH:mm"), type: 'OUT', ket: r[2] + (r[3] ? ' (' + r[3] + ')' : ''), nom: Number(r[4]) || 0 });
        }
      }
    });
  }
  list.sort(function(a, b) { return b.timeObj - a.timeObj; });
  return list.slice(0, 5).map(function(item) { return { time: item.time, type: item.type, ket: item.ket, nom: item.nom }; });
}

function getAdminTransactionHistory(dateStr) {
  var ss = SpreadsheetApp.openById(SS_ID);
  var list = [];
  var parts = dateStr.split("-");
  var targetDate = parts[2] + "/" + parts[1] + "/" + parts[0];

  var s1 = getSheet(ss, "Retribusi", "Trans_Retribusi");
  if (s1) {
    var data = s1.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] instanceof Date) {
        var d = Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "dd/MM/yyyy");
        if (d === targetDate) {
          list.push({
            id: data[i][1],
            time: Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "HH:mm"),
            sheet: 'Retribusi',
            type: 'IN',
            ket: data[i][2] + " - " + data[i][3],
            nom: (Number(data[i][4]) || 0) + (Number(data[i][5]) || 0),
            petugas: data[i][6]
          });
        }
      }
    }
  }

  var s2 = getSheet(ss, "TransMasuk", "Trans_Umum");
  if (s2) {
    var data = s2.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] instanceof Date) {
        var d = Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "dd/MM/yyyy");
        if (d === targetDate) {
          list.push({
            id: data[i][1],
            time: Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "HH:mm"),
            sheet: 'TransMasuk',
            type: 'IN',
            ket: data[i][2] + " (" + data[i][3] + ")",
            nom: Number(data[i][4]) || 0,
            petugas: data[i][5]
          });
        }
      }
    }
  }

  var s3 = getSheet(ss, "TransKeluar", "Trans_Operasional");
  if (s3) {
    var data = s3.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] instanceof Date) {
        var d = Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "dd/MM/yyyy");
        if (d === targetDate) {
          list.push({
            id: data[i][1],
            time: Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "HH:mm"),
            sheet: 'TransKeluar',
            type: 'OUT',
            ket: data[i][2] + " (" + data[i][3] + ")",
            nom: Number(data[i][4]) || 0,
            petugas: data[i][6]
          });
        }
      }
    }
  }
  list.sort(function(a, b) { return (b.time > a.time) ? 1 : -1; });
  return list;
}

function updateTransactionData(form) {
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    var sheet = getSheet(ss, form.sheetName, form.sheetName);
    if (!sheet) return "Sheet tidak ditemukan";
    var data = sheet.getDataRange().getValues();
    var foundRow = -1;
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][1]) === String(form.id)) {
        foundRow = i + 1;
        break;
      }
    }
    if (foundRow === -1) return "Data tidak ditemukan.";
    sheet.getRange(foundRow, 4).setValue(form.newKet);
    sheet.getRange(foundRow, 5).setValue(Number(form.newNominal));
    return "SUCCESS";
  } catch (e) {
    return "Error: " + e;
  }
}

function deleteTransactionData(form) {
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    var sheet = getSheet(ss, form.sheetName, form.sheetName);
    if (!sheet) return "Sheet tidak ditemukan";
    var data = sheet.getDataRange().getValues();
    var foundRow = -1;
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][1]) === String(form.id)) {
        foundRow = i + 1;
        break;
      }
    }
    if (foundRow === -1) return "Data tidak ditemukan.";
    sheet.deleteRow(foundRow);
    return "SUCCESS";
  } catch (e) {
    return "Error: " + e;
  }
}

function updateTenantName(idLapak, newName) {
  return replaceMerchantOnStall({
    targetLapakId: idLapak,
    scope: "SINGLE",
    replacementType: "NEW",
    vacateReason: "Diganti via cepat dari rekap absensi",
    newMerchant: { nama: newName, joinDate: new Date() }
  }).status;
}

function getPedagangContact(idLapak) {
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    var sheet = getSheet(ss, "StandDagang", "Master_Lapak");
    if (!sheet) return "-";
    var standIdPdgCol = getSheetColIdx(sheet, ["ID_Pedagang"], 12);
    var data = sheet.getDataRange().getValues();
    var pedagangById = buildMasterPedagangLookup(ss);
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(idLapak).trim()) {
        var idP = String(data[i][standIdPdgCol] || "").trim();
        if (idP && pedagangById[idP] && pedagangById[idP].wa && pedagangById[idP].wa !== "-") {
          return pedagangById[idP].wa;
        }
        var wa = data[i][10];
        return wa ? String(wa) : "-";
      }
    }
  } catch (e) {}
  return "-";
}

/**
 * Menyimpan penuh seluruh kolom profil pedagang (StandDagang + MasterPedagang)
 * baik untuk lapak baru maupun mengedit pedagang yang sudah ada.
 */
function updateMerchantData(form) {
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    ensureRelationalSchema(ss);

    var sheetStand = getSheet(ss, "StandDagang", "Master_Lapak");
    var sheetMaster = getSheet(ss, "MasterPedagang", "MasterPedagang");
    if (!sheetStand || !sheetMaster) return "Sheet tidak ditemukan";

    var standIdPdgCol = getSheetColIdx(sheetStand, ["ID_Pedagang"], 12);
    var mCols = getMasterPedagangColMap(sheetMaster);

    var data = sheetStand.getDataRange().getValues();
    var foundRow = -1;
    var currentPedagangId = "";

    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === String(form.id).trim()) {
        foundRow = i + 1;
        currentPedagangId = String(data[i][standIdPdgCol] || "").trim();
        break;
      }
    }

    var joinObj = parseDateSafe(form.joinDate) || new Date();
    var profile = {
      nama: String(form.nama || "").trim(),
      warga: form.warga || "Pedagang Pasar",
      kategori: form.kategori || "Kuliner",
      jenis: form.jenis || "Stand Dagang",
      surat: Boolean(form.surat),
      joinDate: joinObj,
      wa: form.wa || "-",
      retribusi: Number(form.retribusi) || 10000,
      listrik: Number(form.listrik) || 0
    };

    if (!currentPedagangId) {
      currentPedagangId = nextPedagangId(sheetMaster, joinObj);
      var newMRow = sheetMaster.getLastRow() + 1;
      sheetMaster.getRange(newMRow, mCols.idPedagang + 1).setValue(currentPedagangId);
      sheetMaster.getRange(newMRow, mCols.status + 1).setValue("Aktif");
      sheetMaster.getRange(newMRow, mCols.nama + 1).setValue(profile.nama);
      sheetMaster.getRange(newMRow, mCols.warga + 1).setValue(profile.warga);
      sheetMaster.getRange(newMRow, mCols.wa + 1).setValue(profile.wa);
      sheetMaster.getRange(newMRow, mCols.kategori + 1).setValue(profile.kategori);
      sheetMaster.getRange(newMRow, mCols.catatan + 1).setValue("");
      sheetMaster.getRange(newMRow, mCols.daftarLapak + 1).setValue(String(form.id).trim());
      sheetMaster.getRange(newMRow, mCols.detailJenis + 1).setValue(profile.jenis);
      sheetMaster.getRange(newMRow, mCols.surat + 1).setValue(profile.surat);
      sheetMaster.getRange(newMRow, mCols.tanggalGabung + 1).setValue(joinObj);
      sheetMaster.getRange(newMRow, mCols.tanggalKeluar + 1).setValue("");
    } else {
      var mData = sheetMaster.getDataRange().getValues();
      for (var r = 1; r < mData.length; r++) {
        if (String(mData[r][mCols.idPedagang] || "").trim() === currentPedagangId) {
          var mr = r + 1;
          sheetMaster.getRange(mr, mCols.status + 1).setValue("Aktif");
          sheetMaster.getRange(mr, mCols.nama + 1).setValue(profile.nama);
          sheetMaster.getRange(mr, mCols.warga + 1).setValue(profile.warga);
          sheetMaster.getRange(mr, mCols.wa + 1).setValue(profile.wa);
          sheetMaster.getRange(mr, mCols.kategori + 1).setValue(profile.kategori);
          sheetMaster.getRange(mr, mCols.detailJenis + 1).setValue(profile.jenis);
          sheetMaster.getRange(mr, mCols.surat + 1).setValue(profile.surat);
          sheetMaster.getRange(mr, mCols.tanggalGabung + 1).setValue(joinObj);
          sheetMaster.getRange(mr, mCols.tanggalKeluar + 1).setValue("");
          break;
        }
      }
    }

    if (foundRow === -1) {
      var newStandRow = sheetStand.getLastRow() + 1;
      sheetStand.getRange(newStandRow, 1).setValue(String(form.id).trim());
      sheetStand.getRange(newStandRow, 6).setValue(profile.retribusi);
      sheetStand.getRange(newStandRow, 7).setValue(profile.listrik);
      writeStandMerchantFields(sheetStand, newStandRow, currentPedagangId, profile);
    } else {
      // Perbarui tarif pada lapak ini & sinkronkan profil pedagang ke semua lapak yang terikat ID_Pedagang sama
      sheetStand.getRange(foundRow, 6).setValue(profile.retribusi);
      sheetStand.getRange(foundRow, 7).setValue(profile.listrik);
      writeStandMerchantFields(sheetStand, foundRow, currentPedagangId, {
        nama: profile.nama,
        warga: profile.warga,
        kategori: profile.kategori,
        jenis: profile.jenis,
        surat: profile.surat,
        joinDate: profile.joinDate,
        wa: profile.wa
      });

      for (var j = 1; j < data.length; j++) {
        if (j + 1 !== foundRow && String(data[j][standIdPdgCol] || "").trim() === currentPedagangId) {
          writeStandMerchantFields(sheetStand, j + 1, currentPedagangId, {
            nama: profile.nama,
            warga: profile.warga,
            kategori: profile.kategori,
            jenis: profile.jenis,
            surat: profile.surat,
            joinDate: profile.joinDate,
            wa: profile.wa
          });
        }
      }
    }

    reconcilePedagangStatus(ss, currentPedagangId);
    return "SUCCESS";
  } catch (e) {
    return "Error: " + e;
  }
}
