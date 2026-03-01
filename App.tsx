import React, { useState, useEffect, useRef } from 'react';
import { HashRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell, LayoutGrid, History, FileText, Settings, Wallet, RefreshCw, Shield, Eye, VolumeX, Wifi, WifiOff
} from 'lucide-react';

import { Transaction, Currency, TransactionType, Account } from './types';
import { supabase } from './lib/supabase';
import { saveAutoBackup } from './services/backupService';
import { checkLicense, activateLicense } from './services/licenseService';
import { requestNotificationPermissions, initNotifications } from './services/notificationService';
import { fetchBalanceThresholds, subscribeToSettings, BalanceThresholds, generateSafeUUID } from './services/supabaseService';
import { calculateBalances } from './services/transactionService';

// Contexts & Hooks
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { useOfflineSync } from './src/hooks/useOfflineSync';
import { useTransactions } from './src/hooks/useTransactions';

// Views
import { DashboardView } from './src/views/DashboardView';
import { HistoryView } from './src/views/HistoryView';
import { SettingsView } from './src/views/SettingsView';
import { ClosingView } from './src/views/ClosingView';
import { TransactionFormView } from './src/views/TransactionFormView';
import { AuthView } from './src/views/AuthView';
import { SplashView } from './src/views/SplashView';
import { LicenseActivationView } from './src/views/LicenseActivationView';

const ACCOUNTS: Account[] = [
  { id: 'cash', name: 'Efectivo', type: 'CASH' },
  { id: 'digital', name: 'Digital', type: 'DIGITAL' }
];

const AnimatedView = ({ children }: { children: React.ReactNode }) => (
  <div className="w-full h-full flex flex-col flex-1">
    {children}
  </div>
);

const MainApp: React.FC = () => {
  const { user, authLoading } = useAuth();
  const { isOnline, isServiceAvailable, isSyncing, syncCount, toastMessage, setToastMessage } = useOfflineSync();

  const [showSplash, setShowSplash] = useState(true);
  const [isLicensed, setIsLicensed] = useState<boolean | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');

  // Low Balance Alert Thresholds
  const [thresholds, setThresholds] = useState<BalanceThresholds>({
    cash: { cup: 200000, usd: 500 },
    digital: { cup: 50000, usd: 100 }
  });

  const playNotification = () => {
    setToastMessage("🔔 Nueva actividad detectada");
    const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
    audio.volume = 0.5;
    audio.play().catch(e => console.log("Audio play failed - user interaction required"));
    setTimeout(() => setToastMessage(null), 3000);
  };

  const notifySys = () => { };

  const {
    transactions,
    isLoadingTransactions,
    refresh,
    addTransaction,
    editTransaction,
    removeTransaction,
    resetAllData
  } = useTransactions(
    notificationsEnabled,
    playNotification,
    notifySys
  );

  const isMutatingRef = useRef(false);

  // Deep Clean: Calculate balances locally based purely on the array of loaded transactions
  // This is rock solid mathematically as long as the transactions array is correct.
  const globalBalances = React.useMemo(() => {
    let filteredList = transactions;
    if (selectedAccountId !== 'all') {
      filteredList = transactions.filter(t => t.accountId === selectedAccountId);
    }
    return calculateBalances(filteredList);
  }, [transactions, selectedAccountId]);

  const isLoadingBalances = isLoadingTransactions;

  // Form states hoisted for simple sharing (could also be kept inside TransactionForm if we didn't need to pass editing state in from History)
  // To simplify router, we can actually pass this state locally, but since user can click "edit" from History, let's keep it here or use location state.
  const [txType, setTxType] = useState<TransactionType>('INCOME');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('CUP');
  const [note, setNote] = useState('');
  const [targetAccount, setTargetAccount] = useState<string>('cash');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  // Auto-dismiss splash screen and check license
  useEffect(() => {
    const verify = async () => {
      const info = await checkLicense();
      setIsLicensed(info.isValid);
      setTimeout(() => setShowSplash(false), 2000);
    };
    verify();

    requestNotificationPermissions();
    initNotifications();
  }, []);

  // Load thresholds from Supabase
  useEffect(() => {
    fetchBalanceThresholds().then(setThresholds);
    const channel = subscribeToSettings(data => {
      setThresholds(data);
      setToastMessage("⚙️ Límites de alerta actualizados");
      setTimeout(() => setToastMessage(null), 3000);
    });
    return () => { channel.unsubscribe(); };
  }, []);

  // Automatic Daily Backup (Filesystem)
  useEffect(() => {
    if (!user || transactions.length === 0) return;
    const timer = setTimeout(() => saveAutoBackup(transactions), 10000);
    return () => clearTimeout(timer);
  }, [transactions, user]);

  // Actions
  const handleAdjustBalance = async (targetCurrency: Currency) => {
    if (user?.role !== 'ADMIN') return;
    alert("El arqueo de caja se realizará desde el listado de transacciones. (En una futura actualización)");
  };

  const openTransactionForm = (type: TransactionType) => {
    if (user?.role === 'VIEWER') {
      alert("Modo Espectador: No tienes permisos para realizar transacciones.");
      return;
    }
    setEditingTransaction(null);
    setAmount('');
    setNote('');
    setTxType(type);
    setTargetAccount(selectedAccountId === 'all' ? 'cash' : selectedAccountId);
    navigate('/form');
  };

  const openEditForm = (tx: Transaction) => {
    if (user?.role === 'VIEWER') {
      alert("Modo Espectador: No tienes permisos para editar transacciones.");
      return;
    }
    setEditingTransaction(tx);
    setAmount(tx.amount.toString());
    setCurrency(tx.currency);
    setNote(tx.note || '');
    setTxType(tx.type);
    setTargetAccount(tx.accountId || 'cash');
    navigate('/form');
  };

  const handleSaveTransaction = async () => {
    const normalizedAmount = amount.replace(',', '.');
    if (!normalizedAmount || isNaN(Number(normalizedAmount))) return;
    if (user?.role === 'VIEWER' || !user) return;

    isMutatingRef.current = true;

    if (editingTransaction) {
      const updatedTx: Transaction = {
        ...editingTransaction,
        amount: parseFloat(normalizedAmount),
        currency,
        type: txType,
        note: note || (txType === 'INCOME' ? 'Ingreso General' : 'Gasto General'),
        accountId: targetAccount,
      };

      // Await save before unblocking
      try {
        await editTransaction(updatedTx, editingTransaction);
      } catch (e) { console.error(e); }
      setEditingTransaction(null);
    } else {
      const tempId = generateSafeUUID();
      const newTx: Transaction = {
        id: tempId,
        amount: parseFloat(normalizedAmount),
        currency,
        type: txType,
        note: note || (txType === 'INCOME' ? 'Ingreso General' : 'Gasto General'),
        date: new Date().toISOString(),
        accountId: targetAccount,
      };

      // Await save before unblocking
      try {
        await addTransaction(newTx);
      } catch (e) { console.error(e); }
    }

    isMutatingRef.current = false;
    setAmount('');
    setNote('');
  };

  const handleRemoveTransaction = async (id: string) => {
    isMutatingRef.current = true;
    try {
      await removeTransaction(id);
    } catch (e) { console.error(e); }

    isMutatingRef.current = false;
  };

  const handleResetData = async () => {
    if (user?.role !== 'ADMIN') return;
    const confirm1 = window.confirm("⚠️ ¿ESTÁS SEGURO?\n\nEsta acción borrará TODAS las transacciones de la base de datos permanentemente.\n\nNo se puede deshacer.");
    if (!confirm1) return;
    const confirm2 = window.prompt("⚠️ ULTIMA ADVERTENCIA\n\nEscribe 'BORRAR' para confirmar la eliminación de todos los datos.");
    if (confirm2 !== 'BORRAR') {
      alert("Operación cancelada.");
      return;
    }
    try {
      await resetAllData();
      alert("✅ Todos los datos han sido borrados.");
    } catch (e) {
      alert("Error al borrar los datos.");
    }
  };

  // Export/Import
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleExportData = () => {
    if (user?.role === 'VIEWER') return;
    const dataStr = JSON.stringify(transactions, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const date = new Date().toISOString().split('T')[0];
    link.download = `CajaFlow_Respaldo_${date}.json`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportData = async (event: React.ChangeEvent<HTMLInputElement>) => {
    alert("Por favor use la versión en la nube para sincronizar historiales masivos.");
  };

  const handleActivateApp = async (key: string) => {
    const result = await activateLicense(key);
    if (result.success) {
      setToastMessage("✅ Licencia activada correctamente");
      setIsLicensed(true);
      return true;
    } else {
      alert(result.message);
      return false;
    }
  };

  if (showSplash || authLoading) return <SplashView />;
  if (isLicensed === false) return <LicenseActivationView handleActivate={handleActivateApp} />;
  if (!user) return <AuthView />;

  return (
    <div className="relative flex h-full min-h-[100dvh] w-full flex-col max-w-[480px] mx-auto bg-white dark:bg-gray-900 shadow-2xl overflow-hidden text-gray-900 dark:text-gray-100 font-sans">

      {/* SYNC NOTIFICATION BAR (Top fixed bar instead of floating toast) */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className={`w-full text-white text-[11px] uppercase tracking-widest font-bold py-1.5 flex items-center justify-center gap-2 z-30 ${toastMessage.includes('detectada') ? 'bg-blue-600' : 'bg-emerald-600'}`}
          >
            {toastMessage.includes('detectada') ? <Bell size={14} /> : <RefreshCw size={14} className={toastMessage.includes('sincronizad') ? '' : 'animate-spin'} />}
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Navigation Bar */}
      <div className="flex items-center bg-white dark:bg-gray-900 px-4 py-3 justify-between sticky top-0 z-20 border-b border-gray-100 dark:border-gray-800 transition-all" style={{ paddingTop: 'calc(12px + env(safe-area-inset-top))' }}>
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center border border-blue-100 dark:border-blue-900 bg-blue-50 dark:bg-blue-900/30`}>
            {user.role === 'ADMIN' ? <Shield size={20} className="text-blue-600" /> : <Eye size={20} className="text-gray-400" />}
          </div>
          <div className="max-w-[150px]">
            <p className="text-gray-500 dark:text-gray-400 text-[10px] font-bold uppercase tracking-wider">
              {user.role === 'ADMIN' && 'ADMIN'}
              {user.role === 'MANAGER' && 'JEFE CAJA'}
              {user.role === 'VIEWER' && 'OBSERVADOR'}
            </p>
            <h2 className="text-sm font-bold leading-tight truncate">{user.name}</h2>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isSyncing ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-500">
              <RefreshCw size={14} className="animate-spin" />
              <span className="text-[10px] font-bold uppercase tracking-tight">Sincronizando</span>
            </div>
          ) : (
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-colors ${isOnline && isServiceAvailable ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-500' : (isOnline ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-500' : 'bg-rose-50 dark:bg-rose-900/30 text-rose-500')}`}>
              {!isOnline ? (
                <>
                  <WifiOff size={14} strokeWidth={2.5} />
                  <span className="text-[10px] font-bold uppercase tracking-tight">Local</span>
                </>
              ) : !isServiceAvailable ? (
                <>
                  <Wifi size={14} strokeWidth={2.5} />
                  <span className="text-[10px] font-bold uppercase tracking-tight">Limitado</span>
                </>
              ) : (
                <>
                  <Wifi size={14} strokeWidth={2.5} />
                  <span className="text-[10px] font-bold uppercase tracking-tight">Online</span>
                </>
              )}
            </div>
          )}

          <button
            onClick={() => setNotificationsEnabled(!notificationsEnabled)}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            {notificationsEnabled ? <Bell size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full bg-gray-50/50 dark:bg-gray-900/50 relative overflow-hidden">
        <Routes location={location}>
          <Route path="/" element={
            <AnimatedView>
              <DashboardView
                transactions={transactions}
                isLoadingTransactions={isLoadingTransactions}
                selectedAccountId={selectedAccountId}
                targetAccount={targetAccount}
                setTargetAccount={setSelectedAccountId}
                accounts={ACCOUNTS}
                openTransactionForm={openTransactionForm}
                handleAdjustBalance={handleAdjustBalance}
                thresholds={thresholds}
                isSyncing={isSyncing}
                isOnline={isOnline}
                refresh={refresh}
                onEdit={openEditForm}
                onDelete={handleRemoveTransaction}
                globalBalances={globalBalances}
                isLoadingBalances={isLoadingBalances}
              />
            </AnimatedView>
          } />
          <Route path="/history" element={
            <AnimatedView>
              <HistoryView
                transactions={transactions}
                isLoadingTransactions={isLoadingTransactions}
                accounts={ACCOUNTS}
                selectedAccountId={selectedAccountId}
                setTargetAccount={setSelectedAccountId}
                onEdit={openEditForm}
                onDelete={handleRemoveTransaction}
                onExport={handleExportData}
                onImport={handleImportData}
                fileInputRef={fileInputRef}
                globalBalances={globalBalances}
              />
            </AnimatedView>
          } />
          <Route path="/closing" element={
            <AnimatedView>
              <ClosingView
                transactions={transactions}
                accounts={ACCOUNTS}
                selectedAccountId={selectedAccountId}
                setTargetAccount={setSelectedAccountId}
                onEdit={openEditForm}
                onDelete={handleRemoveTransaction}
              />
            </AnimatedView>
          } />
          <Route path="/settings" element={
            <AnimatedView>
              <SettingsView
                thresholds={thresholds}
                notificationsEnabled={notificationsEnabled}
                setNotificationsEnabled={setNotificationsEnabled}
                handleResetData={handleResetData}
                handleActivateLicense={handleActivateApp}
                isLicensed={isLicensed}
              />
            </AnimatedView>
          } />
          <Route path="/form" element={
            <AnimatedView>
              <TransactionFormView
                transactions={transactions}
                txType={txType}
                setTxType={setTxType}
                amount={amount}
                setAmount={setAmount}
                currency={currency}
                setCurrency={setCurrency}
                note={note}
                setNote={setNote}
                targetAccount={targetAccount}
                setTargetAccount={setTargetAccount}
                accounts={ACCOUNTS}
                handleSaveTransaction={handleSaveTransaction}
                editingTransaction={editingTransaction}
                globalBalances={globalBalances}
              />
            </AnimatedView>
          } />
        </Routes>
      </main>

      {/* Bottom Navigation */}
      {location.pathname !== '/form' && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 px-6 pt-3 pb-safe flex justify-between items-center z-30 transition-all">
          <button onClick={() => navigate('/')} className={`flex flex-col items-center gap-1.5 transition-colors ${location.pathname === '/' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}>
            <LayoutGrid size={24} strokeWidth={location.pathname === '/' ? 2.5 : 2} />
            <span className="text-[10px] font-bold tracking-wide">Inicio</span>
          </button>
          <button onClick={() => navigate('/history')} className={`flex flex-col items-center gap-1.5 transition-colors ${location.pathname === '/history' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}>
            <History size={24} strokeWidth={location.pathname === '/history' ? 2.5 : 2} />
            <span className="text-[10px] font-bold tracking-wide">Registro</span>
          </button>
          <button onClick={() => navigate('/closing')} className={`flex flex-col items-center gap-1.5 transition-colors ${location.pathname === '/closing' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}>
            <FileText size={24} strokeWidth={location.pathname === '/closing' ? 2.5 : 2} />
            <span className="text-[10px] font-bold tracking-wide">Cierre</span>
          </button>
          <button onClick={() => navigate('/settings')} className={`flex flex-col items-center gap-1.5 transition-colors ${location.pathname === '/settings' ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}>
            <Settings size={24} strokeWidth={location.pathname === '/settings' ? 2.5 : 2} />
            <span className="text-[10px] font-bold tracking-wide">Ajustes</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <MainApp />
      </HashRouter>
    </AuthProvider>
  );
}