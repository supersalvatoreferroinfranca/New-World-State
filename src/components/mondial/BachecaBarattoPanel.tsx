import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Store,
  Plus,
  Search,
  RefreshCw,
  Tag,
  MapPin,
  Repeat,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Pause,
  Play,
  Trash2,
  Check,
  X,
  ArrowUpRight,
  UserCheck
} from 'lucide-react';
import {
  BARTER_CATEGORIES,
  BarterCategory,
  ListingType,
  MondialListing,
  MondialTransaction,
  MondialWallet
} from '../../types/mondial';
import { safeFetch } from '../../services/api';

interface BachecaBarattoPanelProps {
  wallet: MondialWallet | null;
  sessionToken: string | null;
  onOpenPinSetup: () => void;
  onPurchaseSuccess: (result: { transaction: MondialTransaction; newBalance: number }) => Promise<void> | void;
  onReplyToRequest: (listing: MondialListing) => void;
  onSessionExpired: () => void;
  onNotify: (msg: { type: 'success' | 'error'; text: string }) => void;
}

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `idemp-list-${crypto.randomUUID()}`;
  }
  return `idemp-list-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function BachecaBarattoPanel({
  wallet,
  sessionToken,
  onOpenPinSetup,
  onPurchaseSuccess,
  onReplyToRequest,
  onSessionExpired,
  onNotify
}: BachecaBarattoPanelProps) {
  const [viewMode, setViewMode] = useState<'catalog' | 'mine'>('catalog');
  const [listings, setListings] = useState<MondialListing[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | ListingType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Create Listing Modal
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [formType, setFormType] = useState<ListingType>('offerta');
  const [formTitle, setFormTitle] = useState<string>('');
  const [formCategory, setFormCategory] = useState<BarterCategory>('Cibo & Agricoltura');
  const [formPrice, setFormPrice] = useState<string>('');
  const [formLocation, setFormLocation] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formRecurring, setFormRecurring] = useState<boolean>(false);
  const [isSubmittingCreate, setIsSubmittingCreate] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Purchase Modal
  const [purchaseTarget, setPurchaseTarget] = useState<MondialListing | null>(null);
  const [purchasePin, setPurchasePin] = useState<string>('');
  const [purchaseError, setPurchaseError] = useState<string | null>(null);
  const [isPurchasing, setIsPurchasing] = useState<boolean>(false);
  const purchaseIdempRef = useRef<string>('');

  // Row-level updating indicator
  const [updatingListingId, setUpdatingListingId] = useState<number | null>(null);

  const fetchListings = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (viewMode === 'mine') {
        if (!sessionToken) {
          setListings([]);
          setIsLoading(false);
          return;
        }
        params.set('mine', 'true');
      } else {
        params.set('status', 'active');
      }
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (categoryFilter !== 'all') params.set('category', categoryFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const headers: Record<string, string> = {};
      if (viewMode === 'mine' && sessionToken) {
        headers['Authorization'] = `Bearer ${sessionToken}`;
      }

      const res = await safeFetch(`/api/mondial/listings?${params.toString()}`, { headers });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json();
      if (res.ok && data.success) {
        setListings(Array.isArray(data.listings) ? data.listings : []);
      } else {
        setLoadError(data.message || 'Impossibile caricare la bacheca annunci.');
      }
    } catch (err: any) {
      setLoadError('Errore di connessione nel caricamento annunci: ' + (err?.message || 'Rete non disponibile'));
    } finally {
      setIsLoading(false);
    }
  }, [viewMode, typeFilter, categoryFilter, searchQuery, sessionToken, onSessionExpired]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchListings();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchListings]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (!sessionToken) {
      onSessionExpired();
      return;
    }

    const priceNum = parseFloat(formPrice);
    if (formTitle.trim().length < 3 || formTitle.trim().length > 120) {
      setCreateError('Il titolo deve essere compreso tra 3 e 120 caratteri.');
      return;
    }
    if (isNaN(priceNum) || priceNum <= 0 || priceNum > 100000) {
      setCreateError('Inserisci un valore valido tra 0,01 e 100.000 Ɱ.');
      return;
    }
    if (formDescription.trim().length < 10) {
      setCreateError('Descrivi il bene o servizio con almeno 10 caratteri.');
      return;
    }

    setIsSubmittingCreate(true);
    try {
      const res = await safeFetch('/api/mondial/listings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({
          title: formTitle.trim(),
          description: formDescription.trim(),
          category: formCategory,
          listing_type: formType,
          price_mondial: priceNum,
          is_recurring: formRecurring,
          location_hint: formLocation.trim() || null
        })
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json();
      if (res.ok && data.success) {
        setIsCreateOpen(false);
        setFormTitle('');
        setFormPrice('');
        setFormLocation('');
        setFormDescription('');
        setFormRecurring(false);
        onNotify({ type: 'success', text: 'Annuncio pubblicato nella Bacheca Baratto Solidale.' });
        await fetchListings();
      } else {
        setCreateError(data.message || 'Errore nella pubblicazione dell\'annuncio.');
      }
    } catch (err: any) {
      setCreateError('Errore di rete: ' + (err?.message || 'Impossibile salvare l\'annuncio'));
    } finally {
      setIsSubmittingCreate(false);
    }
  };

  const handleUpdateStatus = async (listingId: number, nextStatus: 'active' | 'paused' | 'completed' | 'removed') => {
    if (!sessionToken) {
      onSessionExpired();
      return;
    }
    setUpdatingListingId(listingId);
    try {
      const res = await safeFetch(
        nextStatus === 'removed' ? `/api/mondial/listings/${listingId}` : `/api/mondial/listings/${listingId}`,
        {
          method: nextStatus === 'removed' ? 'DELETE' : 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionToken}`
          },
          body: nextStatus === 'removed' ? undefined : JSON.stringify({ status: nextStatus })
        }
      );
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json();
      if (res.ok && data.success) {
        onNotify({
          type: 'success',
          text:
            nextStatus === 'removed'
              ? 'Annuncio rimosso dalla bacheca.'
              : nextStatus === 'paused'
              ? 'Annuncio messo in pausa.'
              : nextStatus === 'completed'
              ? 'Annuncio contrassegnato come completato.'
              : 'Annuncio riattivato con successo.'
        });
        await fetchListings();
      } else {
        onNotify({ type: 'error', text: data.message || 'Aggiornamento annuncio non riuscito.' });
      }
    } catch (err: any) {
      onNotify({ type: 'error', text: 'Errore di rete: ' + (err?.message || 'Operazione fallita') });
    } finally {
      setUpdatingListingId(null);
    }
  };

  const openPurchaseModal = (listing: MondialListing) => {
    setPurchaseTarget(listing);
    setPurchasePin('');
    setPurchaseError(null);
    purchaseIdempRef.current = createIdempotencyKey();
  };

  const handleConfirmPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseTarget) return;
    setPurchaseError(null);

    if (!sessionToken) {
      onSessionExpired();
      return;
    }
    if (!wallet?.has_pin) {
      setPurchaseError('Devi impostare il PIN dispositivo prima di completare acquisti.');
      return;
    }
    if (!/^\d{4,6}$/.test(purchasePin.trim())) {
      setPurchaseError('Inserisci il tuo PIN numerico a 4–6 cifre.');
      return;
    }
    if (wallet.balance < purchaseTarget.price_mondial) {
      setPurchaseError(`Saldo insufficiente (${wallet.balance.toFixed(2)} Ɱ disponibili).`);
      return;
    }

    setIsPurchasing(true);
    try {
      const res = await safeFetch(`/api/mondial/listings/${purchaseTarget.id}/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`
        },
        body: JSON.stringify({
          pin: purchasePin.trim(),
          idempotencyKey: purchaseIdempRef.current
        })
      });
      if (res.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await res.json();
      if (res.ok && data.success) {
        setPurchaseTarget(null);
        setPurchasePin('');
        await onPurchaseSuccess({ transaction: data.transaction, newBalance: data.newBalance });
        await fetchListings();
      } else {
        setPurchaseError(data.message || 'Acquisto non completato.');
      }
    } catch (err: any) {
      setPurchaseError('Errore di connessione: ' + (err?.message || 'Impossibile completare l\'acquisto'));
    } finally {
      setIsPurchasing(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* HEADER BAR & VIEW SWITCHER */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-[#0a1c3e]" />
            <h2 className="text-base sm:text-lg font-bold text-[#0a1c3e]">
              Bacheca Baratto Solidale
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Pubblica offerte o richieste di beni e servizi e concludi lo scambio istantaneamente in Ɱ con garanzia PIN.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('catalog')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                viewMode === 'catalog' ? 'bg-white text-[#0a1c3e] border border-slate-200' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Annunci Attivi
            </button>
            <button
              type="button"
              onClick={() => setViewMode('mine')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                viewMode === 'mine' ? 'bg-white text-[#0a1c3e] border border-slate-200' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              I Miei Annunci
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setIsCreateOpen(true);
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4 text-[#c5a880]" />
            <span>Pubblica Annuncio</span>
          </button>
        </div>
      </div>

      {/* SEARCH & FILTER TOOLBAR */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cerca bene, servizio o cittadino..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]/20"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | ListingType)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700"
          >
            <option value="all">Tutte le tipologie</option>
            <option value="offerta">Solo Offerte (Acquisto diretto)</option>
            <option value="richiesta">Solo Richieste</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700"
          >
            <option value="all">Tutte le categorie</option>
            {BARTER_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-1 flex justify-end">
          <button
            type="button"
            onClick={fetchListings}
            disabled={isLoading}
            title="Aggiorna bacheca"
            className="w-full md:w-10 h-9 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-[#0a1c3e]' : ''}`} />
          </button>
        </div>
      </div>

      {/* STATES: LOADING / ERROR / EMPTY / GRID */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 animate-pulse">
              <div className="flex justify-between">
                <div className="h-5 w-20 bg-slate-200 rounded-md" />
                <div className="h-5 w-16 bg-slate-200 rounded-md" />
              </div>
              <div className="h-4 w-3/4 bg-slate-200 rounded" />
              <div className="h-12 w-full bg-slate-100 rounded" />
              <div className="h-9 w-full bg-slate-200 rounded-xl" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-6 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <p className="text-xs font-semibold text-rose-800">{loadError}</p>
          <button
            type="button"
            onClick={fetchListings}
            className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-bold text-rose-800 cursor-pointer"
          >
            Riprova Caricamento
          </button>
        </div>
      ) : listings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center mx-auto">
            <Store className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            {viewMode === 'mine' ? 'Non hai ancora pubblicato annunci' : 'Nessun annuncio trovato con questi filtri'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {viewMode === 'mine'
              ? 'Proponi un bene artigianale, prodotti agricoli o una consulenza professionale da scambiare in Ɱ.'
              : 'Prova a modificare i criteri di ricerca oppure pubblica tu il primo annuncio solidale.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setIsCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#c5a880]" />
            <span>Pubblica Annuncio</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map((item) => {
            const isOwner = wallet ? Number(item.seller_citizen_id) === Number(wallet.citizen_id) : false;
            const isOffer = item.listing_type === 'offerta';
            const isRowBusy = updatingListingId === item.id;

            return (
              <article
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-3">
                  {/* Top Badges & Price */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
                          isOffer
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {isOffer ? 'Offerta' : 'Richiesta'}
                      </span>
                      {item.status !== 'active' && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                          {item.status === 'paused' ? 'In Pausa' : item.status === 'completed' ? 'Completato' : item.status}
                        </span>
                      )}
                      {item.is_recurring && (
                        <span
                          title="Disponibile per più scambi"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200"
                        >
                          <Repeat className="w-3 h-3" />
                          <span>Continuativo</span>
                        </span>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono tabular-nums font-extrabold text-base text-[#0a1c3e]">
                        {item.price_mondial.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Ɱ
                      </div>
                    </div>
                  </div>

                  {/* Title & Category */}
                  <div className="space-y-1">
                    <h3 className="font-bold text-sm text-slate-900 leading-snug line-clamp-2">{item.title}</h3>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Tag className="w-3 h-3 shrink-0" />
                      <span className="truncate">{item.category}</span>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{item.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-3">
                  {/* Seller & Location */}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="font-semibold text-slate-700 truncate">{item.seller_name}</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500 shrink-0">{item.seller_code}</span>
                  </div>

                  {item.location_hint && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{item.location_hint}</span>
                    </div>
                  )}

                  {/* Actions */}
                  {isOwner ? (
                    <div className="flex items-center gap-1.5 pt-1">
                      {item.status !== 'completed' && (
                        <button
                          type="button"
                          disabled={isRowBusy}
                          onClick={() => handleUpdateStatus(item.id, item.status === 'active' ? 'paused' : 'active')}
                          className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          {item.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          <span>{item.status === 'active' ? 'Pausa' : 'Riattiva'}</span>
                        </button>
                      )}
                      {item.status === 'active' && (
                        <button
                          type="button"
                          disabled={isRowBusy}
                          onClick={() => handleUpdateStatus(item.id, 'completed')}
                          className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Chiudi</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => handleUpdateStatus(item.id, 'removed')}
                        title="Elimina annuncio"
                        className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : item.status === 'active' ? (
                    isOffer ? (
                      <button
                        type="button"
                        onClick={() => openPurchaseModal(item)}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#c5a880]" />
                        <span>Acquista Ora ({item.price_mondial.toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onReplyToRequest(item)}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#0a1c3e] bg-white hover:bg-slate-50 text-[#0a1c3e] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                        <span>Rispondi via P2P</span>
                      </button>
                    )
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* MODAL: PUBLISH NEW LISTING */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#0a1c3e]">Pubblica Annuncio Solidale</h3>
                <p className="text-[11px] text-slate-500">Visibile a tutti i cittadini nella Bacheca Baratto</p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Tipologia Annuncio *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormType('offerta')}
                    className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                      formType === 'offerta'
                        ? 'bg-[#0a1c3e] text-white border-[#0a1c3e]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Offerta (Vendo in Ɱ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormType('richiesta')}
                    className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                      formType === 'richiesta'
                        ? 'bg-[#0a1c3e] text-white border-[#0a1c3e]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Richiesta (Cerco)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Titolo Bene o Servizio *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="es. Olio extravergine biologico 5L oppure Consulenza legale"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]/20"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Categoria *
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as BarterCategory)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white font-medium"
                  >
                    {BARTER_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Valore (Ɱ) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max="100000"
                    required
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="es. 75.00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono tabular-nums font-bold focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Zona / Modalità di Consegna (Opzionale)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  placeholder="es. Roma Nord / Spedizione / Videochiamata online"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]/20"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Descrizione Dettagliata *
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={1500}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Specifica quantità, condizioni, tempistiche o dettagli dello scambio..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]/20"
                />
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formRecurring}
                  onChange={(e) => setFormRecurring(e.target.checked)}
                  className="mt-0.5 accent-[#0a1c3e]"
                />
                <span className="text-xs text-slate-700 leading-snug">
                  <strong>Annuncio continuativo:</strong> resta attivo dopo l&apos;acquisto per scambi multipli (es. consulenze, lezioni, forniture ricorrenti).
                </span>
              </label>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="flex-1 min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCreate}
                  className="flex-1 min-h-[42px] rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingCreate ? 'Pubblicazione...' : 'Pubblica Ora'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: INSTANT PURCHASE WITH MANDATORY PIN */}
      {purchaseTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Acquisto Istantaneo Bacheca
                </span>
                <h3 className="text-base font-bold text-[#0a1c3e] mt-0.5">{purchaseTarget.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPurchaseTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Venditore:</span>
                <span className="font-semibold text-slate-800 text-right">
                  {purchaseTarget.seller_name} ({purchaseTarget.seller_code})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Importo Scambio:</span>
                <span className="font-mono tabular-nums font-extrabold text-[#0a1c3e]">
                  {purchaseTarget.price_mondial.toLocaleString('it-IT', { minimumFractionDigits: 2 })} Ɱ
                </span>
              </div>
              <div className="flex justify-between gap-2 pt-1.5 border-t border-slate-200">
                <span className="text-slate-500">Tuo Saldo Attuale:</span>
                <span className="font-mono tabular-nums font-semibold text-slate-700">
                  {wallet ? wallet.balance.toLocaleString('it-IT', { minimumFractionDigits: 2 }) : '0,00'} Ɱ
                </span>
              </div>
            </div>

            {purchaseError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{purchaseError}</span>
              </div>
            )}

            {!wallet?.has_pin ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3 text-xs text-amber-950">
                <div className="flex items-start gap-2">
                  <KeyRound className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p>
                    <strong>PIN Obbligatorio Mancante:</strong> imposta prima il tuo PIN di sicurezza (4–6 cifre) per autorizzare gli acquisti in Ɱ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPurchaseTarget(null);
                    onOpenPinSetup();
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white font-bold text-xs cursor-pointer"
                >
                  Imposta PIN Dispositivo Ora
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmPurchase} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    PIN di Sicurezza Dispositivo (4–6 cifre) *
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]{4,6}"
                    maxLength={6}
                    required
                    value={purchasePin}
                    onChange={(e) => setPurchasePin(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-center text-lg tracking-[0.3em] font-mono focus:outline-none focus:ring-2 focus:ring-[#0a1c3e]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPurchaseTarget(null)}
                    className="flex-1 min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Annulla
                  </button>
                  <button
                    type="submit"
                    disabled={isPurchasing || wallet.balance < purchaseTarget.price_mondial}
                    className="flex-1 min-h-[42px] rounded-xl bg-[#0a1c3e] hover:bg-[#142d5c] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isPurchasing ? 'Regolamento...' : 'Conferma Acquisto'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
