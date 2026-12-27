import {
  DashboardData,
  MasterDataResponse,
  AttendanceReport,
  KategoriList,
  AdminTransaction,
  MerchantListsResponse,
  ReplaceMerchantForm,
  ManageStallBindingForm,
  WaitingListMerchantForm
} from '../types';

const DEFAULT_GAS_URL = "https://script.google.com/macros/s/AKfycbztrVX_ZbncC5yFVmjiT7l2xo0W6-YDk7HVPX8M6icqljULCuy_CBNF8EBedRT_gE891Q/exec";

export function getGasApiUrl(): string {
  return (
    localStorage.getItem('GAS_API_URL') ||
    import.meta.env.VITE_GAS_URL ||
    import.meta.env.VITE_GAS_API_URL ||
    DEFAULT_GAS_URL
  );
}

export function setGasApiUrl(url: string): void {
  if (url) {
    localStorage.setItem('GAS_API_URL', url.trim());
  } else {
    localStorage.removeItem('GAS_API_URL');
  }
}

interface GasRequestResult<T> {
  data: T | null;
  errorType?: 'NO_URL' | 'TIMEOUT' | 'HTTP_ERROR' | 'INVALID_JSON' | 'NETWORK';
  errorMessage?: string;
}

async function requestGasDetailed<T>(
  action: string,
  payload?: Record<string, unknown> | null,
  method: 'GET' | 'POST' = 'GET',
  timeoutMs = 15000
): Promise<GasRequestResult<T>> {
  const baseUrl = getGasApiUrl();
  if (!baseUrl) {
    return {
      data: null,
      errorType: 'NO_URL',
      errorMessage: 'URL backend GAS belum dikonfigurasi.'
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let res: Response;
    if (method === 'GET') {
      const url = new URL(baseUrl);
      url.searchParams.append('action', action);
      if (payload) {
        Object.keys(payload).forEach(key => {
          const val = payload[key];
          if (val !== undefined && val !== null) {
            url.searchParams.append(key, String(val));
          }
        });
      }
      res = await fetch(url.toString(), {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal
      });
    } else {
      const postData = { action, ...(payload || {}) };
      res = await fetch(baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(postData),
        redirect: 'follow',
        signal: controller.signal
      });
    }

    if (!res.ok) {
      return {
        data: null,
        errorType: 'HTTP_ERROR',
        errorMessage: `Server merespons status HTTP ${res.status}.`
      };
    }

    const rawText = await res.text();
    try {
      const parsed = JSON.parse(rawText) as T;
      return { data: parsed };
    } catch {
      return {
        data: null,
        errorType: 'INVALID_JSON',
        errorMessage: 'Respons server bukan format data yang valid. Pastikan Deployment GAS sudah menggunakan versi terbaru dengan akses "Siapa saja".'
      };
    }
  } catch (err: unknown) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    if (isAbort) {
      return {
        data: null,
        errorType: 'TIMEOUT',
        errorMessage: 'Server Google Apps Script terlalu lama merespons (timeout). Periksa koneksi internet lalu coba masuk kembali.'
      };
    }
    return {
      data: null,
      errorType: 'NETWORK',
      errorMessage: 'Gagal terhubung ke server GAS. Periksa koneksi internet atau URL Deployment.'
    };
  } finally {
    clearTimeout(timer);
  }
}

// Helper to make requests to Google Apps Script Web App with timeout protection
async function requestGas<T>(
  action: string,
  payload?: Record<string, unknown> | null,
  method: 'GET' | 'POST' = 'GET',
  timeoutMs = 15000
): Promise<T | null> {
  const result = await requestGasDetailed<T>(action, payload, method, timeoutMs);
  return result.data;
}

// Versioned Local Storage Keys (strictly for real server data from Spreadsheet)
const KEY_MASTER_DATA = 'pasarmarket_master_data_v2';
const KEY_KATEGORI = 'pasarmarket_kategori_v2';
const KEY_PETUGAS = 'pasarmarket_petugas_v2';
const KEY_DASHBOARD = 'pasarmarket_dashboard_v2';
const KEY_ATTENDANCE = 'pasarmarket_attendance_v2';
const KEY_ADMIN_TRANS = 'pasarmarket_admin_trans_v2';
const KEY_LAST_REKAP = 'pasarmarket_last_rekap_v2';
const KEY_MERCHANT_LISTS = 'pasarmarket_merchant_lists_v2';

// Clean up legacy unversioned cache keys that could hold mock data
export function cleanupLegacyMockCache(): void {
  try {
    localStorage.removeItem('pasarmarket_master_data');
    localStorage.removeItem('pasarmarket_dashboard');
    localStorage.removeItem('pasarmarket_attendance');
    localStorage.removeItem('pasarmarket_last_rekap');
  } catch {
    // Ignore storage access errors
  }
}

function readJsonCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJsonCache<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota/storage errors
  }
}

// Real Cache Readers
export function getCachedMasterData(): MasterDataResponse | null {
  const cached = readJsonCache<MasterDataResponse>(KEY_MASTER_DATA);
  if (cached && cached.lapak && typeof cached.lapak === 'object') {
    return cached;
  }
  return null;
}

export function saveLocalMasterData(data: MasterDataResponse): void {
  writeJsonCache(KEY_MASTER_DATA, data);
}

export function getCachedKategoriList(): KategoriList | null {
  const cached = readJsonCache<KategoriList>(KEY_KATEGORI);
  if (cached && (Array.isArray(cached.pemasukan) || Array.isArray(cached.pengeluaran))) {
    return cached;
  }
  return null;
}

export function getCachedPetugasList(): string[] {
  const cached = readJsonCache<string[]>(KEY_PETUGAS);
  return Array.isArray(cached) ? cached : [];
}

export function getCachedDashboardData(): DashboardData | null {
  const cached = readJsonCache<DashboardData>(KEY_DASHBOARD);
  return cached && cached.tgl ? cached : null;
}

export function getCachedAttendanceReport(): AttendanceReport | null {
  const cached = readJsonCache<AttendanceReport>(KEY_ATTENDANCE);
  return cached && Array.isArray(cached.dates) ? cached : null;
}

export function getCachedMerchantLists(): MerchantListsResponse | null {
  const cached = readJsonCache<MerchantListsResponse>(KEY_MERCHANT_LISTS);
  return cached && Array.isArray(cached.activeMerchants) ? cached : null;
}

// API Services (Live Spreadsheet first, never return fake mock data)
export async function fetchPetugasList(): Promise<string[] | null> {
  const remote = await requestGas<string[]>('getDaftarPetugas', null, 'GET');
  if (remote && Array.isArray(remote)) {
    writeJsonCache(KEY_PETUGAS, remote);
    return remote;
  }
  return null;
}

export async function processLogin(
  loginInput: string,
  password: string
): Promise<{ status: string; nama?: string; username?: string; role?: string; isAdmin?: boolean; message?: string }> {
  const result = await requestGasDetailed<{
    status?: string;
    nama?: string;
    username?: string;
    role?: string;
    isAdmin?: boolean;
    message?: string;
  }>('login', { username: loginInput, password }, 'POST', 25000);

  if (result.data && result.data.status) {
    return { ...result.data, status: result.data.status };
  }

  return {
    status: 'FAILED',
    message:
      result.errorMessage ||
      'Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.'
  };
}

export async function cekStatusPasar(username?: string): Promise<{ isOpen: boolean; message: string }> {
  const remote = await requestGas<{ isOpen?: boolean; message?: string }>(
    'cekStatusPasar',
    username ? { username } : null,
    'GET'
  );
  if (remote && remote.isOpen !== undefined) {
    return { isOpen: Boolean(remote.isOpen), message: remote.message || '' };
  }
  // If offline check fails during login/resume, allow app access with existing cache
  return { isOpen: true, message: 'Pasar Buka' };
}

export async function fetchDashboardData(): Promise<DashboardData | null> {
  const remote = await requestGas<DashboardData>('getDashboardData', null, 'GET');
  if (remote && remote.tgl) {
    writeJsonCache(KEY_DASHBOARD, remote);
    return remote;
  }
  return null;
}

export async function fetchRekapData(dateStr?: string): Promise<DashboardData | null> {
  const remote = await requestGas<DashboardData>(
    'getRekapData',
    dateStr ? { date: dateStr } : null,
    'GET',
    10000
  );

  if (remote && remote.tgl) {
    const normalized: DashboardData = {
      ...remote,
      isLocked: Boolean(remote.isLocked ?? remote.isHistorical),
      isHistorical: Boolean(remote.isLocked ?? remote.isHistorical),
    };
    writeJsonCache(KEY_LAST_REKAP, normalized);
    return normalized;
  }

  // Fallback to live getDashboardData if getRekapData timed out or unavailable
  const remoteDash = await requestGas<DashboardData>('getDashboardData', null, 'GET', 8000);
  const savedLast = readJsonCache<DashboardData>(KEY_LAST_REKAP);

  if (remoteDash && remoteDash.tgl) {
    const hasActiveTrans =
      remoteDash.masuk > 0 ||
      remoteDash.keluar > 0 ||
      (remoteDash.details?.jumlahLapak || 0) > 0;

    if (hasActiveTrans) {
      const isAlreadyLocked = Boolean(
        savedLast && savedLast.tgl === remoteDash.tgl && savedLast.isLocked
      );
      return {
        ...remoteDash,
        isLocked: isAlreadyLocked,
        isHistorical: isAlreadyLocked,
        isToday: !isAlreadyLocked,
        waktuKunci: isAlreadyLocked ? savedLast?.waktuKunci : undefined,
        petugasKunci: isAlreadyLocked ? savedLast?.petugasKunci : undefined,
      };
    }
  }

  return savedLast && savedLast.tgl ? savedLast : null;
}

export async function fetchAllMasterData(): Promise<MasterDataResponse | null> {
  const remote = await requestGas<MasterDataResponse>('getAllMasterData', null, 'GET');
  if (remote && remote.lapak && typeof remote.lapak === 'object') {
    saveLocalMasterData(remote);
    return remote;
  }
  return null;
}

export async function fetchKategoriList(): Promise<KategoriList | null> {
  const remote = await requestGas<KategoriList>('getKategoriList', null, 'GET');
  if (remote && (Array.isArray(remote.pemasukan) || Array.isArray(remote.pengeluaran))) {
    const normalized: KategoriList = {
      pemasukan: Array.isArray(remote.pemasukan) ? remote.pemasukan : [],
      pengeluaran: Array.isArray(remote.pengeluaran) ? remote.pengeluaran : []
    };
    writeJsonCache(KEY_KATEGORI, normalized);
    return normalized;
  }
  return null;
}

export async function fetchAttendanceReport(): Promise<AttendanceReport | null> {
  const remote = await requestGas<AttendanceReport>('getAttendanceReport', null, 'GET', 30000);
  if (remote && Array.isArray(remote.dates)) {
    writeJsonCache(KEY_ATTENDANCE, remote);
    return remote;
  }
  return null;
}

export async function fetchMerchantLists(): Promise<MerchantListsResponse | null> {
  const remote = await requestGas<MerchantListsResponse>('getMerchantLists', null, 'GET');
  if (remote && Array.isArray(remote.activeMerchants)) {
    writeJsonCache(KEY_MERCHANT_LISTS, remote);
    return remote;
  }
  return getCachedMerchantLists();
}

export async function replaceMerchantOnStall(
  form: ReplaceMerchantForm
): Promise<{ status: string; message?: string; affectedIds?: string[] }> {
  const remote = await requestGas<{ status?: string; message?: string; affectedIds?: string[] }>(
    'replaceMerchantOnStall',
    { form },
    'POST'
  );
  if (remote && remote.status) {
    return { status: remote.status, message: remote.message, affectedIds: remote.affectedIds };
  }
  throw new Error('Gagal mengganti penyewa di server.');
}

export async function manageStallBinding(
  form: ManageStallBindingForm
): Promise<{ status: string; message?: string }> {
  const remote = await requestGas<{ status?: string; message?: string }>(
    'manageStallBinding',
    { form },
    'POST'
  );
  if (remote && remote.status) {
    return { status: remote.status, message: remote.message };
  }
  throw new Error('Gagal mengelola ikatan lapak di server.');
}

export async function addWaitingListMerchant(
  form: WaitingListMerchantForm
): Promise<{ status: string; message?: string; idPedagang?: string }> {
  const remote = await requestGas<{ status?: string; message?: string; idPedagang?: string }>(
    'addWaitingListMerchant',
    { form },
    'POST'
  );
  if (remote && remote.status) {
    return { status: remote.status, message: remote.message, idPedagang: remote.idPedagang };
  }
  throw new Error('Gagal menambah daftar tunggu ke server.');
}

export interface SaveTxResult {
  ok: boolean;
  status?: string;
  errorType?: 'SERVER_REJECTED' | 'NETWORK_ERROR';
  message?: string;
  savedIds?: string[];
  idTransList?: string[];
}

export function markLocalRetribusiPaid(form: Record<string, any>): MasterDataResponse | null {
  const cached = getCachedMasterData();
  if (!cached) return null;

  const linkedList: string[] = Array.isArray(form.linkedLapak) && form.linkedLapak.length > 0
    ? form.linkedLapak
    : [form.idLapak];

  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const isTodayTx = !form.tanggalInput || form.tanggalInput === todayIso;

  const targetParts = typeof form.tanggalInput === 'string' && form.tanggalInput.includes('-')
    ? form.tanggalInput.split('-')
    : null;
  const targetShort = targetParts && targetParts.length === 3
    ? `${targetParts[2].padStart(2, '0')}/${targetParts[1].padStart(2, '0')}`
    : `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}`;

  linkedList.forEach((rawId: string) => {
    const id = String(rawId || '').trim();
    if (!id) return;
    if (isTodayTx) {
      cached.paid[id] = true;
    }
    const lapak = cached.lapak[id];
    if (lapak) {
      if (form.namaPenyewa && form.namaPenyewa !== 'Lapak Kosong') {
        lapak.nama = form.namaPenyewa;
      }
      if (Array.isArray(lapak.history)) {
        lapak.history = lapak.history.map((h) =>
          h.tgl === targetShort ? { ...h, status: 1 } : h
        );
      }
    }
  });

  saveLocalMasterData(cached);
  return cached;
}

export async function simpanRetribusi(form: Record<string, any>): Promise<SaveTxResult> {
  const result = await requestGasDetailed<{
    status?: string;
    message?: string;
    savedIds?: string[];
    idTransList?: string[];
  }>('simpanRetribusi', { form }, 'POST', 25000);

  if (!result.data) {
    return {
      ok: false,
      errorType: 'NETWORK_ERROR',
      message: result.errorMessage || 'Gagal terhubung ke server saat menyimpan retribusi.'
    };
  }

  if (result.data.status === 'SUCCESS') {
    markLocalRetribusiPaid(form);
    return {
      ok: true,
      status: 'SUCCESS',
      message: result.data.message,
      savedIds: result.data.savedIds,
      idTransList: result.data.idTransList
    };
  }

  return {
    ok: false,
    status: result.data.status || 'FAILED',
    errorType: 'SERVER_REJECTED',
    message: result.data.message || 'Server menolak penyimpanan retribusi.'
  };
}

export async function simpanTransMasuk(form: Record<string, any>): Promise<SaveTxResult> {
  const result = await requestGasDetailed<{ status?: string; message?: string }>(
    'simpanTransMasuk',
    { form },
    'POST',
    25000
  );
  if (!result.data) {
    return {
      ok: false,
      errorType: 'NETWORK_ERROR',
      message: result.errorMessage || 'Gagal terhubung ke server saat menyimpan pemasukan.'
    };
  }
  if (result.data.status === 'SUCCESS') {
    return { ok: true, status: 'SUCCESS', message: result.data.message };
  }
  return {
    ok: false,
    status: result.data.status || 'FAILED',
    errorType: 'SERVER_REJECTED',
    message: result.data.message || 'Server menolak penyimpanan transaksi masuk.'
  };
}

export async function simpanTransKeluar(form: Record<string, any>): Promise<SaveTxResult> {
  const result = await requestGasDetailed<{ status?: string; message?: string }>(
    'simpanTransKeluar',
    { form },
    'POST',
    25000
  );
  if (!result.data) {
    return {
      ok: false,
      errorType: 'NETWORK_ERROR',
      message: result.errorMessage || 'Gagal terhubung ke server saat menyimpan pengeluaran.'
    };
  }
  if (result.data.status === 'SUCCESS') {
    return { ok: true, status: 'SUCCESS', message: result.data.message };
  }
  return {
    ok: false,
    status: result.data.status || 'FAILED',
    errorType: 'SERVER_REJECTED',
    message: result.data.message || 'Server menolak penyimpanan transaksi keluar.'
  };
}

export async function prosesTutupBuku(
  dataRekap: DashboardData,
  petugas: string,
  username: string
): Promise<{ message: string; waktuKunci: string; petugasKunci: string }> {
  const result = await requestGasDetailed<
    string | { status?: string; message?: string; alreadyLocked?: boolean; waktuKunci?: string; petugasKunci?: string }
  >(
    'prosesTutupBuku',
    { dataRekap, petugas, username },
    'POST',
    25000
  );

  if (!result.data) {
    throw new Error(result.errorMessage || 'Gagal terhubung ke server untuk proses Tutup Buku.');
  }

  if (typeof result.data === 'object' && result.data !== null) {
    if (result.data.status === 'ERROR' || result.data.status === 'FAILED') {
      throw new Error(result.data.message || 'Server menolak penyimpanan Tutup Buku ke RekapHarian.');
    }
  }

  const now = new Date();
  const fallbackTime = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
  const waktuKunci =
    (typeof result.data === 'object' && result.data?.waktuKunci) ? result.data.waktuKunci : fallbackTime;
  const petugasKunci =
    (typeof result.data === 'object' && result.data?.petugasKunci) ? result.data.petugasKunci : petugas;

  const lockedSnapshot: DashboardData = {
    ...dataRekap,
    isLocked: true,
    isHistorical: true,
    isToday: false,
    waktuKunci,
    petugasKunci,
  };
  writeJsonCache(KEY_LAST_REKAP, lockedSnapshot);

  const message =
    typeof result.data === 'string'
      ? result.data
      : (result.data.message || 'Tutup Buku Berhasil! Data telah disimpan ke RekapHarian.');

  return { message, waktuKunci, petugasKunci };
}

export async function fetchAdminHistory(dateStr: string): Promise<AdminTransaction[]> {
  const remote = await requestGas<AdminTransaction[]>('getAdminTransactionHistory', { date: dateStr }, 'GET');
  if (remote && Array.isArray(remote)) {
    writeJsonCache(`${KEY_ADMIN_TRANS}_${dateStr}`, remote);
    return remote;
  }

  const saved = readJsonCache<AdminTransaction[]>(`${KEY_ADMIN_TRANS}_${dateStr}`);
  return Array.isArray(saved) ? saved : [];
}

export async function updateTransactionData(form: Record<string, any>): Promise<string> {
  const remote = await requestGas<string | { status?: string }>('updateTransactionData', { form }, 'POST');
  if (remote) return typeof remote === 'string' ? remote : (remote.status || 'SUCCESS');
  throw new Error('Gagal memperbarui transaksi di server.');
}

export async function deleteTransactionData(form: Record<string, any>): Promise<string> {
  const remote = await requestGas<string | { status?: string }>('deleteTransactionData', { form }, 'POST');
  if (remote) return typeof remote === 'string' ? remote : (remote.status || 'SUCCESS');
  throw new Error('Gagal menghapus transaksi di server.');
}

export async function updateTenantName(idLapak: string, newName: string): Promise<string> {
  const remote = await requestGas<string | { status?: string }>('updateTenantName', { idLapak, newName }, 'POST');
  if (remote) {
    const cached = getCachedMasterData();
    if (cached && cached.lapak[idLapak]) {
      cached.lapak[idLapak].nama = newName;
      saveLocalMasterData(cached);
    }
    return typeof remote === 'string' ? remote : (remote.status || 'SUCCESS');
  }
  throw new Error('Gagal mengganti nama penyewa di server.');
}

export async function getPedagangContact(idLapak: string): Promise<string> {
  const remote = await requestGas<string>('getPedagangContact', { idLapak }, 'GET');
  if (remote && typeof remote === 'string' && remote.trim() !== '') {
    return remote.trim();
  }
  return '-';
}

export async function updateMerchantData(form: Record<string, any>): Promise<string> {
  const remote = await requestGas<string | { status?: string }>('updateMerchantData', { form }, 'POST');
  if (remote) {
    const cached = getCachedMasterData();
    if (cached && cached.lapak[form.id]) {
      const item = cached.lapak[form.id];
      item.nama = form.nama;
      item.jenis = form.jenis;
      item.warga = form.warga;
      item.kategori = form.kategori;
      item.hasSurat = Boolean(form.surat);
      item.joinDate = form.joinDate;
      item.tarifRetribusi = Number(form.retribusi) || 0;
      item.tarifListrik = Number(form.listrik) || 0;
      saveLocalMasterData(cached);
    }
    return typeof remote === 'string' ? remote : (remote.status || 'SUCCESS');
  }
  throw new Error('Gagal menyimpan data pedagang ke server.');
}
