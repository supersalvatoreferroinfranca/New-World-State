import React, { useState, useEffect, useCallback } from 'react';
import {
  Coins,
  Users,
  ArrowRightLeft,
  Store,
  Settings,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Search,
  ShieldCheck,
  KeyRound,
  SlidersHorizontal,
  Sparkles,
  Edit3,
  X
} from 'lucide-react';
import { safeFetch } from '../../services/api';
import type {
  MondialConfig,
  MondialAdminDashboardData,
  MondialAdminWalletSummary
} from '../../types/mondial';

interface AdminMondialTabProps {
  adminPassword: string;
  onConfigUpdated?: (cfg: MondialConfig) => void;
}

export default function AdminMondialTab({ adminPassword, onConfigUpdated }: AdminMondialTabProps) {
  const [dashboard, setDashboard] = useState<MondialAdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [workerUpgradeNotice, setWorkerUpgradeNotice] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Settings form state
  const [initialBalanceInput, setInitialBalanceInput] = useState<string>('10000');
  const [referralBonusInput, setReferralBonusInput] = useState<string>('5000');
  const [referralTargetInput, setReferralTargetInput] = useState<string>('50');
  const [isSavingSettings, setIsSavingSettings] = useState<boolean>(false);

  // Sync endowment state & inline modal
  const [showSyncConfirm, setShowSyncConfirm] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Wallets table search
  const [walletSearch, setWalletSearch] = useState<string>('');

  // Balance adjustment modal state
  const [adjustTarget, setAdjustTarget] = useState<MondialAdminWalletSummary | null>(null);
  const [adjustDirection, setAdjustDirection] = useState<'credit' | 'debit'>('credit');
  const [adjustAmount, setAdjustAmount] = useState<string>('');
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [isAdjusting, setIsAdjusting] = useState<boolean>(false);

  // Reset PIN modal state
  const [resetPinTarget, setResetPinTarget] = useState<MondialAdminWalletSummary | null>(null);
  const [isResettingPin, setIsResettingPin] = useState<boolean>(false);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 6500);
  }, []);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setWorkerUpgradeNotice(false);
    try {
      const res = await safeFetch('/api/admin/mondial/dashboard', {
        headers: {
          'x-admin-password': adminPassword
        }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || `Errore HTTP ${res.status}`);
      }
      if (!data?.success || !data?.settings || !data?.stats) {
        setWorkerUpgradeNotice(true);
        return;
      }

      setDashboard({
        settings: data.settings,
        stats: data.stats,
        wallets: Array.isArray(data.wallets) ? data.wallets : [],
        recent_transactions: Array.isArray(data.recent_transactions) ? data.recent_transactions : []
      });
      setInitialBalanceInput(String(data.settings.initial_balance ?? 10000));
      setReferralBonusInput(String(data.settings.referral_bonus_amount ?? 5000));
      setReferralTargetInput(String(data.settings.referral_target_count ?? 50));
      if (onConfigUpdated) {
        onConfigUpdated(data.settings);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Impossibile caricare la Dashboard Mondial.');
    } finally {
      setIsLoading(false);
    }
  }, [adminPassword, onConfigUpdated]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const initVal = Number(initialBalanceInput);
    const bonusVal = Number(referralBonusInput);
    const targetVal = parseInt(referralTargetInput, 10);

    if (!Number.isFinite(initVal) || initVal < 0 || initVal > 100000000) {
      showToast('error', 'La dotazione iniziale deve essere un numero compreso tra 0 e 100.000.000 Ɱ.');
      return;
    }
    if (!Number.isFinite(bonusVal) || bonusVal < 0 || bonusVal > 100000000) {
      showToast('error', 'Il bonus inviti deve essere compreso tra 0 e 100.000.000 Ɱ.');
      return;
    }
    if (!Number.isFinite(targetVal) || targetVal < 1 || targetVal > 10000) {
      showToast('error', 'La soglia cittadini invitati deve essere un intero tra 1 e 10.000.');
      return;
    }

    setIsSavingSettings(true);
    try {
      const res = await safeFetch('/api/admin/mondial/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': adminPassword
        },
        body: JSON.stringify({
          initial_balance: Math.round(initVal * 100) / 100,
          referral_bonus_amount: Math.round(bonusVal * 100) / 100,
          referral_target_count: targetVal
        })
      });
      const data = await res.json();
      const savedCfg = data?.config || data?.settings;
      if (!res.ok || !data?.success || !savedCfg) {
        if (data?.message === 'Fallback OK') {
          setWorkerUpgradeNotice(true);
          return;
        }
        throw new Error(data?.message || 'Salvataggio impostazioni non riuscito.');
      }
      showToast(
        'success',
        `Impostazioni salvate! Nuova dotazione di ingresso: ${Number(savedCfg.initial_balance).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ.`
      );
      if (onConfigUpdated) {
        onConfigUpdated(savedCfg);
      }
      await loadDashboard();
    } catch (err: any) {
      showToast('error', err?.message || 'Errore durante il salvataggio delle impostazioni.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleConfirmSyncEndowment = async () => {
    setIsSyncing(true);
    try {
      const res = await safeFetch('/api/admin/mondial/sync-endowment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': adminPassword
        },
        body: JSON.stringify({})
      });
      const data = await res.json();
      const updatedCount = data?.walletsUpdated ?? data?.upgraded_wallets;
      const creditedAmt = data?.totalCredited ?? data?.total_credited ?? 0;
      if (!res.ok || !data?.success || updatedCount === undefined) {
        if (data?.message === 'Fallback OK') {
          setWorkerUpgradeNotice(true);
          setShowSyncConfirm(false);
          return;
        }
        throw new Error(data?.message || 'Allineamento non riuscito.');
      }
      setShowSyncConfirm(false);
      showToast(
        'success',
        updatedCount > 0
          ? `Allineati ${updatedCount} portafogli con +${Number(creditedAmt).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ totali.`
          : 'Tutti i portafogli esistenti risultano già allineati alla dotazione attuale.'
      );
      await loadDashboard();
    } catch (err: any) {
      setShowSyncConfirm(false);
      showToast('error', err?.message || 'Errore durante l\'allineamento dei portafogli.');
    } finally {
      setIsSyncing(false);
    }
  };

  const openAdjustModal = (wallet: MondialAdminWalletSummary) => {
    setAdjustTarget(wallet);
    setAdjustDirection('credit');
    setAdjustAmount('');
    setAdjustReason('');
    setAdjustError(null);
  };

  const handleSubmitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setAdjustError(null);

    const amt = Number(adjustAmount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > 10000000) {
      setAdjustError('Inserisci un importo valido compreso tra 0,01 e 10.000.000 Ɱ.');
      return;
    }
    const cleanReason = adjustReason.trim();
    if (cleanReason.length < 3) {
      setAdjustError('Inserisci una motivazione ufficiale (almeno 3 caratteri).');
      return;
    }

    const signedDelta = adjustDirection === 'debit' ? -Math.abs(amt) : Math.abs(amt);
    if (adjustDirection === 'debit' && amt > adjustTarget.balance) {
      setAdjustError(`Impossibile addebitare ${amt.toFixed(2)} Ɱ: saldo attuale ${adjustTarget.balance.toFixed(2)} Ɱ.`);
      return;
    }

    setIsAdjusting(true);
    try {
      const res = await safeFetch('/api/admin/mondial/adjust-balance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': adminPassword
        },
        body: JSON.stringify({
          citizenId: adjustTarget.citizen_id,
          deltaAmount: Math.round(signedDelta * 100) / 100,
          reason: cleanReason
        })
      });
      const data = await res.json();
      const updatedBal = data?.newBalance ?? data?.wallet?.balance;
      if (!res.ok || !data?.success || updatedBal === undefined) {
        if (data?.message === 'Fallback OK') {
          setWorkerUpgradeNotice(true);
          setAdjustTarget(null);
          return;
        }
        throw new Error(data?.message || 'Rettifica saldo non riuscita.');
      }

      const targetName = adjustTarget.citizen_name;
      setAdjustTarget(null);
      showToast(
        'success',
        `Saldo di ${targetName} aggiornato a ${Number(updatedBal).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ.`
      );
      await loadDashboard();
    } catch (err: any) {
      setAdjustError(err?.message || 'Errore durante la rettifica del saldo.');
    } finally {
      setIsAdjusting(false);
    }
  };

  const handleConfirmResetPin = async () => {
    if (!resetPinTarget) return;
    setIsResettingPin(true);
    try {
      const res = await safeFetch('/api/admin/mondial/reset-pin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': adminPassword
        },
        body: JSON.stringify({
          citizenId: resetPinTarget.citizen_id
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        if (data?.message === 'Fallback OK' || res.status === 404) {
          setWorkerUpgradeNotice(true);
          setResetPinTarget(null);
          return;
        }
        throw new Error(data?.message || 'Azzeramento PIN non riuscito.');
      }
      const targetName = resetPinTarget.citizen_name;
      setResetPinTarget(null);
      showToast(
        'success',
        `PIN di ${targetName} azzerato. Il cittadino potrà ora impostare un nuovo PIN senza inserire quello vecchio.`
      );
      await loadDashboard();
    } catch (err: any) {
      setResetPinTarget(null);
      showToast('error', err?.message || 'Errore durante l\'azzeramento del PIN.');
    } finally {
      setIsResettingPin(false);
    }
  };

  const filteredWallets = (dashboard?.wallets || []).filter((w) => {
    const q = walletSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (w.citizen_name || '').toLowerCase().includes(q) ||
      (w.citizen_code || '').toLowerCase().includes(q) ||
      (w.email || '').toLowerCase().includes(q)
    );
  });

  const stats = dashboard?.stats;
  const settings = dashboard?.settings;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* HEADER */}
      <div className="bg-gradient-to-br from-[#0a1c3e] via-[#0f2858] to-[#071530] text-white rounded-2xl p-6 border border-[#c5a880]/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#c5a880]/20 border border-[#c5a880]/40 text-[#c5a880] flex items-center justify-center shrink-0">
            <Coins className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#c5a880] font-bold">
              Tesoreria &amp; Politica Monetaria Solidale
            </span>
            <h2 className="text-xl font-serif font-bold text-white mt-0.5">
              Dashboard Amministrativa Mondial (Ɱ)
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Configura la dotazione iniziale fornita ad ogni nuovo cittadino, monitora la massa circolante su PostgreSQL Neon, allinea i portafogli preesistenti e gestisci eventuali rettifiche di tesoreria.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={isLoading}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white flex items-center gap-2 cursor-pointer self-start md:self-center shrink-0"
        >
          <RefreshCw className={`w-4 h-4 text-[#c5a880] ${isLoading ? 'animate-spin' : ''}`} />
          <span>Aggiorna Dati</span>
        </button>
      </div>

      {/* TOAST / FEEDBACK */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STALE WORKER NOTICE */}
      {workerUpgradeNotice && (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-sm">Aggiornamento Server Remoto Richiesto</p>
            <p className="text-amber-900/90 leading-relaxed">
              Le nuove rotte amministrative Mondial sono state configurate nell&apos;applicazione, ma l&apos;endpoint remoto su Cloudflare non le espone ancora. Pubblica l&apos;aggiornamento del worker su Cloudflare per attivare il salvataggio e la gestione live dal pannello remoto.
            </p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={loadDashboard}
            className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 font-bold cursor-pointer"
          >
            Riprova
          </button>
        </div>
      )}

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] uppercase font-bold tracking-wider text-slate-400">
            <span>Dotazione Base Attuale</span>
            <Sparkles className="w-4 h-4 text-[#c5a880]" />
          </div>
          <div className="text-2xl font-mono font-black text-[#0a1c3e] tabular-nums">
            {(settings?.initial_balance ?? 10000).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
          </div>
          <div className="text-[11px] text-slate-500">
            Bonus +{Number(settings?.referral_bonus_amount ?? 5000).toLocaleString('it-IT')} Ɱ ogni {settings?.referral_target_count ?? 50} inviti
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] uppercase font-bold tracking-wider text-slate-400">
            <span>Massa Monetaria &amp; Conti</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-mono font-black text-emerald-700 tabular-nums">
            {(stats?.total_supply ?? 0).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
          </div>
          <div className="text-[11px] text-slate-500">
            {stats?.total_wallets ?? 0} portafogli attivi • {stats?.uninitialized_citizens_count ?? 0} approvati in attesa di apertura
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] uppercase font-bold tracking-wider text-slate-400">
            <span>Volume Scambi P2P</span>
            <ArrowRightLeft className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-mono font-black text-indigo-900 tabular-nums">
            {(stats?.p2p_volume ?? 0).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
          </div>
          <div className="text-[11px] text-slate-500">
            {stats?.p2p_transactions_count ?? 0} transazioni dirette / baratto eseguite
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] uppercase font-bold tracking-wider text-slate-400">
            <span>Bacheca Annunci Baratto</span>
            <Store className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-mono font-black text-slate-900 tabular-nums">
            {stats?.active_listings_count ?? 0} <span className="text-sm font-sans font-semibold text-slate-500">attivi</span>
          </div>
          <div className="text-[11px] text-slate-500">
            {stats?.completed_listings_count ?? 0} annunci completati nel circuito
          </div>
        </div>
      </div>

      {/* POLICY CONFIGURATOR + ENDOWMENT SYNC */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveSettings}
          className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-5"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <Settings className="w-5 h-5 text-[#0a1c3e]" />
            <div>
              <h3 className="text-sm font-bold text-[#0a1c3e]">
                Parametri Dotazione Iniziale e Segnalazioni
              </h3>
              <p className="text-[11px] text-slate-500">
                Ogni modifica si applica immediatamente ai nuovi portafogli e viene riflessa sul portale pubblico.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Dotazione Base Iniziale Cittadino (Ɱ) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100000000"
                required
                value={initialBalanceInput}
                onChange={(e) => setInitialBalanceInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-sm font-bold text-[#0a1c3e] bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
              />
              <div className="flex flex-wrap gap-2 mt-2">
                {[5000, 10000, 15000, 20000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setInitialBalanceInput(String(preset))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition cursor-pointer ${
                      Number(initialBalanceInput) === preset
                        ? 'bg-[#0a1c3e] text-white border-[#0a1c3e]'
                        : 'bg-slate-50 hover:bg-amber-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {preset.toLocaleString('it-IT')} Ɱ
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Bonus Segnalazioni (Ɱ) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100000000"
                  required
                  value={referralBonusInput}
                  onChange={(e) => setReferralBonusInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-sm font-bold text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Soglia Cittadini Invitati *
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  max="10000"
                  required
                  value={referralTargetInput}
                  onChange={(e) => setReferralTargetInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-sm font-bold text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100">
            <span className="text-[11px] text-slate-400">
              {settings?.updated_at
                ? `Ultimo aggiornamento: ${new Date(settings.updated_at).toLocaleString('it-IT')}`
                : 'Configurazione attiva in banca dati'}
            </span>
            <button
              type="submit"
              disabled={isSavingSettings}
              className="min-h-[42px] px-5 py-2.5 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              {isSavingSettings ? 'Salvataggio...' : 'Salva Impostazioni Dotazione'}
            </button>
          </div>
        </form>

        {/* ENDOWMENT SYNC CARD */}
        <div className="lg:col-span-5 bg-amber-50/70 rounded-2xl p-6 border border-amber-200 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-400/25 text-amber-900 flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-amber-950">
                  Allinea Portafogli Esistenti
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Operazione Idempotente Certificata
                </span>
              </div>
            </div>

            <p className="text-xs text-amber-950/90 leading-relaxed">
              Se alcuni cittadini hanno già aperto il portafoglio con una dotazione iniziale inferiore (es. <strong>5.000 Ɱ</strong>), questa funzione calcola la differenza rispetto alla quota attuale (<strong>{(settings?.initial_balance ?? 10000).toLocaleString('it-IT')} Ɱ</strong>) ed accredita solo l&apos;importo mancante.
            </p>

            <div className="bg-white/80 border border-amber-200/80 rounded-xl p-3 text-[11px] text-slate-700 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Protezione anti-doppio accredito attiva</span>
              </div>
              <p className="text-slate-600">
                Ogni adeguamento viene registrato sul registro pubblico con causale trasparente e non verrà mai ripetuto due volte sullo stesso conto.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSyncConfirm(true)}
            disabled={isSyncing}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer shadow-xs disabled:opacity-50"
          >
            Allinea Portafogli Esistenti a {(settings?.initial_balance ?? 10000).toLocaleString('it-IT')} Ɱ
          </button>
        </div>
      </div>

      {/* CITIZEN WALLETS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0a1c3e]">
              Portafogli Attivi dei Cittadini ({filteredWallets.length})
            </h3>
            <p className="text-[11px] text-slate-500">
              Visualizza i saldi reali e applica eventuali rettifiche di tesoreria tracciate nel registro
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={walletSearch}
              onChange={(e) => setWalletSearch(e.target.value)}
              placeholder="Cerca per nome, codice o email..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50/70 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-4">Cittadino</th>
                <th className="py-3.5 px-4 font-mono">Codice Cittadino</th>
                <th className="py-3.5 px-4 text-right">Saldo Attuale (Ɱ)</th>
                <th className="py-3.5 px-4 text-center">PIN Sicurezza</th>
                <th className="py-3.5 px-4 text-center">Inviti Riconosciuti</th>
                <th className="py-3.5 px-4 text-right">Gestione</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && !dashboard ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-slate-300" />
                    Caricamento portafogli Mondial in corso...
                  </td>
                </tr>
              ) : filteredWallets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Nessun portafoglio trovato con i filtri selezionati.
                  </td>
                </tr>
              ) : (
                filteredWallets.map((w) => (
                  <tr key={w.citizen_id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{w.citizen_name}</div>
                      {w.email && <div className="text-[11px] text-slate-400">{w.email}</div>}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-[#0a1c3e]">
                      {w.citizen_code}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-black text-slate-900 tabular-nums">
                      {Number(w.balance).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {w.has_pin ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <KeyRound className="w-3 h-3" /> Attivo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                          Non impostato
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      <span className="font-bold text-slate-700">{w.referral_count}</span>
                      <span className="text-slate-400"> / {settings?.referral_target_count ?? 50}</span>
                      {w.referral_bonus_awarded && (
                        <span className="ml-1.5 text-[10px] font-bold text-emerald-700">(Bonus OK)</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {w.has_pin && (
                          <button
                            type="button"
                            onClick={() => setResetPinTarget(w)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-200 text-amber-900 border border-amber-200 font-bold text-[11px] transition-colors cursor-pointer"
                            title="Azzera il PIN del portafoglio"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Azzera PIN</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openAdjustModal(w)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-[#0a1c3e] hover:text-white text-slate-800 font-bold text-[11px] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Rettifica Saldo</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECENT TRANSACTIONS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
          <h3 className="text-sm font-bold text-[#0a1c3e]">
            Ultime Operazioni ed Emissioni del Circuito ({dashboard?.recent_transactions?.length ?? 0})
          </h3>
          <p className="text-[11px] text-slate-500">
            Cronologia completa degli accrediti di ingresso, adeguamenti amministrativi e scambi P2P
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50/70 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-4 font-mono">ID Transazione</th>
                <th className="py-3 px-4">Da</th>
                <th className="py-3 px-4">A</th>
                <th className="py-3 px-4">Causale</th>
                <th className="py-3 px-4 text-right">Importo (Ɱ)</th>
                <th className="py-3 px-4 text-right">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(dashboard?.recent_transactions || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Nessuna operazione registrata al momento.
                  </td>
                </tr>
              ) : (
                (dashboard?.recent_transactions || []).map((tx) => (
                  <tr key={tx.tx_hash} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono text-slate-500 truncate max-w-[140px]">
                      {tx.tx_hash}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">
                      <div>{tx.sender_name}</div>
                      <div className="text-[10px] font-mono text-slate-400">{tx.sender_code}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div>{tx.receiver_name}</div>
                      <div className="text-[10px] font-mono text-slate-400">{tx.receiver_code}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate" title={tx.description}>
                      {tx.description}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[#0a1c3e] tabular-nums">
                      {Number(tx.amount).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
                    </td>
                    <td className="py-3 px-4 text-right text-slate-400 font-mono whitespace-nowrap">
                      {new Date(tx.created_at).toLocaleString('it-IT')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: SYNC CONFIRMATION */}
      {showSyncConfirm && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0a1c3e]">
                  Conferma Allineamento Dotazione
                </h3>
                <p className="text-[11px] text-slate-500">
                  Nuova soglia di base: {(settings?.initial_balance ?? 10000).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Verrà accreditata la sola differenza ai portafogli che hanno ricevuto in precedenza una dotazione iniziale inferiore. I conti già allineati o superiori non verranno modificati.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSyncConfirm(false)}
                disabled={isSyncing}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={handleConfirmSyncEndowment}
                disabled={isSyncing}
                className="px-4 py-2 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isSyncing ? 'Allineamento in corso...' : 'Procedi con Allineamento'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADJUST CITIZEN BALANCE */}
      {adjustTarget && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-amber-700 font-bold">
                  Rettifica Saldo Tesoreria
                </span>
                <h3 className="text-base font-bold text-[#0a1c3e]">
                  {adjustTarget.citizen_name}
                </h3>
                <p className="text-[11px] font-mono text-slate-500">
                  {adjustTarget.citizen_code} • Attuale: {Number(adjustTarget.balance).toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {adjustError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {adjustError}
              </div>
            )}

            <form onSubmit={handleSubmitAdjustment} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustDirection('credit')}
                  className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                    adjustDirection === 'credit'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  + Accredita Mondial
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustDirection('debit')}
                  className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                    adjustDirection === 'debit'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  - Riduci Saldo
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Importo Variazione (Ɱ) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="10000000"
                  required
                  placeholder="es. 5000"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Motivazione Ufficiale (Nel Registro) *
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="es. Adeguamento dotazione solidale / Contributo speciale"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={isAdjusting}
                  className="px-4 py-2 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  {isAdjusting ? 'Applicazione...' : 'Conferma Rettifica'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL: RESET CITIZEN WALLET PIN */}
      {resetPinTarget && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-amber-700 font-bold">
                    Ripristino Sicurezza Portafoglio
                  </span>
                  <h3 className="text-base font-bold text-[#0a1c3e]">
                    Azzera PIN di {resetPinTarget.citizen_name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetPinTarget(null)}
                disabled={isResettingPin}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Confermando l&apos;azzeramento per <strong className="font-mono text-[#0a1c3e]">{resetPinTarget.citizen_code}</strong>, il vecchio PIN (inclusi eventuali blocchi per tentativi errati) verrà rimosso. Il cittadino potrà subito impostare il nuovo PIN dal proprio portafoglio senza dover conoscere il vecchio PIN.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setResetPinTarget(null)}
                disabled={isResettingPin}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={handleConfirmResetPin}
                disabled={isResettingPin}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {isResettingPin ? 'Azzeramento...' : 'Conferma Azzeramento PIN'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
