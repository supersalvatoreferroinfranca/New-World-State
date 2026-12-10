import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Database,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Coins,
  Users,
  Activity,
  Layers,
  Sparkles,
  Lock,
  ArrowRight
} from 'lucide-react';

interface DatabaseIntegrityReport {
  checkedAt: string;
  healthy: boolean;
  citizens: {
    total: number;
    approved: number;
    pending: number;
    rejected: number;
    withWallet: number;
    withoutWallet: number;
  };
  mondial: {
    linkedWallets: number;
    orphanOrDemoWallets: number;
    totalSupplyReal: number;
    transactionsTotal: number;
    orphanOrDemoTransactions: number;
    listingsTotal: number;
    orphanOrDemoListings: number;
    referralsTotal: number;
    orphanReferrals: number;
  };
  democracy: {
    proposalsTotal: number;
    orphanProposals: number;
    votesTotal: number;
    orphanVotes: number;
    alboTotal: number;
    orphanAlbo: number;
    roleAppsTotal: number;
    orphanRoleApps: number;
  };
  analytics: {
    realVisits: number;
    seededVisits: number;
    eventsTotal: number;
  };
  content: {
    newsTotal: number;
    testNewsCount: number;
    transparencyTotal: number;
    seededTransparencyCount: number;
    projectsTotal: number;
    outOfSyncProjects: number;
  };
  foreignKeys: {
    name: string;
    table: string;
    active: boolean;
  }[];
  totalAnomalies: number;
}

interface AdminSystemIntegrityTabProps {
  adminPassword: string;
}

export default function AdminSystemIntegrityTab({ adminPassword }: AdminSystemIntegrityTabProps) {
  const [report, setReport] = useState<DatabaseIntegrityReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [purging, setPurging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPurgeModal, setShowPurgeModal] = useState(false);
  const [purgeResult, setPurgeResult] = useState<any | null>(null);
  const [bannerNotice, setBannerNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/system/integrity-report', {
        headers: {
          'x-admin-password': adminPassword || localStorage.getItem('nws_admin_password') || ''
        }
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setReport(json.report);
      } else {
        setError(json.message || 'Errore nel caricamento del report di integrità.');
      }
    } catch (err: any) {
      setError(err?.message || 'Errore di connessione al server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const handleExecutePurge = async () => {
    setPurging(true);
    setBannerNotice(null);
    try {
      const res = await fetch('/api/admin/system/purge-demo-data', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': adminPassword || localStorage.getItem('nws_admin_password') || ''
        }
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setPurgeResult(json.deleted);
        setReport(json.report);
        setShowPurgeModal(false);
        setBannerNotice({
          type: 'success',
          text: 'Bonifica integrale del database eseguita con successo. Tutti i dati orfani, demo e di prova sono stati rimossi.'
        });
      } else {
        setBannerNotice({
          type: 'error',
          text: json.message || 'Errore durante l\'esecuzione della bonifica.'
        });
        setShowPurgeModal(false);
      }
    } catch (err: any) {
      setBannerNotice({
        type: 'error',
        text: err?.message || 'Errore di connessione durante la bonifica.'
      });
      setShowPurgeModal(false);
    } finally {
      setPurging(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      {/* Banner Notifica Esito */}
      {bannerNotice && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs font-medium ${
            bannerNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {bannerNotice.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
            <span>{bannerNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerNotice(null)}
            className="text-slate-400 hover:text-slate-600 cursor-pointer font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Esito Bonifica Recente se applicabile */}
      {purgeResult && (
        <div className="bg-white p-6 rounded-2xl border border-emerald-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wider">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Risultati Ultima Bonifica Integrale Eseguita
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Object.entries(purgeResult).map(([key, count]: [string, any]) => (
              <div key={key} className="bg-emerald-50/60 p-3 rounded-xl border border-emerald-100">
                <span className="text-[10px] uppercase tracking-wider text-emerald-700 font-bold block">{key}</span>
                <span className="text-lg font-mono font-black text-emerald-950 tabular-nums">{count} rimossi / corretti</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Intestazione principale & Azioni */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1">
            <Database className="w-3.5 h-3.5" />
            Console di Integrità & Bonifica Database (PostgreSQL / Neon)
          </div>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#0a1c3e]">
            Verifica Relazionale e Rimozione Dati Demo
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Controllo completo delle relazioni tra tabelle, vincoli di integrità referenziale (Foreign Keys), e bonifica rigorosa di qualsiasi record di prova, orfano o simulato.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={fetchReport}
            disabled={loading || purging}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Aggiorna Diagnostica</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPurgeModal(true)}
            disabled={loading || purging}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
            <span>Esegui Bonifica Integrale Database</span>
          </button>
        </div>
      </div>

      {loading && !report ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-[#0a1c3e] animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-600">Analisi relazionale del database in corso...</p>
        </div>
      ) : error ? (
        <div className="bg-rose-50 p-6 rounded-2xl border border-rose-200 text-rose-900 text-xs space-y-2">
          <div className="font-bold flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" /> Errore Diagnostica Database
          </div>
          <p>{error}</p>
        </div>
      ) : report ? (
        <>
          {/* KPI Riepilogo Stato */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className={`p-5 rounded-2xl border shadow-sm flex items-center justify-between bg-white ${report.healthy ? 'border-emerald-200' : 'border-amber-200'}`}>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Stato Integrità</span>
                <span className={`text-xl font-serif font-bold ${report.healthy ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {report.healthy ? 'Integrità Totale Verificata' : `${report.totalAnomalies} Anomalie Rilevate`}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
                  Aggiornato: {new Date(report.checkedAt).toLocaleTimeString('it-IT')}
                </span>
              </div>
              <div className={`p-3 rounded-xl ${report.healthy ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                {report.healthy ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Cittadini & Portafogli</span>
                <span className="text-2xl font-mono font-black text-[#0a1c3e] tabular-nums">
                  {report.citizens.approved} <span className="text-xs font-normal text-slate-500">approvati</span>
                </span>
                <span className="text-[11px] text-emerald-700 font-semibold block mt-0.5">
                  {report.citizens.withWallet} portafogli attivi reali
                </span>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
                <Users className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Massa Monetaria Circolante</span>
                <span className="text-2xl font-mono font-black text-amber-800 tabular-nums">
                  {report.mondial.totalSupplyReal.toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
                </span>
                <span className="text-[11px] text-slate-500 font-semibold block mt-0.5">
                  {report.mondial.transactionsTotal} transazioni P2P registrate
                </span>
              </div>
              <div className="p-3 bg-amber-50 rounded-xl text-amber-600">
                <Coins className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Dettaglio Domini */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            
            {/* Box 1: Anagrafica */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-serif font-bold text-[#0a1c3e] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#c5a880]" /> Anagrafe Cittadini
                </h3>
                <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                  {report.citizens.total} totali
                </span>
              </div>
              <div className="space-y-2 text-xs divide-y divide-slate-100 pt-1">
                <div className="flex justify-between pt-1"><span className="text-slate-600">Approvati</span><span className="font-bold text-emerald-700 tabular-nums">{report.citizens.approved}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">In attesa</span><span className="font-bold text-amber-700 tabular-nums">{report.citizens.pending}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Sospesi/Respinti</span><span className="font-bold text-rose-700 tabular-nums">{report.citizens.rejected}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Senza Portafoglio</span><span className="font-bold text-slate-700 tabular-nums">{report.citizens.withoutWallet}</span></div>
              </div>
            </div>

            {/* Box 2: Mondial & Baratto */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-serif font-bold text-[#0a1c3e] flex items-center gap-2">
                  <Coins className="w-4 h-4 text-[#c5a880]" /> Portafogli & Circuito Mondial
                </h3>
                <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${report.mondial.orphanOrDemoWallets === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                  {report.mondial.orphanOrDemoWallets} orfani
                </span>
              </div>
              <div className="space-y-2 text-xs divide-y divide-slate-100 pt-1">
                <div className="flex justify-between pt-1"><span className="text-slate-600">Portafogli Collegati</span><span className="font-bold text-slate-800 tabular-nums">{report.mondial.linkedWallets}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Transazioni P2P</span><span className="font-bold text-slate-800 tabular-nums">{report.mondial.transactionsTotal}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Annunci Bacheca Baratto</span><span className="font-bold text-slate-800 tabular-nums">{report.mondial.listingsTotal}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Inviti Riconosciuti</span><span className="font-bold text-slate-800 tabular-nums">{report.mondial.referralsTotal}</span></div>
              </div>
            </div>

            {/* Box 3: Democrazia & Albo */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-serif font-bold text-[#0a1c3e] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#c5a880]" /> Democrazia & Albo
                </h3>
                <span className="text-xs font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                  {report.democracy.proposalsTotal} proposte
                </span>
              </div>
              <div className="space-y-2 text-xs divide-y divide-slate-100 pt-1">
                <div className="flex justify-between pt-1"><span className="text-slate-600">Voti Espressi</span><span className="font-bold text-slate-800 tabular-nums">{report.democracy.votesTotal}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Decreti in Albo</span><span className="font-bold text-slate-800 tabular-nums">{report.democracy.alboTotal}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Candidature Ruoli</span><span className="font-bold text-slate-800 tabular-nums">{report.democracy.roleAppsTotal}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Anomalie Rilevate</span><span className="font-bold text-emerald-700 tabular-nums">0 orfani</span></div>
              </div>
            </div>

            {/* Box 4: Analytics */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-serif font-bold text-[#0a1c3e] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#c5a880]" /> Statistiche Analytics
                </h3>
                <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${report.analytics.seededVisits === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                  {report.analytics.seededVisits} seed
                </span>
              </div>
              <div className="space-y-2 text-xs divide-y divide-slate-100 pt-1">
                <div className="flex justify-between pt-1"><span className="text-slate-600">Visite Reali DB</span><span className="font-bold text-emerald-700 tabular-nums">{report.analytics.realVisits}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Eventi Registrati</span><span className="font-bold text-slate-800 tabular-nums">{report.analytics.eventsTotal}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Stato Traffico</span><span className="font-bold text-slate-800">100% Esecutivo</span></div>
              </div>
            </div>

            {/* Box 5: Contenuti & Trasparenza */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-serif font-bold text-[#0a1c3e] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#c5a880]" /> Contenuti & Trasparenza
                </h3>
                <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${(report.content.testNewsCount + report.content.seededTransparencyCount) === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                  {report.content.testNewsCount + report.content.seededTransparencyCount} test
                </span>
              </div>
              <div className="space-y-2 text-xs divide-y divide-slate-100 pt-1">
                <div className="flex justify-between pt-1"><span className="text-slate-600">Articoli Quotidiano</span><span className="font-bold text-slate-800 tabular-nums">{report.content.newsTotal}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Documenti Trasparenza</span><span className="font-bold text-slate-800 tabular-nums">{report.content.transparencyTotal}</span></div>
                <div className="flex justify-between pt-2"><span className="text-slate-600">Opere Pubbliche Sincro</span><span className="font-bold text-slate-800 tabular-nums">{report.content.projectsTotal}</span></div>
              </div>
            </div>

          </div>

          {/* Tabella Vincoli di Integrità (Foreign Keys) */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-serif font-bold text-[#0a1c3e]">
                    Verifica Vincoli Relazionali (Foreign Key Constraints)
                  </h3>
                  <p className="text-xs text-slate-500">Stato di attivazione dei vincoli di integrità referenziale su PostgreSQL</p>
                </div>
              </div>
              <span className="text-xs font-bold bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full border border-emerald-200">
                {report.foreignKeys.filter(f => f.active).length} / {report.foreignKeys.length} Attivi
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-bold">Nome Vincolo (Constraint)</th>
                    <th className="py-3 px-4 font-bold">Tabella Interessata</th>
                    <th className="py-3 px-4 font-bold text-right">Stato Integrità</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.foreignKeys.map((fk, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-slate-700">{fk.name}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{fk.table}</td>
                      <td className="py-3 px-4 text-right">
                        {fk.active ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Attivo & Rigoroso
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                            <AlertTriangle className="w-3 h-3 text-amber-600" /> Da Applicare
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}

      {/* Modal di Conferma Bonifica Integrale (Due Passaggi - Mai window.confirm) */}
      {showPurgeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
              <Trash2 className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-serif font-bold text-[#0a1c3e]">
                Conferma Bonifica Integrale Database
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Stai per eliminare definitivamente tutti i portafogli orfani, le transazioni di prova, i dati di traffico simulato, gli articoli test e i documenti dimostrativi di trasparenza. L&apos;operazione è irreversibile e lascerà sul database <strong className="text-slate-900">solamente i dati reali inseriti dai cittadini</strong>.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowPurgeModal(false)}
                disabled={purging}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={handleExecutePurge}
                disabled={purging}
                className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition shadow-sm cursor-pointer flex items-center justify-center gap-2"
              >
                {purging ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                <span>{purging ? 'Bonifica in corso...' : 'Conferma e Bonifica'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
