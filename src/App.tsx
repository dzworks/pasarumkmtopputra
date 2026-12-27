import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { SyncIndicator } from './components/SyncIndicator';
import { LoadingModal } from './components/modals/LoadingModal';
import { SuccessModal, LogoutModal, ClosedMarketModal } from './components/modals/SuccessModal';
import { StatsModal } from './components/modals/StatsModal';
import { QrModal } from './components/modals/QrModal';
import { EditMerchantModal } from './components/modals/EditMerchantModal';
import { ChangeNameModal } from './components/modals/ChangeNameModal';
import { ReplaceMerchantModal } from './components/modals/ReplaceMerchantModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { BottomNavigation } from './components/BottomNavigation';

import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { ScanView } from './views/ScanView';
import { InputLapakView } from './views/InputLapakView';
import { FormUmumView } from './views/FormUmumView';
import { AbsensiView } from './views/AbsensiView';
import { RekapView } from './views/RekapView';
import { AdminPanelView } from './views/AdminPanelView';
import { ManajemenLapakView } from './views/ManajemenLapakView';
import { DaftarTungguView } from './views/DaftarTungguView';
import { NonAktifView } from './views/NonAktifView';

const MainViewRouter: React.FC = () => {
  const { activeView } = useApp();

  switch (activeView) {
    case 'viewLogin':
      return <LoginView />;
    case 'viewDashboard':
      return <DashboardView />;
    case 'viewScan':
      return <ScanView />;
    case 'viewInputLapak':
      return <InputLapakView />;
    case 'viewInputUmum':
      return <FormUmumView mode="IN" />;
    case 'viewInputOp':
      return <FormUmumView mode="OUT" />;
    case 'viewAbsensi':
      return <AbsensiView />;
    case 'viewRekap':
      return <RekapView />;
    case 'viewAdminPanel':
      return <AdminPanelView />;
    case 'viewManajemenLapak':
      return <ManajemenLapakView />;
    case 'viewDaftarTunggu':
      return <DaftarTungguView />;
    case 'viewNonAktif':
      return <NonAktifView />;
    default:
      return <LoginView />;
  }
};

export default function App() {
  return (
    <AppProvider>
      <div className="min-h-screen bg-gray-100 font-sans text-gray-800 selection:bg-blue-100">
        <SyncIndicator />
        
        {/* Active Page View */}
        <MainViewRouter />

        {/* Floating Frozen Bottom Navigation */}
        <BottomNavigation />

        {/* Global Modals */}
        <LoadingModal />
        <SuccessModal />
        <LogoutModal />
        <ClosedMarketModal />
        <StatsModal />
        <QrModal />
        <EditMerchantModal />
        <ChangeNameModal />
        <ReplaceMerchantModal />
        <SettingsModal />
      </div>
    </AppProvider>
  );
}
