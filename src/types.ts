export interface LapakInfo {
  id: string;
  idPedagang?: string;
  nama: string;
  jenis: string;
  status: string;
  groupID: string;
  tarifRetribusi: number;
  tarifListrik: number;
  joinDate: string | null;
  joinDateLabel: string;
  warga: string;
  hasSurat: boolean;
  kategori: string;
  linkedLapak: string[];
  history: Array<{
    tgl: string;
    minggu: string;
    bulan: string;
    status: number; // 1 = paid, 0 = unpaid, -1 = not yet joined / empty
  }>;
}

export interface MasterDataResponse {
  lapak: Record<string, LapakInfo>;
  paid: Record<string, boolean>;
}

export interface MerchantRecord {
  idPedagang: string;
  status: string; // 'Aktif' | 'Daftar Tunggu' | 'Non-Aktif'
  nama: string;
  warga: string;
  wa: string;
  kategori: string;
  catatan: string;
  lapakIds: string[];
  lastLapakRaw: string;
  jenis: string;
  hasSurat: boolean;
  joinDate: string | null;
  exitDate: string | null;
}

export interface EmptyStallInfo {
  id: string;
  tarifRetribusi: number;
  tarifListrik: number;
}

export interface MerchantListsResponse {
  activeMerchants: MerchantRecord[];
  waitingList: MerchantRecord[];
  nonActiveList: MerchantRecord[];
  emptyStalls: EmptyStallInfo[];
  wargaOptions: string[];
  kategoriDaganganOptions: string[];
}

export interface ReplaceMerchantForm {
  targetLapakId: string;
  scope: 'SINGLE' | 'ALL';
  replacementType: 'NEW' | 'WAITING' | 'EXISTING' | 'VACATE';
  existingPedagangId?: string;
  joinDate?: string;
  vacateReason?: string;
  newMerchant?: {
    nama: string;
    warga: string;
    wa: string;
    kategori: string;
    jenis: string;
    surat: boolean;
    joinDate: string;
    retribusi?: number;
    listrik?: number;
    catatan?: string;
  };
}

export interface ManageStallBindingForm {
  operation: 'MOVE' | 'DETACH' | 'ATTACH';
  lapakId?: string;
  idPedagang?: string;
  fromLapakId?: string;
  toLapakId?: string;
}

export interface WaitingListMerchantForm {
  nama: string;
  warga: string;
  wa: string;
  kategori: string;
  jenis: string;
  catatan?: string;
  joinDate?: string;
}

export interface User {
  username: string;
  nama: string;
  role: string;
  isAdmin: boolean;
}

export interface DashboardData {
  tgl: string;
  masuk: number;
  keluar: number;
  saldo: number;
  history: Array<{
    time: string;
    type: 'IN' | 'OUT';
    ket: string;
    nom: number;
  }>;
  isLocked?: boolean;
  isHistorical?: boolean;
  isToday?: boolean;
  waktuKunci?: string;
  petugasKunci?: string;
  details: {
    retribusiPokok: number;
    listrik: number;
    masukLain: Record<string, number>;
    keluarItems: Array<{
      kategori: string;
      item: string;
      nominal: number;
    }>;
    keluar: Record<string, number>;
    jumlahLapak: number;
  };
}

export interface AttendanceRow {
  idPedagang?: string;
  name: string;
  ids: string[];
  jenis: string;
  hasSurat: boolean;
  percentage: number;
  total: number;
  status: number[]; // 1, 0, -1
}

export interface AttendanceReport {
  dates: Array<{
    date: string;
    minggu: string;
    bulan: string;
  }>;
  rows: AttendanceRow[];
  unpaid: Array<{
    id: string;
    idPedagang?: string;
    name: string;
  }>;
  warnings: Array<{
    idPedagang?: string;
    name: string;
    ids: string;
    days: number;
  }>;
  criticals: Array<{
    idPedagang?: string;
    name: string;
    ids: string;
    days: number;
    idRef: string;
  }>;
}

export interface AdminTransaction {
  id: string;
  time: string;
  sheet: 'Retribusi' | 'TransMasuk' | 'TransKeluar';
  type: 'IN' | 'OUT';
  ket: string;
  nom: number;
  raw_nom_1?: number;
  raw_nom_2?: number;
  petugas: string;
}

export interface QueueItem {
  id: number;
  type: 'RETRIBUSI' | 'MASUK' | 'KELUAR';
  data: any;
  retry: number;
}

export interface FailedQueueItem extends QueueItem {
  reason: string;
  failedAt: string;
}

export interface KategoriList {
  pemasukan: string[];
  pengeluaran: string[];
}

export type ActiveView =
  | 'viewLogin'
  | 'viewDashboard'
  | 'viewScan'
  | 'viewInputLapak'
  | 'viewInputUmum'
  | 'viewInputOp'
  | 'viewAbsensi'
  | 'viewRekap'
  | 'viewAdminPanel'
  | 'viewManajemenLapak'
  | 'viewDaftarTunggu'
  | 'viewNonAktif';
