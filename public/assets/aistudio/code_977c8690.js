/**
 * BACKEND - GOOGLE APPS SCRIPT
 * Aplikasi: Keuangan Pasar UMKM - DKM Al Ikhlas Top Putra
 * Dev: Dzulfikri A, S.Pd
 */

var SS_ID = SpreadsheetApp.getActiveSpreadsheet().getId();

function doGet() {
  var template = HtmlService.createTemplateFromFile('index');
  return template.evaluate()
      .setTitle('Aplikasi Pasar UMKM')
      .setSandboxMode(HtmlService.SandboxMode.IFRAME)
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// --- NEW HELPER: INCLUDE FUNCTION FOR TEMPLATES ---
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// NOTE: Fungsi getInitialData dipecah agar Frontend bisa memanggil satu per satu untuk progress bar
function getInitialData(username) {
  return {
    statusPasar: cekStatusPasar(username),
    dashboard: getDashboardData(),
    masterData: getAllMasterData(),
    kategori: getKategoriList()
  };
}

// --- NEW FUNCTION: GET ALL MASTER DATA (OPTIMIZED WITH ROLLING WINDOW & UNIQUE DAILY HISTORY) ---
function getAllMasterData() {
  var ss = SpreadsheetApp.openById(SS_ID);
  var dateMeta = getDateMetadata();
  
  // 1. SETUP WAKTU & FILTER (Rolling Window)
  var today = new Date();
  var todayStr = Utilities.formatDate(today, Session.getScriptTimeZone(), "dd/MM/yyyy");
  
  // Cutoff Date: 30 Hari yang lalu
  var cutoffDate = new Date();
  cutoffDate.setDate(today.getDate() - 30);
  var cutoffTime = cutoffDate.getTime(); 

  // 2. DATA LAPAK & GROUPING
  var sheetLapak = ss.getSheetByName("StandDagang");
  var dataLapak = sheetLapak ? sheetLapak.getDataRange().getValues() : [];
  
  var lapakMap = {};
  var groupMap = {}; 

  for (var i = 1; i < dataLapak.length; i++) {
    var id = String(dataLapak[i][0]);
    var nama = dataLapak[i][1];
    var jenis = dataLapak[i][2];
    var status = dataLapak[i][3];
    var groupID = String(dataLapak[i][4]);
    
    // Tarif Khusus
    var tarifRetribusi = Number(dataLapak[i][5]) || 0; // Kolom F
    var tarifListrik = Number(dataLapak[i][6]) || 0;   // Kolom G
    var joinDateRaw = dataLapak[i][7]; // Kolom H (Join Date)
    
    // INSTRUKSI 1: Sumber Data Baru
    var categoryRaw = dataLapak[i][8]; // Kolom I (Kategori Pedagang)
    var suratRaw = dataLapak[i][9];    // Kolom J (Surat Perjanjian)
    // INSTRUKSI TAMBAHAN: Kolom L (Index 11) untuk Kategori Dagangan (Chart)
    var kategoriDaganganRaw = dataLapak[i][11];

    // Kolom K (No WA) tidak ditarik disini, tapi on-demand via getPedagangContact
    
    // Logic Join Date Label (M5-Nov25)
    var joinDateLabel = "-";
    if (joinDateRaw instanceof Date) {
        var dStr = Utilities.formatDate(joinDateRaw, Session.getScriptTimeZone(), "dd/MM/yyyy");
        var meta = dateMeta[dStr];
        if (meta) {
           // Format: M{Minggu}-{Bulan3Huruf}{Tahun2Digit}
           var yearShort = Utilities.formatDate(joinDateRaw, Session.getScriptTimeZone(), "yy");
           var monthShort = String(meta.bulan).substring(0, 3); 
           joinDateLabel = "M" + meta.minggu + "-" + monthShort + yearShort;
        } else {
           // Fallback jika tanggal tidak ada di HariAktif
           joinDateLabel = Utilities.formatDate(joinDateRaw, Session.getScriptTimeZone(), "dd MMM yy");
        }
    }
    
    // Logic Kategori Warga (Ambil Raw)
    var labelWarga = categoryRaw ? String(categoryRaw) : "-";
    
    // Logic Surat (Boolean Check)
    var hasSurat = (suratRaw === true || String(suratRaw).toUpperCase() === "TRUE");

    // Logic Kategori Dagangan Chart
    var labelKategori = kategoriDaganganRaw ? String(kategoriDaganganRaw) : "-";

    if (id) {
      lapakMap[id] = {
        id: id,
        nama: nama,
        jenis: jenis,
        status: status,
        groupID: groupID,
        tarifRetribusi: tarifRetribusi, 
        tarifListrik: tarifListrik,
        // Format ISO untuk kemudahan parsing di frontend
        joinDate: (joinDateRaw instanceof Date) ? Utilities.formatDate(joinDateRaw, Session.getScriptTimeZone(), "yyyy-MM-dd") : null,
        
        // Data Baru Disimpan di Object Master
        joinDateLabel: joinDateLabel, // Pre-formatted label
        warga: labelWarga,
        hasSurat: hasSurat, // Boolean
        kategori: labelKategori, // Untuk Chart
        
        linkedLapak: [id], 
        history: [] 
      };

      if (groupID && groupID !== "") {
        if (!groupMap[groupID]) groupMap[groupID] = [];
        groupMap[groupID].push(id);
      }
    }
  }

  // Assign Linked Lapak
  for (var key in lapakMap) {
    var gID = lapakMap[key].groupID;
    if (gID && groupMap[gID]) {
      lapakMap[key].linkedLapak = groupMap[gID];
    }
  }

  // 3. STATUS BAYAR & HISTORY
  var sheetRet = ss.getSheetByName("Retribusi");
  var paidMap = {}; 
  var historyCounter = {}; 
  var historyDates = {}; 

  if (sheetRet) {
    var dataRet = sheetRet.getDataRange().getValues();
    
    for (var j = dataRet.length - 1; j >= 1; j--) {
      var rowDate = dataRet[j][0];
      var rowID = String(dataRet[j][2]);

      if (rowDate instanceof Date && lapakMap[rowID]) {
        var rowTime = rowDate.getTime();
        var tglStr = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "dd/MM/yyyy");
        
        if (tglStr === todayStr) {
          paidMap[rowID] = true;
        }

        if (rowTime >= cutoffTime) {
           if (!historyDates[rowID]) historyDates[rowID] = {};

           if (!historyDates[rowID][tglStr]) {
               historyDates[rowID][tglStr] = true; 
               
               var tglShort = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "dd/MM");
               if (!historyCounter[rowID]) historyCounter[rowID] = 0;
               
               if (historyCounter[rowID] < 4) {
                 var meta = dateMeta[tglStr] || { minggu: '-', bulan: '-' };
                 lapakMap[rowID].history.push({
                   tgl: tglShort,
                   minggu: meta.minggu,
                   bulan: meta.bulan,
                   status: 1
                 });
                 historyCounter[rowID]++;
               }
           }
        }
      }
    }
  }

  for (var k in lapakMap) {
    while (lapakMap[k].history.length < 4) {
      lapakMap[k].history.push({ tgl: "-", minggu: "", bulan: "", status: 0 });
    }
  }

  return {
    lapak: lapakMap,
    paid: paidMap
  };
}

// --- HELPER BARU: AMBIL METADATA TANGGAL ---
function getDateMetadata() {
  var ss = SpreadsheetApp.openById(SS_ID);
  var sheet = ss.getSheetByName("HariAktif");
  var map = {};
  if(!sheet) return map;
  
  var data = sheet.getDataRange().getValues();
  for(var i=1; i<data.length; i++) {
    var d = data[i][0];
    if(d instanceof Date) {
       var key = Utilities.formatDate(d, Session.getScriptTimeZone(), "dd/MM/yyyy");
       map[key] = { 
         minggu: data[i][1], 
         bulan: data[i][2]
       };
    }
  }
  return map;
}

function cekStatusPasar(username) {
  var ss = SpreadsheetApp.openById(SS_ID);
  
  if (username) {
    var sheetPetugas = ss.getSheetByName("Petugas");
    if (sheetPetugas) {
      var dataPetugas = sheetPetugas.getDataRange().getValues();
      for (var i = 1; i < dataPetugas.length; i++) {
        var dbUser = dataPetugas[i][0]; 
        var dbRole = dataPetugas[i][3]; 
        if (String(dbUser) == String(username) && dbRole == "Admin") {
          return { isOpen: true, message: "Mode Admin (Bypass Jadwal)" };
        }
      }
    }
  }

  var sheet = ss.getSheetByName("HariAktif");
  if (!sheet) return { isOpen: false, message: "Sheet 'HariAktif' Hilang!" };
  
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

function processLogin(loginInput, password) {
  var sheet = SpreadsheetApp.openById(SS_ID).getSheetByName("Petugas");
  if (!sheet) return { status: "ERROR", message: "Sheet 'Petugas' tidak ditemukan" };
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    var dbUser = data[i][0]; 
    var dbPass = data[i][1]; 
    var dbName = data[i][2]; 
    var dbRole = data[i][3]; 
    
    if (String(dbName).trim() == String(loginInput).trim() && String(dbPass) == String(password)) {
      return { 
        status: "SUCCESS", 
        nama: dbName, 
        username: dbUser, 
        role: dbRole,
        isAdmin: (dbRole === "Admin") 
      };
    }
  }
  return { status: "FAILED" };
}

function getDashboardData() {
  var ss = SpreadsheetApp.openById(SS_ID);
  var today = new Date();
  var dateStr = Utilities.formatDate(today, Session.getScriptTimeZone(), "dd/MM/yyyy");
  
  var retribusiSheet = ss.getSheetByName("Retribusi");
  var retribusiData = retribusiSheet ? retribusiSheet.getDataRange().getValues() : [];
  var totalRetribusiPokok = 0;
  var totalListrik = 0;
  var uniqueLapakToday = {}; 
  
  for(var i=1; i<retribusiData.length; i++) {
    var rowDate = retribusiData[i][0];
    if(rowDate instanceof Date) {
       var dStr = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "dd/MM/yyyy");
       if(dStr === dateStr) {
         var idLapak = String(retribusiData[i][2]);
         
         // ANTISIPASI DOUBLE DATA: Hanya hitung jika belum ada di list hari ini
         if(!uniqueLapakToday[idLapak]) {
             totalRetribusiPokok += Number(retribusiData[i][4]) || 0; 
             totalListrik += Number(retribusiData[i][5]) || 0; 
             uniqueLapakToday[idLapak] = true;
         }
       }
    }
  }
  var totalRetribusiAll = totalRetribusiPokok + totalListrik;
  var countLapakBayar = Object.keys(uniqueLapakToday).length; 

  var masukSheet = ss.getSheetByName("TransMasuk");
  var detailMasuk = getDailyCategorySums(masukSheet, 0, 2, 4, dateStr); 
  var totalMasukLain = 0;
  for (var cat in detailMasuk) { totalMasukLain += detailMasuk[cat]; }

  var keluarSheet = ss.getSheetByName("TransKeluar");
  var totalKeluarOperasional = 0;
  var totalSetoran = 0; 
  var listKeluarItems = [];
  var detailKeluar = {};
  
  if(keluarSheet) {
    var dataKeluar = keluarSheet.getDataRange().getValues();
    for(var i=1; i<dataKeluar.length; i++) {
      var rowDate = dataKeluar[i][0];
      if(rowDate instanceof Date) {
         var dStr = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "dd/MM/yyyy");
         if(dStr === dateStr) {
           var k = dataKeluar[i][2]; 
           var itm = dataKeluar[i][3]; 
           var v = Number(dataKeluar[i][4]) || 0; 
           
           if (k === "TUTUP_BUKU") {
             totalSetoran += v;
           } else {
             totalKeluarOperasional += v;
             if(!detailKeluar[k]) detailKeluar[k] = 0;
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

function getDaftarIDLapak() {
  var ss = SpreadsheetApp.openById(SS_ID);
  var sheet = ss.getSheetByName("StandDagang");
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
  var sheet = ss.getSheetByName("Petugas");
  if (!sheet) return [];
  var data = sheet.getDataRange().getValues();
  var list = [];
  for (var i = 1; i < data.length; i++) {
    var nama = data[i][2]; 
    if (nama) list.push(nama);
  }
  return list;
}

// MODIFIED: Menggunakan tanggal dari form.tanggalInput jika ada
function simpanRetribusi(form) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return { status: "FAILED", message: "Server sibuk, coba lagi." }; }

  try {
    var status = cekStatusPasar(form.username); 
    if (!status.isOpen) return { status: "FAILED", message: "Pasar Tutup" };

    var sheet = SpreadsheetApp.openById(SS_ID).getSheetByName("Retribusi");
    
    // --- TENTUKAN TANGGAL TRANSAKSI ---
    var transDate = new Date(); // Default hari ini
    if (form.tanggalInput) {
        // Parsing form.tanggalInput (format YYYY-MM-DD dari HTML date input)
        var parts = form.tanggalInput.split('-');
        // Note: Bulan di JS Date mulai dari 0
        transDate = new Date(parts[0], parts[1] - 1, parts[2]);
        
        // Tambahkan jam sekarang agar tidak 00:00 (berguna untuk sort order)
        var now = new Date();
        transDate.setHours(now.getHours(), now.getMinutes(), now.getSeconds());

        // Validasi: Cegah tanggal masa depan (Optional)
        if (transDate > now) {
             return { status: "FAILED", message: "Gagal: Tanggal tidak boleh lebih dari hari ini." };
        }
    }
    
    // Format tanggal untuk validasi duplikat
    var transDateStr = Utilities.formatDate(transDate, Session.getScriptTimeZone(), "dd/MM/yyyy");
    
    // 2. Ambil data untuk pengecekan
    var dataCek = sheet.getDataRange().getValues();
    
    // Normalisasi Linked Lapak (Jaga-jaga jika form.linkedLapak undefined)
    var lapakList = form.linkedLapak || [form.idLapak]; 

    // 3. Loop Cek Duplikat dari Bawah
    for (var i = dataCek.length - 1; i >= 1; i--) { 
       var rowDate = dataCek[i][0];
       var rowID = String(dataCek[i][2]);
       
       if (rowDate instanceof Date) {
          var rowDateStr = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "dd/MM/yyyy");
          // Jika Tanggal SAMA dan ID Lapak ada di daftar yang sedang diproses
          if (rowDateStr === transDateStr && lapakList.includes(rowID)) {
              // Batalkan proses, return failed
              return { status: "FAILED", message: "Gagal: Lapak " + rowID + " sudah tercatat bayar pada tanggal " + transDateStr };
          }
       }
    }
    // -----------------------------------------------------

    var jumlahLapak = lapakList.length;
    var retribusiPerLapak = (Number(form.retribusi) || 0) / jumlahLapak;
    var listrikPerLapak = (Number(form.listrik) || 0) / jumlahLapak;

    lapakList.forEach(function(currentID) {
      var idTrans = "RET-" + Math.floor(Math.random() * 100000);
      sheet.appendRow([
        transDate, // GUNAKAN TANGGAL HASIL LOGIKA DI ATAS
        idTrans,
        currentID,        
        form.namaPenyewa,
        retribusiPerLapak,
        listrikPerLapak,
        form.petugas
      ]);
      updatePenyewaLapak(currentID, form.namaPenyewa);
    });
    return { status: "SUCCESS" };
  } catch (e) {
    return { status: "FAILED", message: "Gagal menyimpan: " + e };
  } finally {
    lock.releaseLock();
  }
}

function simpanTransMasuk(form) {
  var status = cekStatusPasar(form.username); 
  if (!status.isOpen) return { status: "FAILED", message: "Pasar Tutup" };

  try {
    var sheet = SpreadsheetApp.openById(SS_ID).getSheetByName("TransMasuk");
    var idTrans = "IN-" + Math.floor(Math.random() * 100000);
    sheet.appendRow([ new Date(), idTrans, form.kategori, form.ket, form.nominal, form.petugas ]);
    return { status: "SUCCESS" };
  } catch (e) {
    return { status: "FAILED", message: "Gagal menyimpan: " + e };
  }
}

function simpanTransKeluar(form) {
  var status = cekStatusPasar(form.username); 
  if (!status.isOpen) return { status: "FAILED", message: "Pasar Tutup" };

  try {
    var sheet = SpreadsheetApp.openById(SS_ID).getSheetByName("TransKeluar");
    var idTrans = "OUT-" + Math.floor(Math.random() * 100000);
    var linkFoto = "-"; 
    sheet.appendRow([ new Date(), idTrans, form.kategori, form.ket, form.nominal, linkFoto, form.petugas ]);
    return { status: "SUCCESS" };
  } catch (e) {
    return { status: "FAILED", message: "Gagal menyimpan: " + e };
  }
}

function updatePenyewaLapak(id, nama) {
  var sheet = SpreadsheetApp.openById(SS_ID).getSheetByName("StandDagang");
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] == id) {
      sheet.getRange(i + 1, 2).setValue(nama); 
      sheet.getRange(i + 1, 4).setValue("Aktif"); 
      break;
    }
  }
}

function prosesTutupBuku(dataRekap, petugas, username) {
  var status = cekStatusPasar(username); 
  if (!status.isOpen) throw new Error("PASAR TUTUP: " + status.message);

  try {
    var sheet = SpreadsheetApp.openById(SS_ID).getSheetByName("RekapHarian");
    var today = new Date();
    sheet.appendRow([today, dataRekap.masuk, dataRekap.keluar, dataRekap.saldo, dataRekap.saldo * 0.5, dataRekap.saldo * 0.5, Utilities.formatDate(today, Session.getScriptTimeZone(), "HH:mm"), petugas]);

    if (dataRekap.saldo > 0) {
      var sheetKeluar = SpreadsheetApp.openById(SS_ID).getSheetByName("TransKeluar");
      var idTrans = "SETOR-" + Math.floor(Math.random() * 100000);
      var tglStr = Utilities.formatDate(today, Session.getScriptTimeZone(), "dd/MM/yyyy");
      sheetKeluar.appendRow([new Date(), idTrans, "TUTUP_BUKU", "Setoran Harian (" + tglStr + ")", dataRekap.saldo, "-", petugas]);
    }
    return "Tutup Buku Berhasil! Saldo telah disetor.";
  } catch (e) {
    throw new Error("Gagal Tutup Buku: " + e);
  }
}

// --- FUNGSI SINKRONISASI DATA PEDAGANG (Dipanggil saat #viewAbsensi) ---
function syncPedagangData() {
  var ss = SpreadsheetApp.openById(SS_ID);

  // 1. Ambil Data dari StandDagang (Sheet Sumber)
  // Kolom A: ID Lapak (Index 0)
  // Kolom B: Nama Pedagang (Index 1)
  var sheetStand = ss.getSheetByName("StandDagang");
  var standMap = {}; 

  if (sheetStand) {
    var dataStand = sheetStand.getDataRange().getValues();
    for (var i = 1; i < dataStand.length; i++) {
      var sID = String(dataStand[i][0]);
      var sNama = String(dataStand[i][1]).trim();
      
      if (sNama && sID) {
        if (!standMap[sNama]) {
          standMap[sNama] = [];
        }
        // Hindari duplikasi ID jika ada
        if (standMap[sNama].indexOf(sID) === -1) {
            standMap[sNama].push(sID);
        }
      }
    }
  }

  // 2. Sinkronisasi ke MasterPedagang (Sheet Target)
  // Kolom B: Status (Index 1) -> Set "Aktif"
  // Kolom C: Nama Pedagang (Index 2) -> Kunci Pencocokan
  // Kolom H: ID_Lapak (Index 7) -> Set ID (joined by comma)
  var sheetMaster = ss.getSheetByName("MasterPedagang");
  if (sheetMaster) {
    var dataMaster = sheetMaster.getDataRange().getValues();
    
    for (var i = 1; i < dataMaster.length; i++) {
      var mNama = String(dataMaster[i][2]).trim(); // Kolom C (Index 2)
      
      if (mNama && standMap[mNama]) {
        var currentStatus = dataMaster[i][1];
        var currentIDs = String(dataMaster[i][7]);
        
        var newIDs = standMap[mNama].join(", ");
        
        // Update Status jadi "Aktif" jika belum
        if (currentStatus !== "Aktif") {
          sheetMaster.getRange(i + 1, 2).setValue("Aktif");
        }
        
        // Update ID Lapak
        if (currentIDs !== newIDs) {
          sheetMaster.getRange(i + 1, 8).setValue(newIDs);
        }
      }
    }
  }
}

function getAttendanceReport() {
  // PANGGIL SINKRONISASI DATA SEBELUM MEMUAT LAPORAN
  try {
    syncPedagangData();
  } catch (e) {
    console.error("Sync Error: " + e); // Fail silently agar laporan tetap jalan
  }

  var ss = SpreadsheetApp.openById(SS_ID);
  var sheetHari = ss.getSheetByName("HariAktif");
  
  // 1. TENTUKAN BATAS WAKTU (HARI INI)
  var today = new Date(); 
  today.setHours(23, 59, 59, 999); 

  var activeDates = []; 
  if (sheetHari) {
    var dataHari = sheetHari.getDataRange().getValues();
    for (var h = 1; h < dataHari.length; h++) {
      var rowDate = dataHari[h][0];

      // --- PERBAIKAN: HANDLING FORMAT TANGGAL ROBUST (D/M/YYYY) ---
      // Jika Google Sheet membacanya sebagai text "4/1/2026", kita paksa parsing manual
      if (typeof rowDate === 'string' && rowDate.includes('/')) {
         var parts = rowDate.split('/'); 
         // Asumsi format Indonesia: dd/mm/yyyy
         // parts[0] = tanggal, parts[1] = bulan, parts[2] = tahun
         if (parts.length === 3) {
            // Note: Bulan di Javascript dimulai dari 0 (Januari = 0)
            rowDate = new Date(parts[2], parts[1] - 1, parts[0]);
         }
      }
      
      // Cek apakah valid Date object dan tidak di masa depan
      if (rowDate instanceof Date && !isNaN(rowDate) && rowDate <= today) {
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

  var sheetLapak = ss.getSheetByName("StandDagang");
  var dataLapak = sheetLapak ? sheetLapak.getDataRange().getValues() : [];
  
  var tenantMap = {}; 
  for (var i = 1; i < dataLapak.length; i++) {
    var id = dataLapak[i][0];
    var nama = dataLapak[i][1];
    var joinDateRaw = dataLapak[i][7]; 
    // INSTRUKSI 6: Ambil Jenis Dagangan (Kolom C / Index 2)
    var jenisDagangan = dataLapak[i][2];
    // NEW: Ambil Status Surat (Kolom J / Index 9) -- Added for Absensi Icon
    var suratRaw = dataLapak[i][9];

    if (id && nama) {
      var cleanName = String(nama).trim();
      if (!tenantMap[cleanName]) {
        tenantMap[cleanName] = { 
            name: cleanName, 
            ids: [],
            joinDate: null,
            jenis: jenisDagangan, // Simpan jenis
            hasSurat: (suratRaw === true || String(suratRaw).toUpperCase() === "TRUE") // Simpan status surat
        };
      }
      if (joinDateRaw instanceof Date) {
          if (!tenantMap[cleanName].joinDate || joinDateRaw < tenantMap[cleanName].joinDate) {
              tenantMap[cleanName].joinDate = joinDateRaw;
          }
      }
      tenantMap[cleanName].ids.push(id);
    }
  }

  var sheetRet = ss.getSheetByName("Retribusi");
  var dataRet = sheetRet ? sheetRet.getDataRange().getValues() : [];
  var presenceMap = {}; 
  var paidTodayMap = {}; 
  var todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy");

  for (var i = 1; i < dataRet.length; i++) {
    var rowDate = dataRet[i][0];
    var rowName = String(dataRet[i][3]).trim(); 
    
    if (rowDate instanceof Date && rowName) {
      var dStr = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "dd/MM/yyyy");
      if (!presenceMap[dStr]) presenceMap[dStr] = {};
      presenceMap[dStr][rowName] = true;

      if (dStr == todayStr) {
        paidTodayMap[rowName] = true;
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

  for (var keyName in tenantMap) {
    var tenant = tenantMap[keyName];
    
    // --- INSTRUKSI 4: Hitung Persentase Kehadiran Sejak Bergabung ---
    var totalDaysSinceJoin = 0;
    var totalPresentSinceJoin = 0;

    // Iterasi semua activeDates (HariAktif)
    for (var k = 0; k < activeDates.length; k++) {
        var dObj = activeDates[k].dateObj;
        var dStr = activeDates[k].dateStr;

        // Jika tanggal HariAktif ini sebelum Join Date, skip (berhenti iterasi karena sudah sorted desc)
        if (tenant.joinDate && dObj < tenant.joinDate) {
            break; 
        }

        totalDaysSinceJoin++;
        if (presenceMap[dStr] && presenceMap[dStr][tenant.name]) {
            totalPresentSinceJoin++;
        }
    }
    
    var percentage = 0;
    if (totalDaysSinceJoin > 0) {
        percentage = (totalPresentSinceJoin / totalDaysSinceJoin) * 100;
    }
    // ----------------------------------------------------------------

    var totalFreq = 0;
    var statusPerDate = recentDates.map(function(d) {
      if (tenant.joinDate && d.dateObj < tenant.joinDate) {
          return -1; 
      }
      var isPresent = (presenceMap[d.dateStr] && presenceMap[d.dateStr][tenant.name]) ? 1 : 0;
      if (isPresent) totalFreq++;
      return isPresent;
    });

    var consecutiveAbsence = 0;
    for (var k = 0; k < checkWindow.length; k++) {
      var dStr = checkWindow[k].dateStr;
      var dObj = checkWindow[k].dateObj;
      if (tenant.joinDate && dObj < tenant.joinDate) { break; }
      if (presenceMap[dStr] && presenceMap[dStr][tenant.name]) { break; } else { consecutiveAbsence++; }
    }

    var firstId = tenant.ids[0] || "-"; 
    
    if (consecutiveAbsence === 2) {
      warnings.push({ name: tenant.name, ids: tenant.ids.join(", "), days: consecutiveAbsence });
    } else if (consecutiveAbsence >= 3) {
      criticals.push({ name: tenant.name, ids: tenant.ids.join(", "), days: consecutiveAbsence, idRef: firstId });
    }

    if (!paidTodayMap[tenant.name]) {
      unpaidList.push({ id: tenant.ids.join(", "), name: tenant.name });
    }

    rows.push({
      name: tenant.name,
      ids: tenant.ids, 
      jenis: tenant.jenis || "-", // Pass Jenis Dagangan
      hasSurat: tenant.hasSurat, // Pass Status Surat
      percentage: percentage, // Pass Persentase
      total: totalFreq,
      status: statusPerDate
    });
  }
  rows.sort(function(a, b) { return a.name.localeCompare(b.name); });

  return { dates: headerDates, rows: rows, unpaid: unpaidList, warnings: warnings, criticals: criticals };
}

function getKategoriList() {
  var ss = SpreadsheetApp.openById(SS_ID);
  var sheet = ss.getSheetByName("MasterKategori");
  if (!sheet) return { pemasukan: [], pengeluaran: [] };
  var data = sheet.getDataRange().getValues();
  var pemasukan = []; var pengeluaran = [];
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] && data[i][0] !== "") pemasukan.push(data[i][0]);
    if (data[i][1] && data[i][1] !== "") pengeluaran.push(data[i][1]);
  }
  return { pemasukan: pemasukan, pengeluaran: pengeluaran };
}

function getDailyCategorySums(sheet, colDate, colCat, colNom, targetDateStr) {
  var sums = {};
  if(!sheet) return sums;
  var data = sheet.getDataRange().getValues();
  for(var i=1; i<data.length; i++) {
    var rowDate = data[i][colDate];
    if(rowDate instanceof Date) {
       var dStr = Utilities.formatDate(rowDate, Session.getScriptTimeZone(), "dd/MM/yyyy");
       if(dStr === targetDateStr) {
         var cat = data[i][colCat];
         var val = Number(data[i][colNom]) || 0;
         if(!sums[cat]) sums[cat] = 0;
         sums[cat] += val;
       }
    }
  }
  return sums;
}

function getRecentTransactions(ss) {
  var list = [];
  var s1 = ss.getSheetByName("Retribusi");
  if(s1 && s1.getLastRow() > 1) {
    var startRow = Math.max(2, s1.getLastRow() - 9);
    var numRows = s1.getLastRow() - startRow + 1;
    var data = s1.getRange(startRow, 1, numRows, 7).getValues();
    data.forEach(r => {
      var total = (Number(r[4])||0) + (Number(r[5])||0);
      list.push({ timeObj: new Date(r[0]), time: Utilities.formatDate(r[0], Session.getScriptTimeZone(), "HH:mm"), type: 'IN', ket: 'Retribusi ' + r[2], nom: total });
    });
  }
  var s2 = ss.getSheetByName("TransMasuk");
  if(s2 && s2.getLastRow() > 1) {
    var startRow = Math.max(2, s2.getLastRow() - 9);
    var numRows = s2.getLastRow() - startRow + 1;
    var data = s2.getRange(startRow, 1, numRows, 6).getValues();
    data.forEach(r => {
      list.push({ timeObj: new Date(r[0]), time: Utilities.formatDate(r[0], Session.getScriptTimeZone(), "HH:mm"), type: 'IN', ket: r[2] + (r[3] ? ' ('+r[3]+')' : ''), nom: Number(r[4]) });
    });
  }
  var s3 = ss.getSheetByName("TransKeluar");
  if(s3 && s3.getLastRow() > 1) {
    var startRow = Math.max(2, s3.getLastRow() - 9);
    var numRows = s3.getLastRow() - startRow + 1;
    var data = s3.getRange(startRow, 1, numRows, 7).getValues();
    data.forEach(r => {
      if (r[2] !== "TUTUP_BUKU") {
        list.push({ timeObj: new Date(r[0]), time: Utilities.formatDate(r[0], Session.getScriptTimeZone(), "HH:mm"), type: 'OUT', ket: r[2] + (r[3] ? ' ('+r[3]+')' : ''), nom: Number(r[4]) });
      }
    });
  }
  list.sort(function(a, b) { return b.timeObj - a.timeObj; });
  return list.slice(0, 5).map(item => { return { time: item.time, type: item.type, ket: item.ket, nom: item.nom }; });
}

function getAdminTransactionHistory(dateStr) {
  var ss = SpreadsheetApp.openById(SS_ID);
  var list = [];
  var parts = dateStr.split("-");
  var targetDate = parts[2] + "/" + parts[1] + "/" + parts[0];

  var s1 = ss.getSheetByName("Retribusi");
  if(s1) {
    var data = s1.getDataRange().getValues();
    for(var i=1; i<data.length; i++) {
      if(data[i][0] instanceof Date) {
        var d = Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "dd/MM/yyyy");
        if(d === targetDate) {
           list.push({
             id: data[i][1], 
             time: Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "HH:mm"),
             sheet: 'Retribusi',
             type: 'IN',
             ket: data[i][2] + " - " + data[i][3], 
             nom: (Number(data[i][4]) || 0) + (Number(data[i][5]) || 0), 
             raw_nom_1: Number(data[i][4]) || 0, 
             raw_nom_2: Number(data[i][5]) || 0, 
             petugas: data[i][6]
           });
        }
      }
    }
  }

  var s2 = ss.getSheetByName("TransMasuk");
  if(s2) {
    var data = s2.getDataRange().getValues();
    for(var i=1; i<data.length; i++) {
      if(data[i][0] instanceof Date) {
        var d = Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "dd/MM/yyyy");
        if(d === targetDate) {
           list.push({
             id: data[i][1],
             time: Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "HH:mm"),
             sheet: 'TransMasuk',
             type: 'IN',
             ket: data[i][2] + " (" + data[i][3] + ")",
             nom: Number(data[i][4]),
             petugas: data[i][5]
           });
        }
      }
    }
  }

  var s3 = ss.getSheetByName("TransKeluar");
  if(s3) {
    var data = s3.getDataRange().getValues();
    for(var i=1; i<data.length; i++) {
      if(data[i][0] instanceof Date) {
        var d = Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "dd/MM/yyyy");
        if(d === targetDate) {
           list.push({
             id: data[i][1],
             time: Utilities.formatDate(data[i][0], Session.getScriptTimeZone(), "HH:mm"),
             sheet: 'TransKeluar',
             type: 'OUT',
             ket: data[i][2] + " (" + data[i][3] + ")",
             nom: Number(data[i][4]),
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
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return "Server sibuk."; }
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    var sheet = ss.getSheetByName(form.sheetName);
    if (!sheet) return "Sheet tidak ditemukan";
    var data = sheet.getDataRange().getValues();
    var foundRow = -1;
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][1]) === String(form.id)) {
        foundRow = i + 1; 
        break;
      }
    }
    if (foundRow === -1) return "Data tidak ditemukan. Mungkin sudah dihapus.";
    if (form.sheetName === "Retribusi") {
      sheet.getRange(foundRow, 4).setValue(form.newKet); 
      sheet.getRange(foundRow, 5).setValue(Number(form.newNominal)); 
    } else if (form.sheetName === "TransMasuk") {
      sheet.getRange(foundRow, 4).setValue(form.newKet);
      sheet.getRange(foundRow, 5).setValue(Number(form.newNominal));
    } else if (form.sheetName === "TransKeluar") {
      sheet.getRange(foundRow, 4).setValue(form.newKet);
      sheet.getRange(foundRow, 5).setValue(Number(form.newNominal));
    }
    return "SUCCESS";
  } catch (e) {
    return "Error: " + e;
  } finally {
    lock.releaseLock();
  }
}

function deleteTransactionData(form) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return "Server sibuk."; }
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    var sheet = ss.getSheetByName(form.sheetName);
    if (!sheet) return "Sheet tidak ditemukan";
    var data = sheet.getDataRange().getValues();
    var foundRow = -1;
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][1]) === String(form.id)) {
        foundRow = i + 1; 
        break;
      }
    }
    if (foundRow === -1) return "Data tidak ditemukan. Mungkin sudah dihapus.";
    sheet.deleteRow(foundRow);
    return "SUCCESS";
  } catch (e) {
    return "Error: " + e;
  } finally {
    lock.releaseLock();
  }
}

function updateTenantName(idLapak, newName) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return "Server sibuk."; }
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    var sheet = ss.getSheetByName("StandDagang");
    var data = sheet.getDataRange().getValues();
    var foundRow = -1;
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(idLapak)) {
        foundRow = i + 1;
        break;
      }
    }
    if (foundRow === -1) return "ID Lapak tidak ditemukan";
    sheet.getRange(foundRow, 2).setValue(newName);
    return "SUCCESS";
  } catch (e) {
    return "Error: " + e;
  } finally {
    lock.releaseLock();
  }
}

// INSTRUKSI 1 (Lanjutan): Fungsi Tarik WA on Demand
function getPedagangContact(idLapak) {
    var ss = SpreadsheetApp.openById(SS_ID);
    var sheet = ss.getSheetByName("StandDagang");
    var data = sheet.getDataRange().getValues();
    
    // Cari Baris ID
    for (var i = 1; i < data.length; i++) {
        if (String(data[i][0]) === String(idLapak)) {
            // Kolom K adalah Index 10
            var wa = data[i][10];
            return wa ? String(wa) : "-";
        }
    }
    return "-";
}

// --- NEW FUNCTION: UPDATE MERCHANT DATA (FULL ADMIN EDIT) ---
function updateMerchantData(form) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { return "Server sibuk."; }
  
  try {
    var ss = SpreadsheetApp.openById(SS_ID);
    var sheet = ss.getSheetByName("StandDagang");
    var data = sheet.getDataRange().getValues();
    var foundRow = -1;
    
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(form.id)) {
        foundRow = i + 1;
        break;
      }
    }
    
    // MODIFIED: JIKA TIDAK DITEMUKAN, BUAT BARU (APPEND)
    if (foundRow === -1) {
        // Urutan Kolom: ID, Nama, Jenis, Status, GroupID, Retribusi, Listrik, JoinDate, Warga, Surat, WA, Kategori
        sheet.appendRow([
            form.id,
            form.nama,
            form.jenis,
            "Aktif", // Default Status Aktif untuk Data Baru
            "",      // GroupID kosong
            form.retribusi,
            form.listrik,
            new Date(form.joinDate),
            form.warga,
            form.surat,
            form.wa,
            form.kategori
        ]);
        return "SUCCESS";
    }
    
    // Update Existing Data
    // Col B (2): Nama
    sheet.getRange(foundRow, 2).setValue(form.nama);
    // Col C (3): Jenis Dagangan
    sheet.getRange(foundRow, 3).setValue(form.jenis);
    // Col D (4): Status -> Set "Aktif" juga saat update jika belum aktif
    sheet.getRange(foundRow, 4).setValue("Aktif");
    // Col F (6): Tarif Retribusi
    sheet.getRange(foundRow, 6).setValue(form.retribusi);
    // Col G (7): Tarif Listrik
    sheet.getRange(foundRow, 7).setValue(form.listrik);
    // Col H (8): Join Date
    sheet.getRange(foundRow, 8).setValue(new Date(form.joinDate));
    // Col I (9): Status Warga (Kategori Pedagang)
    sheet.getRange(foundRow, 9).setValue(form.warga);
    // Col J (10): Surat Perjanjian
    sheet.getRange(foundRow, 10).setValue(form.surat); // Boolean or String "TRUE"
    // Col K (11): No WA
    sheet.getRange(foundRow, 11).setValue(form.wa);
    // Col L (12): Kategori Dagangan
    sheet.getRange(foundRow, 12).setValue(form.kategori);

    return "SUCCESS";
  } catch (e) {
    return "Error: " + e;
  } finally {
    lock.releaseLock();
  }
}