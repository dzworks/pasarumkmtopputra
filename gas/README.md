# Panduan Struktur Database Google Spreadsheet & Backend GAS
**Aplikasi PasarKaget - Keuangan Pasar UMKM DKM Al Ikhlas Top Putra**

Backend membaca Spreadsheet ID `1WyWCq7o0pWFTzUPCHYva1ts_OumzdhJr4eDcL6zxP0c`.

> **Catatan Auditor & Migrasi Otomatis:** Backend (`gas/code.gs`) kini dilengkapi **Auditor Struktur Database 9 Sheet + `Audit_Log`** yang dapat dijalankan langsung melalui tombol **Run** pada fungsi **`sinkronkanStrukturDatabase`** di editor GAS maupun otomatis saat API berjalan. Jika ada sheet atau kolom panduan yang belum dibuat, skrip otomatis membuat sheet baru, **menambahkan kolom yang kurang di sebelah kanan tanpa menggeser data lama**, mengisi isi default jika sheet masih kosong (`MasterKategori`, `HariAktif`, `Petugas`), mengonversi seluruh data ke format **`PDG-YYMMNNN`** (contoh: **`PDG-2511002`**, nomor urut global terus bertambah tanpa reset dari histori **`Retribusi`** sejak awal, fallback `Join_Date` lalu tanggal migrasi), dan mencatat hasilnya ke tab **`Audit_Log`**.

---

## 1. Ringkasan Perubahan Struktur Database

| Status | Nama Tab Sheet | Tujuan Perubahan |
| :--- | :--- | :--- |
| **`[DITAMBAH]`** | **`Audit_Log`** | Mencatat riwayat hasil audit & perbaikan otomatis sheet/kolom/baris dari `sinkronkanStrukturDatabase` maupun API. |
| **`[DIUBAH]`** | **`MasterPedagang`** | Menjadi sumber utama identitas pedagang (`ID_Pedagang`), pendaftar **Daftar Tunggu**, dan arsip **Non-Aktif**. Menambah kolom **`I` s/d `L`**. |
| **`[DIUBAH]`** | **`StandDagang`** *(alias `Master_Lapak`)* | Fokus ke fisik lapak & tarif. Menambah kolom **`M: ID_Pedagang`** sebagai pengikat dinamis (menggantikan `Group_ID` kaku pada kolom `E`). |
| **`[DIUBAH]`** | **`Retribusi`** *(alias `Trans_Retribusi`)* | Menambah kolom **`H: ID_Pedagang`** pada transaksi baru agar absensi penyewa baru dimulai bersih sejak tanggal masuknya. |
| **`[TETAP]`** | `Petugas`, `TransMasuk`, `TransKeluar`, `RekapHarian` (6 kolom), `HariAktif`, `MasterKategori` | Struktur kolom tetap; jika sheet belum ada atau kosong (`Petugas`, `HariAktif`, `MasterKategori`), backend otomatis membuatkan sheet & isi default-nya. |

---

## 2. Detail Kolom Sheet yang Direvisi *(Beserta Tanda)*

### A. Sheet `MasterPedagang` **`[DIUBAH]`**
Menyimpan seluruh profil orang (pedagang aktif, pendaftar daftar tunggu, maupun arsip non-aktif).

| Kolom | Nama Header | Tanda | Keterangan & Format Isi |
| :---: | :--- | :--- | :--- |
| **A** | `ID_Pedagang` | **`[DIUBAH]`** | Kode unik format **`PDG-YYMMNNN`** (`YY` tahun, `MM` bulan `01–12`, `NNN` urut global tanpa reset; mis. `PDG-2511002`) |
| **B** | `Status` | **`[TETAP]`** | `Aktif`, `Daftar Tunggu`, atau `Non-Aktif` |
| **C** | `Nama_Pedagang` | **`[TETAP]`** | Nama lengkap pedagang |
| **D** | `Status_Warga` | **`[TETAP]`** | Contoh: `Warga Blok C`, `Non Warga TPR`, `Pedagang Pasar` |
| **E** | `No_WA` | **`[TETAP]`** | Nomor WhatsApp pedagang (contoh: `0812...`) |
| **F** | `Kategori_Dagangan` | **`[TETAP]`** | Contoh: `Kuliner`, `Fashion & Aksesoris`, dll. |
| **G** | `Catatan` | **`[TETAP]`** | Catatan / alasan berhenti atau keterangan daftar tunggu |
| **H** | `ID_Lapak` *(Daftar_ID_Lapak)* | **`[TETAP]`** | Daftar lapak aktif milik pedagang (contoh: `A029, A030`, kosong bila `Non-Aktif`) |
| **I** | `Detail_Jenis` | **`[DITAMBAH]`** | Detail dagangan (contoh: `BUBUR`, `SEBLAK`, `BAJU`) |
| **J** | `Surat` | **`[DITAMBAH]`** | Status surat perjanjian (`TRUE` / `FALSE`) |
| **K** | `Tanggal_Gabung` | **`[DITAMBAH]`** | Tanggal mulai aktif berjualan (menjadi batas awal hitung absensi) |
| **L** | `Tanggal_Keluar` | **`[DITAMBAH]`** | Tanggal berhenti / diganti (terisi otomatis saat status menjadi `Non-Aktif`) |

### B. Sheet `StandDagang` / `Master_Lapak` **`[DIUBAH]`**
Menyimpan daftar fisik nomor lapak. Dua lapak atau lebih otomatis terhubung **jika memiliki `ID_Pedagang` yang sama di kolom `M`**.

| Kolom | Nama Header | Tanda | Keterangan & Format Isi |
| :---: | :--- | :--- | :--- |
| **A** | `ID_Lapak` | **`[TETAP]`** | Kode fisik lapak (contoh: `A001`, `A029`) |
| **B** | `Nama_Penyewa` | **`[TETAP]`** | Disinkronkan otomatis dari `MasterPedagang` (atau `"Kosong"`) |
| **C** | `Jenis` | **`[TETAP]`** | Detail dagangan (disinkronkan otomatis) |
| **D** | `Status` | **`[TETAP]`** | `Aktif` atau `Kosong` |
| **E** | `Group_ID` | **`[DIUBAH / OPSIONAL]`** | Otomatis dikosongkan saat pergantian penyewa; relasi multi-lapak kini menggunakan kolom `M` |
| **F** | `Retribusi` | **`[TETAP]`** | Tarif retribusi per lapak (angka, mis. `10000`) |
| **G** | `Listrik` | **`[TETAP]`** | Tarif listrik per lapak (angka, mis. `0`) |
| **H** | `Join_Date` | **`[TETAP]`** | Tanggal gabung penyewa aktif saat ini |
| **I** | `Kategori_Warga` | **`[TETAP]`** | Status warga penyewa aktif saat ini |
| **J** | `Surat` | **`[TETAP]`** | Status surat perjanjian (`TRUE` / `FALSE`) |
| **K** | `No_WA` | **`[TETAP]`** | Nomor WhatsApp penyewa aktif saat ini |
| **L** | `Kategori_Dagangan` | **`[TETAP]`** | Kategori dagangan penyewa aktif saat ini |
| **M** | `ID_Pedagang` | **`[DITAMBAH]`** | **Kunci relasi ke `MasterPedagang` kolom `A`** (contoh: `PDG-2511002`). Kosong jika lapak berstatus `Kosong`. |

### C. Sheet `Retribusi` / `Trans_Retribusi` **`[DIUBAH]`**

| Kolom | Nama Header | Tanda | Keterangan |
| :---: | :--- | :--- | :--- |
| **A–G** | `Timestamp`, `ID_Transaksi`, `ID_Lapak`, `Nama_Penyewa`, `Retribusi`, `Listrik`, `Petugas` | **`[TETAP]`** | Sama seperti struktur sebelumnya |
| **H** | `ID_Pedagang` | **`[DITAMBAH]`** | Mencatat `ID_Pedagang` pemilik saat pembayaran dilakukan |

### D. Sheet Lainnya **`[TETAP — AUTO-CREATED & AUTO-SEEDED JIKA KOSONG]`**

| Nama Tab Utama | Nama Alias | Fungsi | Kolom | Isi Default Otomatis *(jika sheet masih kosong)* |
| :--- | :--- | :--- | :--- | :--- |
| **`Petugas`** | `Master_Petugas` | Login & Role | `A: Username`, `B: Password`, `C: Nama_Lengkap`, `D: Role` | Akun awal `admin` / `123456` (`Admin Pasar`, role `Admin`) |
| **`TransMasuk`** | `Trans_Umum` | Pemasukan Umum | `A: Timestamp`, `B: ID_Transaksi`, `C: Kategori`, `D: Keterangan`, `E: Nominal`, `F: Petugas` | Header dibuat otomatis bila belum ada |
| **`TransKeluar`** | `Trans_Operasional` | Pengeluaran | `A: Timestamp`, `B: ID_Transaksi`, `C: Kategori`, `D: Item`, `E: Nominal`, `F: Link_Foto`, `G: Petugas` | Header dibuat otomatis bila belum ada |
| **`RekapHarian`** | `Rekap_Harian` | Tutup Buku (6 Kolom) | `A: Tanggal`, `B: Total_Pemasukan`, `C: Total_Pengeluaran`, `D: Laba_Bersih`, `E: Jam_Tutup`, `F: Petugas` | Header dibuat otomatis bila belum ada |
| **`HariAktif`** | - | Kalender Pasar | `A: Tanggal`, `B: Minggu_Ke`, `C: Bulan` | 4 tanggal hari Minggu terdekat beserta `Minggu_Ke` & nama bulan Indonesia |
| **`MasterKategori`** | - | Dropdown Kategori | `A: Pemasukan`, `B: Pengeluaran` | Pemasukan (`Parkir`, `Retribusi manual`, `Sewa Lapak`, `Lainnya`) & Pengeluaran (`Kebersihan`, `Konsumsi Panitia`, `ATK`, `Keamanan`, `Perawatan`, `Lainnya`) |

### E. Sheet `Audit_Log` **`[DITAMBAH]`**
Dibuat dan diisi otomatis setiap kali sinkronisasi manual (`MANUAL_RUN`), pemicuan API (`API_SYNC`), atau saat perbaikan otomatis berjalan di background (`AUTO_API`).

| Kolom | Nama Header | Tanda | Keterangan |
| :---: | :--- | :--- | :--- |
| **A** | `Timestamp` | **`[DITAMBAH]`** | Waktu pengecekan/perbaikan dijalankan (`dd/MM/yyyy HH:mm:ss`) |
| **B** | `Pemicu` | **`[DITAMBAH]`** | Sumber eksekusi (`MANUAL_RUN`, `API_SYNC`, atau `AUTO_API`) |
| **C** | `Status` | **`[DITAMBAH]`** | `REPAIRED` (ada penambahan/perbaikan) atau `OK_NO_CHANGE` (sudah sesuai panduan) |
| **D** | `Sheet_Ditambah` | **`[DITAMBAH]`** | Daftar tab sheet yang baru dibuat otomatis |
| **E** | `Kolom_Ditambah` | **`[DITAMBAH]`** | Daftar `NamaSheet:NamaKolom` yang ditambahkan di sebelah kanan |
| **F** | `Baris_Diisi` | **`[DITAMBAH]`** | Rincian baris default & backfill `ID_Pedagang` yang terisi |
| **G** | `Ringkasan` | **`[DITAMBAH]`** | Catatan ringkas hasil pemeriksaan |

---

## 3. Cara Kerja Relasi Fleksibel (`ID_Pedagang`)

1. **Mengganti 1 Lapak Saja (Memecah Ikatan Multi-Lapak)**:
   - Contoh: `ADNI` (`PDG-2511009`) memegang `A029` & `A030`. Saat `A030` diganti penyewa baru (`PDG-2612173`), hanya kolom `M` baris `A030` yang berubah ke `PDG-2612173`.
   - `A029` tetap `PDG-2511009` dan otomatis menjadi lapak tunggal; `MasterPedagang` `PDG-2511009` otomatis terupdate menjadi `A029` dengan status tetap `Aktif`.
2. **Mengganti Borongan Semua Lapak & Arsip `Non-Aktif`**:
   - Jika seluruh lapak `PDG-2511009` dialihkan, sisa lapaknya menjadi `0`, sehingga status `PDG-2511009` di `MasterPedagang` otomatis berubah ke **`Non-Aktif`** dan kolom `L` (`Tanggal_Keluar`) terisi tanggal hari itu.
3. **Pindah Lapak / Gabung Lapak / Daftar Tunggu**:
   - Memindahkan pedagang cukup memindahkan `ID_Pedagang` ke baris lapak baru dan mengosongkan lapak asal. Menempatkan pedagang dari `Daftar Tunggu` otomatis mengubah statusnya menjadi `Aktif` mulai tanggal masuk baru.
4. **Aturan Penomoran `PDG-YYMMNNN`**:
   - **`YY`** = 2 digit terakhir tahun daftar/transaksi pertama (mis. `2025` -> `25`), **`MM`** = bulan kalender `01–12` (mis. November -> `11`), **`NNN`** = urutan global sejak awal tanpa reset (`001`, `002`, ..., `172`, dst.).
   - Saat migrasi pertama, urutan & `YYMM` pedagang lama diambil dari histori `Retribusi` sejak awal (jika belum pernah bayar retribusi, memakai `Join_Date` lapak atau tanggal migrasi).

---

## 4. Cara Update Kode & Menjalankan Pemeriksaan Database di GAS

1. Buka proyek Google Apps Script tempat Anda mempublikasikan Web App.
2. Timpa seluruh isi `Code.gs` dengan isi terbaru dari file `gas/code.gs`, lalu klik **Simpan (Ctrl+S)**.
3. **Jalankan Pemeriksaan & Perbaikan Struktur Seketika (Direkomendasikan):**
   - Di toolbar atas editor Google Apps Script, pilih fungsi **`sinkronkanStrukturDatabase`** pada dropdown pemilih fungsi.
   - Klik tombol **Run (Jalankan)**. Berikan izin akses Spreadsheet bila diminta.
   - Skrip akan memeriksa seluruh 9 sheet panduan + `Audit_Log`, membuat sheet yang belum ada, menambah kolom yang kurang di kanan tanpa menggeser data lama, mengisi isi default sheet kosong, mengonversi/mengisi `ID_Pedagang` (`PDG-YYMMNNN`), dan menulis hasilnya ke sheet **`Audit_Log`**.
4. **Update Web App Deployment:**
   - Klik **Deploy** -> **Kelola Deployment (Manage deployments)**.
   - Klik ikon pensil (Edit) pada deployment aktif, ubah versi ke **Versi Baru (New version)**, lalu klik **Deploy**.
   - *(Sebagai pengaman tambahan, ketika API aplikasi dipanggil, backend juga tetap memeriksa kesiapan struktur via cache sehingga database selalu terjaga konsisten).*
