import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  User,
  ActiveView,
  MasterDataResponse,
  DashboardData,
  AttendanceReport,
  KategoriList,
  QueueItem,
  FailedQueueItem,
  AdminTransaction,
  MerchantListsResponse
} from '../types';
import * as api from '../services/api';

export type LoadingMode = 'LOGIN' | 'INITIAL' | 'REKAP' | 'LOCK_REKAP' | 'ADMIN_LOG' | 'ABSENSI' | 'GENERAL';

interface AppContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  activeView: ActiveView;
  switchView: (view: ActiveView) => void;
  
  // Offline & Sync
  pendingQueue: QueueItem[];
  failedQueue: FailedQueueItem[];
  isSyncing: boolean;
  isOnline: boolean;
  addToQueue: (type: QueueItem['type'], data: any) => void;
  retryFailedItem: (id: number) => void;
  dismissFailedItem: (id: number) => void;
  flushQueueNow: () => Promise<void>;
  
  // App Data
  masterData: MasterDataResponse | null;
  setMasterData: React.Dispatch<React.SetStateAction<MasterDataResponse | null>>;
  dashboardData: DashboardData | null;
  setDashboardData: React.Dispatch<React.SetStateAction<DashboardData | null>>;
  attendanceReport: AttendanceReport | null;
  setAttendanceReport: React.Dispatch<React.SetStateAction<AttendanceReport | null>>;
  kategoriList: KategoriList | null;
  petugasList: string[];
  merchantLists: MerchantListsResponse | null;
  isMasterSyncing: boolean;
  masterSyncError: string | null;
  attendanceError: string | null;
  isKategoriSyncing: boolean;
  isMerchantListsSyncing: boolean;
  
  // Data Loaders
  loadInitialAppData: (username?: string) => Promise<{ success: boolean; error?: string }>;
  suppressAutoSyncOnResume: () => void;
  refreshMasterData: () => Promise<void>;
  refreshKategoriList: () => Promise<void>;
  refreshDashboardData: () => Promise<void>;
  refreshAttendanceReport: () => Promise<void>;
  refreshMerchantLists: () => Promise<void>;
  
  // Modals & UI Controls
  isLoading: boolean;
  setIsLoading: (loading: boolean, modeOverride?: LoadingMode, skipCompleteFlash?: boolean) => void;
  loadingMode: LoadingMode;
  setLoadingMode: (mode: LoadingMode) => void;
  loadingStatusText: string;
  loadingProgress: number;
  
  successMessage: string | null;
  showSuccess: (msg: string, callback?: () => void) => void;
  
  isLogoutModalOpen: boolean;
  setIsLogoutModalOpen: (open: boolean) => void;
  
  isClosedModalOpen: boolean;
  setIsClosedModalOpen: (open: boolean) => void;
  closedMessage: string;
  
  isStatsModalOpen: boolean;
  setIsStatsModalOpen: (open: boolean) => void;
  
  isQrModalOpen: boolean;
  setIsQrModalOpen: (open: boolean) => void;
  qrModalData: { id: string; name: string; status?: string } | null;
  openQrModal: (id: string, name: string, status?: string) => void;
  
  isEditMerchantModalOpen: boolean;
  setIsEditMerchantModalOpen: (open: boolean) => void;
  selectedMerchantId: string | null;
  openEditMerchantModal: (id?: string) => void;
  
  isChangeNameModalOpen: boolean;
  setIsChangeNameModalOpen: (open: boolean) => void;
  selectedChangeNameData: { id: string; oldName: string } | null;
  openChangeNameModal: (id: string, oldName: string) => void;

  isReplaceMerchantModalOpen: boolean;
  setIsReplaceMerchantModalOpen: (open: boolean) => void;
  replaceModalLapakId: string | null;
  replaceModalPresetWaitingId: string | null;
  openReplaceMerchantModal: (lapakId: string, presetWaitingPedagangId?: string) => void;
  
  isEditModalOpen: boolean;
  setIsEditModalOpen: (open: boolean) => void;
  selectedTransactionToEdit: AdminTransaction | null;
  openEditModal: (item: AdminTransaction) => void;
  
  isDeleteModalOpen: boolean;
  setIsDeleteModalOpen: (open: boolean) => void;
  selectedTransactionToDelete: AdminTransaction | null;
  openDeleteModal: (item: AdminTransaction) => void;

  isSettingsModalOpen: boolean;
  setIsSettingsModalOpen: (open: boolean) => void;

  // Selected scan lapak
  selectedLapakId: string | null;
  setSelectedLapakId: (id: string | null) => void;
  returnToAbsensiFlag: boolean;
  setReturnToAbsensiFlag: (flag: boolean) => void;

  // Auth logout
  doLogout: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const QUEUE_STORAGE_KEY = 'pasarmarket_queue';
const FAILED_QUEUE_STORAGE_KEY = 'pasarmarket_failed_queue';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('pasarmarket_user');
    return saved ? JSON.parse(saved) : null;
  });
  
  const [activeView, setActiveView] = useState<ActiveView>(currentUser ? 'viewDashboard' : 'viewLogin');
  
  // Network & Queue State
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [pendingQueue, setPendingQueue] = useState<QueueItem[]>(() => {
    try {
      const saved = localStorage.getItem(QUEUE_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [failedQueue, setFailedQueue] = useState<FailedQueueItem[]>(() => {
    try {
      const saved = localStorage.getItem(FAILED_QUEUE_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const pendingQueueRef = useRef<QueueItem[]>(pendingQueue);
  const failedQueueRef = useRef<FailedQueueItem[]>(failedQueue);
  const isOnlineRef = useRef<boolean>(isOnline);
  const isSyncingRef = useRef<boolean>(false);

  // App Data (hydrated immediately from real Spreadsheet cache saved at login)
  const [masterData, setMasterData] = useState<MasterDataResponse | null>(() => {
    api.cleanupLegacyMockCache();
    return api.getCachedMasterData();
  });
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(() =>
    api.getCachedDashboardData()
  );
  const [attendanceReport, setAttendanceReport] = useState<AttendanceReport | null>(() =>
    api.getCachedAttendanceReport()
  );
  const [kategoriList, setKategoriList] = useState<KategoriList | null>(() =>
    api.getCachedKategoriList()
  );
  const [petugasList, setPetugasList] = useState<string[]>(() =>
    api.getCachedPetugasList()
  );
  const [merchantLists, setMerchantLists] = useState<MerchantListsResponse | null>(() =>
    api.getCachedMerchantLists()
  );

  // Background sync indicators (non-blocking)
  const [isMasterSyncing, setIsMasterSyncing] = useState<boolean>(false);
  const [masterSyncError, setMasterSyncError] = useState<string | null>(null);
  const [attendanceError, setAttendanceError] = useState<string | null>(null);
  const [isKategoriSyncing, setIsKategoriSyncing] = useState<boolean>(false);
  const [isMerchantListsSyncing, setIsMerchantListsSyncing] = useState<boolean>(false);

  const masterFetchInFlightRef = useRef<boolean>(false);
  const kategoriFetchInFlightRef = useRef<boolean>(false);
  const merchantListsFetchInFlightRef = useRef<boolean>(false);
  const hasAutoSyncedOnResumeRef = useRef<boolean>(false);

  // UI / Modal States
  const [isLoadingState, setIsLoadingState] = useState<boolean>(false);
  const [loadingMode, setLoadingMode] = useState<LoadingMode>('INITIAL');
  const [loadingStatusText, setLoadingStatusText] = useState<string>('Memproses...');
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [successCallback, setSuccessCallback] = useState<(() => void) | null>(null);

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState<boolean>(false);
  const [isClosedModalOpen, setIsClosedModalOpen] = useState<boolean>(false);
  const [closedMessage, setClosedMessage] = useState<string>('');
  
  const [isStatsModalOpen, setIsStatsModalOpen] = useState<boolean>(false);
  
  const [isQrModalOpen, setIsQrModalOpen] = useState<boolean>(false);
  const [qrModalData, setQrModalData] = useState<{ id: string; name: string; status?: string } | null>(null);
  
  const [isEditMerchantModalOpen, setIsEditMerchantModalOpen] = useState<boolean>(false);
  const [selectedMerchantId, setSelectedMerchantId] = useState<string | null>(null);
  
  const [isChangeNameModalOpen, setIsChangeNameModalOpen] = useState<boolean>(false);
  const [selectedChangeNameData, setSelectedChangeNameData] = useState<{ id: string; oldName: string } | null>(null);

  const [isReplaceMerchantModalOpen, setIsReplaceMerchantModalOpen] = useState<boolean>(false);
  const [replaceModalLapakId, setReplaceModalLapakId] = useState<string | null>(null);
  const [replaceModalPresetWaitingId, setReplaceModalPresetWaitingId] = useState<string | null>(null);
  
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [selectedTransactionToEdit, setSelectedTransactionToEdit] = useState<AdminTransaction | null>(null);
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState<boolean>(false);
  const [selectedTransactionToDelete, setSelectedTransactionToDelete] = useState<AdminTransaction | null>(null);

  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);

  const [selectedLapakId, setSelectedLapakId] = useState<string | null>(null);
  const [returnToAbsensiFlag, setReturnToAbsensiFlag] = useState<boolean>(false);

  // Sync Queue & Failed Queue to LocalStorage + keep refs fresh
  useEffect(() => {
    pendingQueueRef.current = pendingQueue;
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(pendingQueue));
    } catch {
      // Ignore storage quota errors
    }
  }, [pendingQueue]);

  useEffect(() => {
    failedQueueRef.current = failedQueue;
    try {
      localStorage.setItem(FAILED_QUEUE_STORAGE_KEY, JSON.stringify(failedQueue));
    } catch {
      // Ignore storage quota errors
    }
  }, [failedQueue]);

  useEffect(() => {
    isOnlineRef.current = isOnline;
    if (isOnline && pendingQueueRef.current.length > 0) {
      flushQueueNow();
    }
  }, [isOnline]);

  // Online / Offline Listeners
  useEffect(() => {
    const handleOnline = () => {
      isOnlineRef.current = true;
      setIsOnline(true);
    };
    const handleOffline = () => {
      isOnlineRef.current = false;
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Retry Worker (5 detik hanya sebagai cadangan bila koneksi sempat terputus / antrean tertahan)
  useEffect(() => {
    const timer = setInterval(() => {
      if (isOnlineRef.current && pendingQueueRef.current.length > 0 && !isSyncingRef.current) {
        flushQueueNow();
      }
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Petugas List live on mount (preserves real cache if offline)
  useEffect(() => {
    api.fetchPetugasList()
      .then(list => {
        if (list) setPetugasList(list);
      })
      .catch(err => console.error(err));
  }, []);

  // Auto background sync when reopening app with an already saved login session
  useEffect(() => {
    if (!currentUser || hasAutoSyncedOnResumeRef.current) return;
    hasAutoSyncedOnResumeRef.current = true;
    refreshMasterData();
    refreshKategoriList();
    refreshDashboardData();
    refreshMerchantLists();
  }, [currentUser]);

  // Save Current User
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('pasarmarket_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('pasarmarket_user');
    }
  }, [currentUser]);

  const switchView = (view: ActiveView) => {
    setActiveView(view);
  };

  const flushQueueNow = async () => {
    if (!isOnlineRef.current || pendingQueueRef.current.length === 0 || isSyncingRef.current) {
      return;
    }

    isSyncingRef.current = true;
    setIsSyncing(true);
    let sentAnySuccess = false;

    try {
      while (isOnlineRef.current && pendingQueueRef.current.length > 0) {
        const item = pendingQueueRef.current[0];
        let res: api.SaveTxResult;

        if (item.type === 'RETRIBUSI') {
          res = await api.simpanRetribusi(item.data);
        } else if (item.type === 'MASUK') {
          res = await api.simpanTransMasuk(item.data);
        } else {
          res = await api.simpanTransKeluar(item.data);
        }

        if (res.ok) {
          sentAnySuccess = true;
          const nextPending = pendingQueueRef.current.filter(q => q.id !== item.id);
          pendingQueueRef.current = nextPending;
          setPendingQueue(nextPending);
          try {
            localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(nextPending));
          } catch {
            // ignore
          }
          if (item.type === 'RETRIBUSI') {
            const updatedMaster = api.getCachedMasterData();
            if (updatedMaster) {
              setMasterData({ ...updatedMaster, lapak: { ...updatedMaster.lapak }, paid: { ...updatedMaster.paid } });
            }
          }
        } else if (res.errorType === 'SERVER_REJECTED') {
          // Jangan pernah membuang item yang ditolak server secara diam-diam!
          const nextPending = pendingQueueRef.current.filter(q => q.id !== item.id);
          pendingQueueRef.current = nextPending;
          setPendingQueue(nextPending);
          try {
            localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(nextPending));
          } catch {
            // ignore
          }

          const nowTime = new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit'
          });
          const failedEntry: FailedQueueItem = {
            ...item,
            reason: res.message || 'Server menolak menyimpan transaksi ini.',
            failedAt: nowTime
          };
          const nextFailed = [failedEntry, ...failedQueueRef.current.filter(f => f.id !== item.id)];
          failedQueueRef.current = nextFailed;
          setFailedQueue(nextFailed);
          try {
            localStorage.setItem(FAILED_QUEUE_STORAGE_KEY, JSON.stringify(nextFailed));
          } catch {
            // ignore
          }
        } else {
          // NETWORK_ERROR: tetap simpan di antrean & berhenti sejenak sampai retry 5 detik / online kembali
          const nextPending = [...pendingQueueRef.current];
          if (nextPending[0] && nextPending[0].id === item.id) {
            nextPending[0] = { ...nextPending[0], retry: nextPending[0].retry + 1 };
            if (nextPending.length > 1 && nextPending[0].retry > 3) {
              const delayed = nextPending.shift();
              if (delayed) nextPending.push({ ...delayed, retry: 0 });
            }
          }
          pendingQueueRef.current = nextPending;
          setPendingQueue(nextPending);
          try {
            localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(nextPending));
          } catch {
            // ignore
          }
          break;
        }
      }
    } finally {
      isSyncingRef.current = false;
      setIsSyncing(false);
      if (sentAnySuccess) {
        refreshDashboardData().catch(() => {});
      }
    }
  };

  const addToQueue = (type: QueueItem['type'], data: any) => {
    const newItem: QueueItem = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      type,
      data,
      retry: 0
    };

    // 1. Simpan instan ke state & localStorage antrean
    const nextPending = [...pendingQueueRef.current, newItem];
    pendingQueueRef.current = nextPending;
    setPendingQueue(nextPending);
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(nextPending));
    } catch {
      // ignore
    }

    // 2. Untuk retribusi, langsung tandai lunas & riwayat 5 minggu di cache lokal secara instan
    if (type === 'RETRIBUSI') {
      const updatedMaster = api.markLocalRetribusiPaid(data);
      if (updatedMaster) {
        setMasterData({ ...updatedMaster, lapak: { ...updatedMaster.lapak }, paid: { ...updatedMaster.paid } });
      }
    }

    // 3. Langsung kirim ke server DI BELAKANG LAYAR detik itu juga (0 ms delay)
    setTimeout(() => {
      flushQueueNow();
    }, 0);
  };

  const retryFailedItem = (id: number) => {
    const target = failedQueueRef.current.find(f => f.id === id);
    if (!target) return;

    const nextFailed = failedQueueRef.current.filter(f => f.id !== id);
    failedQueueRef.current = nextFailed;
    setFailedQueue(nextFailed);
    try {
      localStorage.setItem(FAILED_QUEUE_STORAGE_KEY, JSON.stringify(nextFailed));
    } catch {
      // ignore
    }

    const requeued: QueueItem = {
      id: target.id,
      type: target.type,
      data: target.data,
      retry: 0
    };
    const nextPending = [...pendingQueueRef.current, requeued];
    pendingQueueRef.current = nextPending;
    setPendingQueue(nextPending);
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(nextPending));
    } catch {
      // ignore
    }

    setTimeout(() => {
      flushQueueNow();
    }, 0);
  };

  const dismissFailedItem = (id: number) => {
    const nextFailed = failedQueueRef.current.filter(f => f.id !== id);
    failedQueueRef.current = nextFailed;
    setFailedQueue(nextFailed);
    try {
      localStorage.setItem(FAILED_QUEUE_STORAGE_KEY, JSON.stringify(nextFailed));
    } catch {
      // ignore
    }
  };

  const showSuccess = (msg: string, callback?: () => void) => {
    setSuccessMessage(msg);
    setSuccessCallback(() => callback || null);
    setTimeout(() => {
      setSuccessMessage(null);
      if (callback) callback();
    }, 1500);
  };

  const suppressAutoSyncOnResume = () => {
    hasAutoSyncedOnResumeRef.current = true;
  };

  const inferModeFromView = (view: ActiveView): LoadingMode => {
    switch (view) {
      case 'viewRekap':
        return 'REKAP';
      case 'viewAdminPanel':
        return 'ADMIN_LOG';
      case 'viewAbsensi':
        return 'ABSENSI';
      case 'viewLogin':
        return 'LOGIN';
      default:
        return 'GENERAL';
    }
  };

  const setIsLoading = (
    loading: boolean,
    modeOverride?: LoadingMode,
    skipCompleteFlash?: boolean
  ) => {
    if (loading) {
      const nextMode = modeOverride || inferModeFromView(activeView);
      setLoadingMode(nextMode);
      if (nextMode !== 'INITIAL') {
        setLoadingProgress(20);
        if (nextMode === 'LOGIN') {
          setLoadingStatusText('Menghubungi layanan login Google Apps Script...');
        } else if (nextMode === 'REKAP') {
          setLoadingStatusText('Memindai tanggal transaksi terakhir Retribusi...');
        } else if (nextMode === 'LOCK_REKAP') {
          setLoadingStatusText('Memvalidasi kelengkapan antrean transaksi...');
        } else if (nextMode === 'ADMIN_LOG') {
          setLoadingStatusText('Memverifikasi otorisasi & filter tanggal Admin...');
        } else if (nextMode === 'ABSENSI') {
          setLoadingStatusText('Menarik seluruh riwayat Retribusi & data lapak...');
        } else {
          setLoadingStatusText('Menghubungkan ke Google Spreadsheet...');
        }
      }
      setIsLoadingState(true);
    } else {
      if (!skipCompleteFlash) {
        setLoadingProgress(100);
      }
      setIsLoadingState(false);
    }
  };

  // Smooth step progression for contextual loading modes
  useEffect(() => {
    if (!isLoadingState || loadingMode === 'INITIAL') return;

    const stepMessages: Record<Exclude<LoadingMode, 'INITIAL'>, [string, string]> = {
      LOGIN: [
        'Memeriksa nama petugas & password...',
        'Menyiapkan sesi & hak akses...'
      ],
      REKAP: [
        'Mencocokkan riwayat terakhir di sheet RekapHarian...',
        'Menghitung rincian Laba Bersih & status kunci...'
      ],
      LOCK_REKAP: [
        'Menyimpan 6 kolom rekapitulasi ke sheet RekapHarian...',
        'Mencatat jurnal setoran harian & mengunci data...'
      ],
      ADMIN_LOG: [
        'Menarik log Retribusi, TransMasuk & TransKeluar...',
        'Menyusun urutan kronologi transaksi harian...'
      ],
      ABSENSI: [
        'Menghitung persentase kehadiran sejak bergabung...',
        'Mendeteksi daftar belum bayar & peringatan absen...'
      ],
      GENERAL: [
        'Memproses sinkronisasi data ke Google Sheets...',
        'Memperbarui tampilan aplikasi...'
      ]
    };

    const msgs = stepMessages[loadingMode] || stepMessages.GENERAL;

    const t1 = setTimeout(() => {
      setLoadingProgress(58);
      setLoadingStatusText(msgs[0]);
    }, 450);

    const t2 = setTimeout(() => {
      setLoadingProgress(88);
      setLoadingStatusText(msgs[1]);
    }, 1050);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isLoadingState, loadingMode]);

  const loadInitialAppData = async (username?: string): Promise<{ success: boolean; error?: string }> => {
    hasAutoSyncedOnResumeRef.current = true;
    setLoadingMode('INITIAL');
    setIsLoadingState(true);
    setLoadingProgress(10);
    setLoadingStatusText('Menghubungkan ke database...');

    try {
      // 1. Cek status pasar
      setLoadingProgress(25);
      setLoadingStatusText('Memeriksa jadwal & akses pasar...');
      const pasar = await api.cekStatusPasar(username || currentUser?.username);
      if (!pasar.isOpen) {
        setIsLoadingState(false);
        setClosedMessage(pasar.message);
        setIsClosedModalOpen(true);
        return { success: false, error: pasar.message || 'Pasar sedang tutup hari ini.' };
      }

      // 2. Dashboard Stats
      setLoadingProgress(50);
      setLoadingStatusText('Menyinkronkan statistik & saldo hari ini...');
      const dash = await api.fetchDashboardData();
      if (dash) setDashboardData(dash);

      // 3. Master Data (5 hari pasar aktif terakhir)
      setLoadingProgress(75);
      setLoadingStatusText('Mengunduh data lapak & 5 hari pasar terakhir...');
      const master = await api.fetchAllMasterData();
      if (master) {
        setMasterData(master);
        setMasterSyncError(null);
      } else if (!api.getCachedMasterData()) {
        setMasterSyncError('Gagal memuat data lapak dari server.');
      }

      // 4. Kategori
      setLoadingProgress(90);
      setLoadingStatusText('Menyiapkan daftar kategori transaksi...');
      const kat = await api.fetchKategoriList();
      if (kat) setKategoriList(kat);

      setLoadingProgress(100);
      setLoadingStatusText('Siap digunakan!');
      setTimeout(() => {
        setIsLoadingState(false);
        switchView('viewDashboard');
      }, 350);
      return { success: true };

    } catch (err) {
      console.error('Error initial load:', err);
      setIsLoadingState(false);
      return {
        success: false,
        error: 'Gagal memuat data awal dari server. Periksa koneksi internet Anda lalu coba masuk lagi.'
      };
    }
  };

  const refreshMasterData = async () => {
    if (masterFetchInFlightRef.current) return;
    masterFetchInFlightRef.current = true;
    setIsMasterSyncing(true);
    setMasterSyncError(null);
    try {
      const master = await api.fetchAllMasterData();
      if (master) {
        // Lindungi status lunas lokal untuk transaksi retribusi yang masih antre / sedang dikirim
        const pendingRet = pendingQueueRef.current.filter(q => q.type === 'RETRIBUSI');
        if (pendingRet.length > 0) {
          const today = new Date();
          const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
          const todayShort = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}`;

          pendingRet.forEach(q => {
            const isTodayTx = !q.data?.tanggalInput || q.data.tanggalInput === todayIso;
            const ids: string[] = Array.isArray(q.data?.linkedLapak) && q.data.linkedLapak.length > 0
              ? q.data.linkedLapak
              : [q.data?.idLapak];
            ids.forEach(rawId => {
              const id = String(rawId || '').trim();
              if (!id) return;
              if (isTodayTx) master.paid[id] = true;
              const lapak = master.lapak[id];
              if (lapak && Array.isArray(lapak.history)) {
                lapak.history = lapak.history.map(h =>
                  h.tgl === todayShort ? { ...h, status: 1 } : h
                );
              }
            });
          });
          api.saveLocalMasterData(master);
        }
        setMasterData(master);
        setMasterSyncError(null);
      } else {
        setMasterSyncError('Gagal menyinkronkan data lapak dari Spreadsheet.');
      }
    } catch {
      setMasterSyncError('Gagal menyinkronkan data lapak dari Spreadsheet.');
    } finally {
      masterFetchInFlightRef.current = false;
      setIsMasterSyncing(false);
    }
  };

  const refreshKategoriList = async () => {
    if (kategoriFetchInFlightRef.current) return;
    kategoriFetchInFlightRef.current = true;
    setIsKategoriSyncing(true);
    try {
      const kat = await api.fetchKategoriList();
      if (kat) setKategoriList(kat);
    } finally {
      kategoriFetchInFlightRef.current = false;
      setIsKategoriSyncing(false);
    }
  };

  const refreshDashboardData = async () => {
    const dash = await api.fetchDashboardData();
    if (dash) setDashboardData(dash);
  };

  const refreshAttendanceReport = async () => {
    setAttendanceError(null);
    const report = await api.fetchAttendanceReport();
    if (report) {
      setAttendanceReport(report);
      setAttendanceError(null);
    } else {
      setAttendanceError('Gagal mengambil seluruh data retribusi terbaru dari server. Periksa koneksi internet Anda lalu coba muat ulang.');
    }
  };

  const refreshMerchantLists = async () => {
    if (merchantListsFetchInFlightRef.current) return;
    merchantListsFetchInFlightRef.current = true;
    setIsMerchantListsSyncing(true);
    try {
      const lists = await api.fetchMerchantLists();
      if (lists) setMerchantLists(lists);
    } finally {
      merchantListsFetchInFlightRef.current = false;
      setIsMerchantListsSyncing(false);
    }
  };

  const openQrModal = (id: string, name: string, status?: string) => {
    setQrModalData({ id, name, status });
    setIsQrModalOpen(true);
  };

  const openEditMerchantModal = (id?: string) => {
    setSelectedMerchantId(id || selectedLapakId || 'A001');
    setIsEditMerchantModalOpen(true);
  };

  const openChangeNameModal = (id: string, oldName: string) => {
    setSelectedChangeNameData({ id, oldName });
    setIsChangeNameModalOpen(true);
  };

  const openReplaceMerchantModal = (lapakId: string, presetWaitingPedagangId?: string) => {
    setReplaceModalLapakId(lapakId);
    setReplaceModalPresetWaitingId(presetWaitingPedagangId || null);
    setIsReplaceMerchantModalOpen(true);
  };

  const openEditModal = (item: AdminTransaction) => {
    setSelectedTransactionToEdit(item);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (item: AdminTransaction) => {
    setSelectedTransactionToDelete(item);
    setIsDeleteModalOpen(true);
  };

  const doLogout = () => {
    setIsLogoutModalOpen(true);
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        activeView,
        switchView,
        
        pendingQueue,
        failedQueue,
        isSyncing,
        isOnline,
        addToQueue,
        retryFailedItem,
        dismissFailedItem,
        flushQueueNow,
        
        masterData,
        setMasterData,
        dashboardData,
        setDashboardData,
        attendanceReport,
        setAttendanceReport,
        kategoriList,
        petugasList,
        merchantLists,
        isMasterSyncing,
        masterSyncError,
        attendanceError,
        isKategoriSyncing,
        isMerchantListsSyncing,
        
        loadInitialAppData,
        suppressAutoSyncOnResume,
        refreshMasterData,
        refreshKategoriList,
        refreshDashboardData,
        refreshAttendanceReport,
        refreshMerchantLists,
        
        isLoading: isLoadingState,
        setIsLoading,
        loadingMode,
        setLoadingMode,
        loadingStatusText,
        loadingProgress,
        
        successMessage,
        showSuccess,
        
        isLogoutModalOpen,
        setIsLogoutModalOpen,
        
        isClosedModalOpen,
        setIsClosedModalOpen,
        closedMessage,
        
        isStatsModalOpen,
        setIsStatsModalOpen,
        
        isQrModalOpen,
        setIsQrModalOpen,
        qrModalData,
        openQrModal,
        
        isEditMerchantModalOpen,
        setIsEditMerchantModalOpen,
        selectedMerchantId,
        openEditMerchantModal,
        
        isChangeNameModalOpen,
        setIsChangeNameModalOpen,
        selectedChangeNameData,
        openChangeNameModal,

        isReplaceMerchantModalOpen,
        setIsReplaceMerchantModalOpen,
        replaceModalLapakId,
        replaceModalPresetWaitingId,
        openReplaceMerchantModal,
        
        isEditModalOpen,
        setIsEditModalOpen,
        selectedTransactionToEdit,
        openEditModal,
        
        isDeleteModalOpen,
        setIsDeleteModalOpen,
        selectedTransactionToDelete,
        openDeleteModal,

        isSettingsModalOpen,
        setIsSettingsModalOpen,

        selectedLapakId,
        setSelectedLapakId,
        returnToAbsensiFlag,
        setReturnToAbsensiFlag,

        doLogout
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
