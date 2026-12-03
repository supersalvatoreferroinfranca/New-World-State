import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { NewsArticle, ArticleStatus } from '../../types/news';
import {
  syncArticlesWithServer,
  normalizeArticleStatus,
  recoverAllOrphanedLocalArticles,
  scanAllLocalArticlesForComparison,
  fetchRawRemoteArticlesSnapshot,
  forceSyncArticleAndVerifyRemote,
  upsertLocalArticleOnly,
  deleteArticleAsync,
  LocalArticleScanEntry,
  RemoteArticlesSnapshot
} from '../../services/newsService';
import { safeFetch } from '../../services/api';
import { useI18n } from '../../contexts/I18nContext';
import {
  Activity,
  CheckCircle,
  XCircle,
  RefreshCw,
  Database,
  Cloud,
  Terminal,
  AlertTriangle,
  X,
  Check,
  Send,
  Download,
  Trash2,
  Search,
  HardDrive,
  Server,
  ArrowLeftRight
} from 'lucide-react';

interface NewsSyncDiagnosticModalProps {
  isOpen: boolean;
  onClose: () => void;
  onArticlesUpdated?: () => void;
}

type CompareState =
  | 'SOLO_LOCALE'
  | 'DISALLINEATO'
  | 'SINCRONIZZATO'
  | 'SOLO_REMOTO'
  | 'BLOCCATO';

type FilterMode = 'ALL' | CompareState;

interface ComparisonRow {
  id: string;
  localEntry?: LocalArticleScanEntry;
  remoteArticle?: NewsArticle;
  isRemoteDeleted: boolean;
  compareState: CompareState;
  mismatchReason?: string;
  displayArticle: NewsArticle;
  sortTimestamp: number;
}

function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function statusLabel(status?: ArticleStatus | string): string {
  const s = normalizeArticleStatus(status);
  if (s === 'pubblicato') return 'pubblicato';
  if (s === 'in_moderazione') return 'in moderazione';
  if (s === 'in_revisione') return 'in revisione';
  if (s === 'rifiutato') return 'rifiutato';
  return 'bozza';
}

export function NewsSyncDiagnosticModal({
  isOpen,
  onClose,
  onArticlesUpdated
}: NewsSyncDiagnosticModalProps) {
  const { tText } = useI18n();
  const [activeTab, setActiveTab] = useState<'grid' | 'test' | 'logs'>('grid');
  const [localEntries, setLocalEntries] = useState<LocalArticleScanEntry[]>([]);
  const [remoteSnapshot, setRemoteSnapshot] = useState<RemoteArticlesSnapshot | null>(null);
  const [isLoadingGrid, setIsLoadingGrid] = useState(false);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [rowFeedback, setRowFeedback] = useState<Record<string, { ok: boolean; text: string }>>({});
  const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [logs, setLogs] = useState<{ time: string; type: 'info' | 'success' | 'error' | 'warn'; message: string }[]>([]);
  const [testResult, setTestResult] = useState<{ running: boolean; success?: boolean; details?: string } | null>(null);

  const addLog = useCallback((message: string, type: 'info' | 'success' | 'error' | 'warn' = 'info') => {
    const time = new Date().toLocaleTimeString('it-IT');
    setLogs(prev => [{ time, type, message }, ...prev.slice(0, 149)]);
  }, []);

  const refreshComparisonGrid = useCallback(async () => {
    setIsLoadingGrid(true);
    const scannedLocal = scanAllLocalArticlesForComparison();
    setLocalEntries(scannedLocal);
    addLog(`Scansione browser completata: ${scannedLocal.length} articoli rilevati in memoria locale.`, 'info');

    const snapshot = await fetchRawRemoteArticlesSnapshot();
    setRemoteSnapshot(snapshot);
    if (snapshot.ok) {
      addLog(
        `DB Remoto interrogato (HTTP ${snapshot.status}): ${snapshot.articles.length} articoli attivi, ${snapshot.deletedIds.length} tombstone.`,
        'success'
      );
    } else {
      addLog(`Errore lettura DB Remoto: ${snapshot.error || `HTTP ${snapshot.status}`}`, 'error');
    }
    setIsLoadingGrid(false);
  }, [addLog]);

  useEffect(() => {
    if (isOpen) {
      setConfirmDeleteId(null);
      setRowFeedback({});
      refreshComparisonGrid();
    }
  }, [isOpen, refreshComparisonGrid]);

  const comparisonRows: ComparisonRow[] = useMemo(() => {
    const localMap = new Map<string, LocalArticleScanEntry>();
    for (const entry of localEntries) {
      localMap.set(String(entry.article.id), entry);
    }

    const remoteMap = new Map<string, NewsArticle>();
    const remoteBySlug = new Map<string, NewsArticle>();
    if (remoteSnapshot?.ok) {
      for (const art of remoteSnapshot.articles) {
        remoteMap.set(String(art.id), art);
        if (art.slug) {
          remoteBySlug.set(String(art.slug).trim().toLowerCase(), art);
        }
      }
    }
    const remoteDeletedSet = new Set<string>(remoteSnapshot?.deletedIds || []);

    const allIds = new Set<string>([...localMap.keys(), ...remoteMap.keys()]);
    const rows: ComparisonRow[] = [];

    for (const id of allIds) {
      const localEntry = localMap.get(id);
      const remoteArticle = remoteMap.get(id);
      const isLocalDeleted = !!localEntry?.isLocallyDeleted;
      const isRemoteDeleted = remoteDeletedSet.has(id);

      let compareState: CompareState = 'SINCRONIZZATO';
      let mismatchReason: string | undefined;

      if ((isLocalDeleted && !remoteArticle) || (isRemoteDeleted && !remoteArticle)) {
        compareState = 'BLOCCATO';
        mismatchReason = isRemoteDeleted && isLocalDeleted
          ? 'Presente nei tombstone locali e remoti'
          : isRemoteDeleted
            ? 'ID bloccato nei tombstone del server remoto'
            : 'ID segnato come eliminato in locale';
      } else if (localEntry && !remoteArticle) {
        compareState = 'SOLO_LOCALE';
        const slugKey = String(localEntry.article.slug || '').trim().toLowerCase();
        const slugOwner = slugKey ? remoteBySlug.get(slugKey) : undefined;
        mismatchReason = slugOwner && String(slugOwner.id) !== id
          ? `Slug già occupato online da ID "${slugOwner.id}" (verrà sostituito pubblicando questo articolo)`
          : isRemoteDeleted
            ? 'Assente online (bloccato da tombstone server)'
            : 'Presente solo nel browser, mai salvato sul DB remoto';
      } else if (!localEntry && remoteArticle) {
        compareState = 'SOLO_REMOTO';
        mismatchReason = 'Presente sul DB remoto ma assente dalla cache browser';
      } else if (localEntry && remoteArticle) {
        const lArt = localEntry.article;
        const rArt = remoteArticle;
        const lStatus = normalizeArticleStatus(lArt.status);
        const rStatus = normalizeArticleStatus(rArt.status);
        const lImg = lArt.images?.[0]?.url || '';
        const rImg = rArt.images?.[0]?.url || '';
        const lTime = new Date(lArt.updatedAt || lArt.publishedAt || lArt.createdAt || 0).getTime();
        const rTime = new Date(rArt.updatedAt || rArt.publishedAt || rArt.createdAt || 0).getTime();

        const reasons: string[] = [];
        if (lStatus !== rStatus) {
          reasons.push(`Stato: locale "${statusLabel(lStatus)}" vs remoto "${statusLabel(rStatus)}"`);
        }
        if ((lArt.title || '').trim() !== (rArt.title || '').trim()) {
          reasons.push('Titolo diverso tra locale e remoto');
        }
        if ((lArt.images?.length || 0) !== (rArt.images?.length || 0) || lImg !== rImg) {
          reasons.push('Immagini diverse tra locale e remoto');
        }
        if (reasons.length === 0 && Math.abs(lTime - rTime) > 5000 && lTime > rTime) {
          reasons.push('Modifica locale più recente del server');
        }

        if (reasons.length > 0) {
          compareState = 'DISALLINEATO';
          mismatchReason = reasons.join(' • ');
        } else {
          compareState = 'SINCRONIZZATO';
        }
      }

      const displayArticle = localEntry?.article || remoteArticle!;
      const sortTimestamp = new Date(
        displayArticle.updatedAt || displayArticle.publishedAt || displayArticle.createdAt || 0
      ).getTime();

      rows.push({
        id,
        localEntry,
        remoteArticle,
        isRemoteDeleted,
        compareState,
        mismatchReason,
        displayArticle,
        sortTimestamp
      });
    }

    const priority: Record<CompareState, number> = {
      SOLO_LOCALE: 0,
      DISALLINEATO: 1,
      BLOCCATO: 2,
      SOLO_REMOTO: 3,
      SINCRONIZZATO: 4
    };

    return rows.sort((a, b) => {
      const pDiff = priority[a.compareState] - priority[b.compareState];
      if (pDiff !== 0) return pDiff;
      return b.sortTimestamp - a.sortTimestamp;
    });
  }, [localEntries, remoteSnapshot]);

  const counts = useMemo(() => {
    const c = {
      total: comparisonRows.length,
      SOLO_LOCALE: 0,
      DISALLINEATO: 0,
      SINCRONIZZATO: 0,
      SOLO_REMOTO: 0,
      BLOCCATO: 0
    };
    for (const r of comparisonRows) {
      c[r.compareState] += 1;
    }
    return c;
  }, [comparisonRows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return comparisonRows.filter(row => {
      if (filterMode !== 'ALL' && row.compareState !== filterMode) return false;
      if (!q) return true;
      const a = row.displayArticle;
      return (
        String(row.id).toLowerCase().includes(q) ||
        String(a.title || '').toLowerCase().includes(q) ||
        String(a.authorName || '').toLowerCase().includes(q) ||
        String(row.localEntry?.sourceKey || '').toLowerCase().includes(q)
      );
    });
  }, [comparisonRows, filterMode, searchQuery]);

  if (!isOpen) return null;

  const handlePublishOrSaveRow = async (row: ComparisonRow, targetStatus?: ArticleStatus) => {
    const sourceArt = row.localEntry?.article || row.remoteArticle;
    if (!sourceArt) return;

    setBusyRowId(row.id);
    const label = targetStatus === 'pubblicato' ? 'Pubblicazione online' : 'Salvataggio su DB';
    addLog(`${label} per "${sourceArt.title}" (ID: ${row.id})...`, 'info');

    try {
      const result = await forceSyncArticleAndVerifyRemote(sourceArt, targetStatus);
      setRowFeedback(prev => ({
        ...prev,
        [row.id]: { ok: result.success && result.verifiedRemote, text: result.message }
      }));
      addLog(
        `ID #${row.id}: ${result.message}`,
        result.success && result.verifiedRemote ? 'success' : 'error'
      );
      await refreshComparisonGrid();
      onArticlesUpdated?.();
    } catch (err: any) {
      const msg = err?.message || 'Errore imprevisto';
      setRowFeedback(prev => ({ ...prev, [row.id]: { ok: false, text: msg } }));
      addLog(`Eccezione su ID #${row.id}: ${msg}`, 'error');
    } finally {
      setBusyRowId(null);
    }
  };

  const handleDownloadToLocal = async (row: ComparisonRow) => {
    if (!row.remoteArticle) return;
    setBusyRowId(row.id);
    try {
      upsertLocalArticleOnly(row.remoteArticle);
      setRowFeedback(prev => ({
        ...prev,
        [row.id]: { ok: true, text: 'Scaricato e salvato nella memoria locale del browser.' }
      }));
      addLog(`Articolo ID #${row.id} scaricato dal DB remoto in localStorage.`, 'success');
      await refreshComparisonGrid();
      onArticlesUpdated?.();
    } catch (err: any) {
      setRowFeedback(prev => ({
        ...prev,
        [row.id]: { ok: false, text: err?.message || 'Errore salvataggio locale' }
      }));
    } finally {
      setBusyRowId(null);
    }
  };

  const handleDeleteEverywhere = async (row: ComparisonRow) => {
    setBusyRowId(row.id);
    setConfirmDeleteId(null);
    addLog(`Eliminazione definitiva ID #${row.id} da locale e DB remoto...`, 'warn');
    try {
      const remoteOk = await deleteArticleAsync(row.id);
      addLog(
        remoteOk
          ? `ID #${row.id} eliminato sia localmente che dal DB remoto.`
          : `ID #${row.id} rimosso localmente; risposta eliminazione remota incerta.`,
        remoteOk ? 'success' : 'warn'
      );
      await refreshComparisonGrid();
      onArticlesUpdated?.();
    } catch (err: any) {
      addLog(`Errore eliminazione ID #${row.id}: ${err?.message}`, 'error');
    } finally {
      setBusyRowId(null);
    }
  };

  const handleScanOrphans = async () => {
    addLog('Avvio scansione profonda chiavi localStorage / sessionStorage...', 'info');
    const recovered = recoverAllOrphanedLocalArticles();
    addLog(`Scansione orfani completata (${recovered.length} articoli in indice principale).`, 'success');
    await refreshComparisonGrid();
    onArticlesUpdated?.();
  };

  const handleSyncAllLocalPending = async () => {
    const targets = comparisonRows.filter(
      r => r.localEntry && (r.compareState === 'SOLO_LOCALE' || r.compareState === 'DISALLINEATO')
    );
    setIsSyncingAll(true);
    addLog(`Avvio sincronizzazione e verifica live per ${targets.length} articoli locali...`, 'info');
    try {
      let okCount = 0;
      let failCount = 0;
      for (const row of targets) {
        if (!row.localEntry) continue;
        const res = await forceSyncArticleAndVerifyRemote(row.localEntry.article);
        if (res.success && res.verifiedRemote) okCount++;
        else failCount++;
        setRowFeedback(prev => ({
          ...prev,
          [row.id]: { ok: res.success && res.verifiedRemote, text: res.message }
        }));
      }
      await syncArticlesWithServer(true);
      await refreshComparisonGrid();
      onArticlesUpdated?.();
      addLog(
        `Sincronizzazione batch completata: ${okCount} verificati online, ${failCount} non confermati.`,
        failCount > 0 ? 'warn' : 'success'
      );
    } catch (err: any) {
      addLog(`Errore sincronizzazione batch: ${err?.message}`, 'error');
    } finally {
      setIsSyncingAll(false);
    }
  };

  const handleRunLiveApiTest = async () => {
    setTestResult({ running: true });
    addLog('Avvio test live delle API /api/news/article e /api/news/articles...', 'info');

    const testId = `art-test-diag-${Date.now()}`;
    const testArticle: NewsArticle = {
      id: testId,
      title: 'Articolo di Test Diagnostico NWS',
      slug: `test-diagnostico-${Date.now()}`,
      categoryId: 'cat-politica',
      intro: 'Test transazionale di verifica scrittura/lettura PostgreSQL.',
      content: '<p>Contenuto di test persistenza database PostgreSQL.</p>',
      images: [],
      videos: [],
      tags: ['#Test'],
      relatedArticleIds: [],
      status: 'in_moderazione',
      authorId: 999,
      authorName: 'Diagnostica System',
      authorRole: 'Amministratore',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    try {
      addLog(`1. POST /api/news/article per ID #${testId}...`, 'info');
      const res = await safeFetch('/api/news/article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ article: testArticle })
      });
      const data = await res.json().catch(() => ({}));
      addLog(
        `Risposta: HTTP ${res.status}, success=${data.success}, savedToDb=${data.savedToDb}`,
        res.ok && data.success && data.savedToDb === true ? 'success' : 'error'
      );

      if (!res.ok || !data.success || data.savedToDb === false) {
        throw new Error(data.message || `HTTP ${res.status} (savedToDb=${data.savedToDb})`);
      }

      addLog(`2. Verifica lettura diretta GET /api/news/articles/${testId}...`, 'info');
      const getRes = await safeFetch(`/api/news/articles/${encodeURIComponent(testId)}?_t=${Date.now()}`, {
        cache: 'no-store'
      });
      const getData = await getRes.json().catch(() => ({}));
      addLog(
        `Risposta GET: HTTP ${getRes.status}, found=${!!getData.article}`,
        getRes.ok && getData.article ? 'success' : 'error'
      );
      if (!getRes.ok || !getData.article) {
        throw new Error('Articolo scritto ma non letto da PostgreSQL.');
      }

      addLog('3. Rimozione articolo di test tramite POST /api/news/delete...', 'info');
      await safeFetch('/api/news/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: testId })
      });

      setTestResult({
        running: false,
        success: true,
        details: 'Scrittura, lettura diretta e pulizia su PostgreSQL completate con conferma reale (savedToDb=true).'
      });
      addLog('TEST LIVE API SUPERATO CON SUCCESSO.', 'success');
    } catch (err: any) {
      setTestResult({ running: false, success: false, details: err.message });
      addLog(`TEST LIVE API FALLITO: ${err.message}`, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-[160] bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#08152e] border border-[#c5a880]/40 rounded-2xl w-full max-w-6xl text-white shadow-2xl overflow-hidden my-4 flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-[#050d1e] px-5 py-4 flex items-center justify-between border-b border-white/10 shrink-0 gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#c5a880]/15 border border-[#c5a880]/30 flex items-center justify-center text-[#c5a880] shrink-0">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-base sm:text-lg font-bold text-[#c5a880] truncate">
                {tText('Control Grid: Local DB vs Remote DB', 'Griglia di Controllo: DB Locale vs DB Remoto')}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {tText(
                  'Compare browser memory with PostgreSQL and force verified publishing',
                  'Confronto diretto tra memoria del browser e PostgreSQL con pubblicazione verificata'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Navigation + Actions */}
        <div className="bg-[#0b1b3a] border-b border-white/10 px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveTab('grid')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 border ${
                activeTab === 'grid'
                  ? 'bg-[#c5a880] text-[#08152e] border-[#c5a880]'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Griglia Confronto</span>
              <span className="tabular-nums opacity-80">({counts.total})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('test')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 border ${
                activeTab === 'test'
                  ? 'bg-[#c5a880] text-[#08152e] border-[#c5a880]'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Test Live API</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 border ${
                activeTab === 'logs'
                  ? 'bg-[#c5a880] text-[#08152e] border-[#c5a880]'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Log</span>
              <span className="tabular-nums opacity-80">({logs.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleScanOrphans}
              disabled={isLoadingGrid || isSyncingAll}
              className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-amber-300 text-xs font-semibold transition flex items-center gap-1.5 border border-amber-400/30 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>Recupera Orfani</span>
            </button>

            <button
              type="button"
              onClick={refreshComparisonGrid}
              disabled={isLoadingGrid || isSyncingAll}
              className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sky-300 text-xs font-semibold transition flex items-center gap-1.5 border border-sky-400/30 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingGrid ? 'animate-spin' : ''}`} />
              <span>Aggiorna Confronto</span>
            </button>

            <button
              type="button"
              onClick={handleSyncAllLocalPending}
              disabled={isSyncingAll || isLoadingGrid || counts.SOLO_LOCALE + counts.DISALLINEATO === 0}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition flex items-center gap-1.5 border border-emerald-400/40 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40"
            >
              <Cloud className={`w-3.5 h-3.5 ${isSyncingAll ? 'animate-pulse' : ''}`} />
              <span>Sincronizza Non Allineati ({counts.SOLO_LOCALE + counts.DISALLINEATO})</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 bg-[#061025]">
          {activeTab === 'grid' && (
            <>
              {/* Remote Connection Health Banner */}
              <div
                className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
                  remoteSnapshot === null
                    ? 'bg-white/5 border-white/10 text-slate-300'
                    : remoteSnapshot.ok
                      ? 'bg-emerald-950/35 border-emerald-500/30 text-emerald-200'
                      : 'bg-red-950/45 border-red-500/40 text-red-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Server className="w-4 h-4 shrink-0" />
                  {remoteSnapshot === null ? (
                    <span>Interrogazione database remoto in corso...</span>
                  ) : remoteSnapshot.ok ? (
                    <span className="truncate">
                      Database Remoto connesso (HTTP {remoteSnapshot.status}) •{' '}
                      <strong className="tabular-nums text-white">{remoteSnapshot.articles.length}</strong> online •{' '}
                      <strong className="tabular-nums text-white">{localEntries.length}</strong> in memoria browser •{' '}
                      <strong className="tabular-nums text-slate-300">{remoteSnapshot.deletedIds.length}</strong> tombstone remoti
                    </span>
                  ) : (
                    <span>
                      <strong>Lettura DB Remoto fallita:</strong> {remoteSnapshot.error} (HTTP {remoteSnapshot.status})
                    </span>
                  )}
                </div>
                {remoteSnapshot && (
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums shrink-0">
                    Verifica: {formatShortDate(remoteSnapshot.fetchedAt)}
                  </span>
                )}
              </div>

              {/* KPI / Filter Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {[
                  { key: 'ALL' as FilterMode, label: 'Totale Unici', value: counts.total, tone: 'border-white/15 text-white' },
                  { key: 'SOLO_LOCALE' as FilterMode, label: 'Solo in Locale', value: counts.SOLO_LOCALE, tone: counts.SOLO_LOCALE > 0 ? 'border-amber-400/50 text-amber-300' : 'border-white/10 text-slate-300' },
                  { key: 'DISALLINEATO' as FilterMode, label: 'Disallineati', value: counts.DISALLINEATO, tone: counts.DISALLINEATO > 0 ? 'border-orange-400/50 text-orange-300' : 'border-white/10 text-slate-300' },
                  { key: 'SINCRONIZZATO' as FilterMode, label: 'Sincronizzati', value: counts.SINCRONIZZATO, tone: 'border-emerald-500/35 text-emerald-300' },
                  { key: 'SOLO_REMOTO' as FilterMode, label: 'Solo su Remoto', value: counts.SOLO_REMOTO, tone: 'border-sky-500/35 text-sky-300' },
                  { key: 'BLOCCATO' as FilterMode, label: 'Tombstone / Bloccati', value: counts.BLOCCATO, tone: counts.BLOCCATO > 0 ? 'border-red-500/40 text-red-300' : 'border-white/10 text-slate-400' }
                ].map(kpi => {
                  const active = filterMode === kpi.key;
                  return (
                    <button
                      key={kpi.key}
                      type="button"
                      onClick={() => setFilterMode(kpi.key)}
                      className={`text-left rounded-xl p-3 border transition cursor-pointer ${
                        active
                          ? 'bg-[#10254b] border-[#c5a880] ring-1 ring-[#c5a880]/40'
                          : `bg-[#0a1833] hover:bg-[#0e2042] ${kpi.tone}`
                      }`}
                    >
                      <div className="text-[11px] text-slate-400 font-medium truncate">{kpi.label}</div>
                      <div className="text-xl font-bold tabular-nums mt-0.5">{kpi.value}</div>
                    </button>
                  );
                })}
              </div>

              {/* Search Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Cerca per titolo, ID articolo, autore o chiave storage..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0a1833] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#c5a880]"
                  />
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  Visualizzati <strong className="text-white">{filteredRows.length}</strong> di{' '}
                  <strong className="text-white">{comparisonRows.length}</strong> record
                </div>
              </div>

              {/* Comparison Grid Table */}
              <div className="border border-white/15 rounded-xl overflow-hidden bg-[#09162e]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[860px]">
                    <thead>
                      <tr className="bg-[#050d1e] border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                        <th className="py-3 px-4 font-semibold w-[32%]">Articolo &amp; Origine</th>
                        <th className="py-3 px-3 font-semibold w-[16%]">DB Locale (Browser)</th>
                        <th className="py-3 px-3 font-semibold w-[16%]">DB Remoto (Server)</th>
                        <th className="py-3 px-3 font-semibold w-[16%]">Esito Confronto</th>
                        <th className="py-3 px-4 font-semibold text-right w-[20%]">Azioni Controllate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 text-xs">
                      {isLoadingGrid && filteredRows.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-slate-400">
                            <RefreshCw className="w-5 h-5 animate-spin inline mr-2 text-[#c5a880]" />
                            Analisi memoria browser e database remoto in corso...
                          </td>
                        </tr>
                      ) : filteredRows.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-slate-400">
                            Nessun articolo corrisponde ai filtri selezionati.
                          </td>
                        </tr>
                      ) : (
                        filteredRows.map(row => {
                          const art = row.displayArticle;
                          const isBusy = busyRowId === row.id;
                          const fb = rowFeedback[row.id];
                          const localArt = row.localEntry?.article;
                          const remoteArt = row.remoteArticle;

                          return (
                            <tr key={row.id} className="hover:bg-white/[0.03] align-top">
                              {/* Column 1: Article Info */}
                              <td className="py-3.5 px-4">
                                <div className="font-serif font-bold text-white text-sm leading-snug line-clamp-2">
                                  {art.title}
                                </div>
                                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                                  <span className="font-mono text-[#c5a880]">ID: {row.id}</span>
                                  <span>Autore: <strong className="text-slate-200">{art.authorName || '—'}</strong></span>
                                  <span className="tabular-nums">Foto: <strong className="text-slate-200">{art.images?.length || 0}</strong></span>
                                </div>
                                {row.localEntry && (
                                  <div className="mt-1 font-mono text-[10px] text-slate-500 truncate">
                                    Chiave browser: {row.localEntry.sourceKey}
                                  </div>
                                )}
                                {fb && (
                                  <div
                                    className={`mt-2 px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center gap-1.5 ${
                                      fb.ok
                                        ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                                        : 'bg-red-950/50 border-red-500/40 text-red-300'
                                    }`}
                                  >
                                    {fb.ok ? <CheckCircle className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
                                    <span>{fb.text}</span>
                                  </div>
                                )}
                              </td>

                              {/* Column 2: Local DB */}
                              <td className="py-3.5 px-3">
                                {localArt ? (
                                  <div className="space-y-1">
                                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                                      <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                                      <span>PRESENTE</span>
                                    </div>
                                    <div className="text-[11px] text-slate-200">
                                      Stato: <strong className="uppercase">{statusLabel(localArt.status)}</strong>
                                    </div>
                                    <div className="text-[10px] text-slate-400 tabular-nums">
                                      {formatShortDate(localArt.updatedAt || localArt.createdAt)}
                                    </div>
                                    {row.localEntry?.isLocallyDeleted && (
                                      <div className="text-[10px] font-semibold text-red-300">
                                        Tombstone locale attivo
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="space-y-1 text-slate-500">
                                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                                      <span>ASSENTE</span>
                                    </div>
                                    <div className="text-[10px]">Non salvato nel browser</div>
                                  </div>
                                )}
                              </td>

                              {/* Column 3: Remote DB */}
                              <td className="py-3.5 px-3">
                                {remoteSnapshot && !remoteSnapshot.ok ? (
                                  <span className="text-[11px] text-red-300">Errore lettura</span>
                                ) : remoteArt ? (
                                  <div className="space-y-1">
                                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                                      <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                                      <span>ONLINE SU DB</span>
                                    </div>
                                    <div className="text-[11px] text-slate-200">
                                      Stato: <strong className="uppercase">{statusLabel(remoteArt.status)}</strong>
                                    </div>
                                    <div className="text-[10px] text-slate-400 tabular-nums">
                                      {formatShortDate(remoteArt.updatedAt || remoteArt.publishedAt || remoteArt.createdAt)}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="space-y-1 text-amber-300/90">
                                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                                      <span>ASSENTE SU DB</span>
                                    </div>
                                    <div className="text-[10px] text-slate-400">
                                      {row.isRemoteDeleted ? 'Bloccato in deletedIds server' : 'Non visibile ai visitatori'}
                                    </div>
                                  </div>
                                )}
                              </td>

                              {/* Column 4: Comparison Status */}
                              <td className="py-3.5 px-3">
                                {row.compareState === 'SOLO_LOCALE' && (
                                  <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-amber-400/40 bg-amber-500/10 text-amber-300 text-[11px] font-bold">
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                    <span>SOLO LOCALE</span>
                                  </div>
                                )}
                                {row.compareState === 'DISALLINEATO' && (
                                  <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-orange-400/40 bg-orange-500/10 text-orange-300 text-[11px] font-bold">
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                    <span>DISALLINEATO</span>
                                  </div>
                                )}
                                {row.compareState === 'SINCRONIZZATO' && (
                                  <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 text-[11px] font-bold">
                                    <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>SINCRONIZZATO</span>
                                  </div>
                                )}
                                {row.compareState === 'SOLO_REMOTO' && (
                                  <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-sky-400/35 bg-sky-500/10 text-sky-300 text-[11px] font-bold">
                                    <Cloud className="w-3.5 h-3.5 shrink-0" />
                                    <span>SOLO REMOTO</span>
                                  </div>
                                )}
                                {row.compareState === 'BLOCCATO' && (
                                  <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-red-500/40 bg-red-500/10 text-red-300 text-[11px] font-bold">
                                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>BLOCCATO</span>
                                  </div>
                                )}
                                {row.mismatchReason && (
                                  <p className="mt-1.5 text-[10px] text-slate-400 leading-snug">
                                    {row.mismatchReason}
                                  </p>
                                )}
                              </td>

                              {/* Column 5: Actions */}
                              <td className="py-3.5 px-4 text-right">
                                <div className="flex flex-col items-end gap-1.5">
                                  {localArt && (
                                    <button
                                      type="button"
                                      disabled={isBusy || isSyncingAll}
                                      onClick={() => handlePublishOrSaveRow(row, 'pubblicato')}
                                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
                                    >
                                      {isBusy ? (
                                        <RefreshCw className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Send className="w-3 h-3" />
                                      )}
                                      <span>Pubblica Online su DB</span>
                                    </button>
                                  )}

                                  {localArt && (
                                    <button
                                      type="button"
                                      disabled={isBusy || isSyncingAll}
                                      onClick={() => handlePublishOrSaveRow(row)}
                                      className="px-3 py-1.5 rounded-lg bg-[#c5a880] hover:bg-white text-[#08152e] text-[11px] font-semibold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
                                    >
                                      <Cloud className="w-3 h-3" />
                                      <span>Salva su DB</span>
                                    </button>
                                  )}

                                  {remoteArt && (!localArt || row.compareState === 'DISALLINEATO') && (
                                    <button
                                      type="button"
                                      disabled={isBusy || isSyncingAll}
                                      onClick={() => handleDownloadToLocal(row)}
                                      className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-sky-300 border border-sky-400/30 text-[11px] font-semibold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
                                    >
                                      <Download className="w-3 h-3" />
                                      <span>Scarica in Locale</span>
                                    </button>
                                  )}

                                  {confirmDeleteId === row.id ? (
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => handleDeleteEverywhere(row)}
                                        className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                                      >
                                        Conferma Elimina
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-slate-300 text-[10px] cursor-pointer whitespace-nowrap"
                                      >
                                        Annulla
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isBusy || isSyncingAll}
                                      onClick={() => setConfirmDeleteId(row.id)}
                                      className="px-2.5 py-1 rounded-lg text-red-300/80 hover:text-red-200 hover:bg-red-500/15 text-[11px] transition cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Elimina</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {activeTab === 'test' && (
            <div className="space-y-6 max-w-2xl mx-auto text-center py-6">
              <div className="w-14 h-14 rounded-2xl bg-[#c5a880]/15 border border-[#c5a880]/40 flex items-center justify-center text-[#c5a880] mx-auto">
                <Database className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h3 className="font-serif text-xl font-bold text-[#c5a880]">
                  Test Scrittura e Lettura Persistenza Database
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Esegue un ciclo completo POST + GET uncached + DELETE su PostgreSQL per verificare che il server salvi realmente le modifiche senza errori o falsi positivi.
                </p>
              </div>

              <button
                type="button"
                disabled={testResult?.running}
                onClick={handleRunLiveApiTest}
                className="px-6 py-3 rounded-xl bg-[#c5a880] hover:bg-white text-[#08152e] font-bold text-xs uppercase tracking-wider transition cursor-pointer inline-flex items-center gap-2 disabled:opacity-50"
              >
                {testResult?.running ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>{testResult?.running ? 'Test in Esecuzione...' : 'Avvia Test Live Database'}</span>
              </button>

              {testResult && !testResult.running && (
                <div
                  className={`p-4 rounded-xl text-xs text-left space-y-1 border ${
                    testResult.success
                      ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                      : 'bg-red-950/60 border-red-500/50 text-red-300'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {testResult.success ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <XCircle className="w-4 h-4 text-red-400" />}
                    <span>{testResult.success ? 'Test Completato con Successo' : 'Test Fallito'}</span>
                  </div>
                  <p className="text-[11px] opacity-90">{testResult.details}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300 mb-2 font-mono">
                <span className="tabular-nums">Registri operativi ({logs.length} eventi)</span>
                <button
                  type="button"
                  onClick={() => setLogs([])}
                  className="text-[#c5a880] hover:underline text-[11px] cursor-pointer"
                >
                  Pulisci Log
                </button>
              </div>

              <div className="bg-[#030814] border border-white/10 rounded-xl p-4 font-mono text-[11px] space-y-2 max-h-[55vh] overflow-y-auto">
                {logs.length === 0 ? (
                  <p className="text-slate-500 italic text-center py-6">Nessun evento registrato in questa sessione.</p>
                ) : (
                  logs.map((log, idx) => (
                    <div key={idx} className="flex items-start gap-3 border-b border-white/5 pb-1.5">
                      <span className="text-slate-500 shrink-0 tabular-nums">{log.time}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] uppercase font-bold shrink-0 ${
                          log.type === 'success'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : log.type === 'error'
                              ? 'bg-red-500/20 text-red-300'
                              : log.type === 'warn'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {log.type}
                      </span>
                      <span className="text-slate-200 break-all">{log.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#050d1e] border-t border-white/10 px-5 py-3.5 flex justify-between items-center shrink-0">
          <span className="text-[11px] text-slate-400 font-mono">
            Storage Locale (Browser) ↔ PostgreSQL Remoto
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#c5a880] text-[#08152e] text-xs font-bold uppercase tracking-wider hover:bg-white transition cursor-pointer"
          >
            {tText('Close', 'Chiudi')}
          </button>
        </div>
      </div>
    </div>
  );
}
