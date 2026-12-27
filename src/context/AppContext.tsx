import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  User,
  ActiveView,
  MasterDataResponse,
  DashboardData,
  AttendanceReport,
  KategoriList,
  QueueItem,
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
  isSyncing: boolean;
  isOnline: boolean;
  addToQueue: (type: QueueItem['type'], data: any) => void;
  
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
    const saved = localStorage.getItem(QUEUE_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });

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

  // Sync Queue to LocalStorage
  useEffect(() => {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(pendingQueue));
  }, [pendingQueue]);

  // Online / Offline Listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync Queue Worker
  useEffect(() => {
    const timer = setInterval(() => {
      processQueue();
    }, 5000);
    return () => clearInterval(timer);
  }, [pendingQueue, isOnline, isSyncing]);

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

  const addToQueue = (type: QueueItem['type'], data: any) => {
    const newItem: QueueItem = {
      id: Date.now(),
      type,
      data,
      retry: 0
    };
    setPendingQueue(prev => [...prev, newItem]);
  };

  const processQueue = async () => {
    if (!isOnline || pendingQueue.length === 0 || isSyncing) return;
    setIsSyncing(true);

    const item = pendingQueue[0];
    try {
      if (item.type === 'RETRIBUSI') {
        await api.simpanRetribusi(item.data);
        const updatedMaster = api.getCachedMasterData();
        if (updatedMaster) setMasterData(updatedMaster);
      } else if (item.type === 'MASUK') {
        await api.simpanTransMasuk(item.data);
      } else if (item.type === 'KELUAR') {
        await api.simpanTransKeluar(item.data);
      }
      setPendingQueue(prev => prev.slice(1));
    } catch (err) {
      console.error('Failed to sync queue item:', err);
      // Increment retry or move to back if repeatedly failed
      setPendingQueue(prev => {
        const updated = [...prev];
        if (updated[0]) {
          updated[0].retry += 1;
          if (updated[0].retry > 3) {
            const failed = updated.shift();
            if (failed) updated.push(failed);
          }
        }
        return updated;
      });
    } finally {
      setIsSyncing(false);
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
        isSyncing,
        isOnline,
        addToQueue,
        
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
