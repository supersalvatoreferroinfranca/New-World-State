/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * New World State - Transparency & Financial Audit Service
 * Manages bank statements (estratti conto), expense reports (rendiconti di spesa),
 * and financial balance sheets for public inspection by citizens and supporters.
 */

import { safeFetch } from './api';

export interface FinancialDocument {
  id: string;
  title: string;
  category: 'bank_statement' | 'expense_report' | 'balance_sheet' | 'receipt_invoice';
  period: string; // e.g. "Q4 2025", "Anno 2025", "Gennaio - Giugno 2025"
  year: number;
  fileName: string;
  fileSize: string;
  fileData?: string; // Base64 data URL or external URL
  totalAmount?: string; // e.g. "€ 12.450,00"
  uploadDate: string; // ISO date string
  notes: string;
  published: boolean;
}

const STORAGE_KEY = 'nws_transparency_documents_v1';

const INITIAL_DOCUMENTS: FinancialDocument[] = [];

function getAdminPassword(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('nws_admin_password') || sessionStorage.getItem('nws_admin_password') || '';
}

let inFlightTransparencyFetch: Promise<FinancialDocument[]> | null = null;

export async function fetchFinancialDocumentsFromServer(): Promise<FinancialDocument[]> {
  if (inFlightTransparencyFetch) return inFlightTransparencyFetch;

  inFlightTransparencyFetch = (async () => {
    try {
      const res = await safeFetch('/api/transparency/documents');
      if (res.ok) {
        const data = await res.json();
        if (data && data.success && Array.isArray(data.documents)) {
          if (typeof window !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data.documents));
            window.dispatchEvent(new CustomEvent('nws_transparency_updated', { detail: data.documents }));
          }
          return data.documents;
        }
      }
    } catch (e) {
      console.warn('[TRANSPARENCY-SYNC] Network or server unreachable, using cache:', e);
    } finally {
      inFlightTransparencyFetch = null;
    }
    return getFinancialDocuments();
  })();

  return inFlightTransparencyFetch;
}

export function getFinancialDocuments(): FinancialDocument[] {
  if (typeof window === 'undefined') return INITIAL_DOCUMENTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('[TRANSPARENCY-GET-ERR]', err);
  }
  return INITIAL_DOCUMENTS;
}

export function getPublicFinancialDocuments(): FinancialDocument[] {
  return getFinancialDocuments().filter(d => d.published === true);
}

export async function saveFinancialDocuments(docs: FinancialDocument[]): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
    window.dispatchEvent(new CustomEvent('nws_transparency_updated', { detail: docs }));

    // Authoritatively synchronize with server database
    await safeFetch('/api/transparency/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-password': getAdminPassword()
      },
      body: JSON.stringify({ documents: docs })
    }).catch(err => console.warn('[TRANSPARENCY-SERVER-SYNC-ERR]', err));
  } catch (err) {
    console.error('[TRANSPARENCY-SAVE-ERR]', err);
  }
}

export async function addFinancialDocument(doc: Omit<FinancialDocument, 'id' | 'uploadDate'>): Promise<FinancialDocument> {
  const current = getFinancialDocuments();
  const newDoc: FinancialDocument = {
    ...doc,
    id: 'doc-nws-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
    uploadDate: new Date().toISOString()
  };
  const updated = [newDoc, ...current];
  await saveFinancialDocuments(updated);
  return newDoc;
}

export async function updateFinancialDocument(id: string, updates: Partial<FinancialDocument>): Promise<boolean> {
  const current = getFinancialDocuments();
  const index = current.findIndex(d => d.id === id);
  if (index === -1) return false;
  current[index] = { ...current[index], ...updates };
  await saveFinancialDocuments(current);

  // If published status was toggled, also send direct targeted toggle request to ensure immediate server update
  if (updates.published !== undefined) {
    await safeFetch('/api/transparency/toggle', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-password': getAdminPassword()
      },
      body: JSON.stringify({ id, published: updates.published })
    }).catch(() => {});
  }

  return true;
}

export async function deleteFinancialDocument(id: string): Promise<boolean> {
  const current = getFinancialDocuments();
  const filtered = current.filter(d => d.id !== id);
  if (filtered.length === current.length) return false;
  await saveFinancialDocuments(filtered);

  // Directly call server delete endpoint
  await safeFetch(`/api/transparency/documents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      'x-admin-password': getAdminPassword()
    }
  }).catch(() => {});

  return true;
}

/**
 * Generate a downloadable synthetic PDF / Text proof for documents without binary payloads
 */
export function downloadFinancialDocument(doc: FinancialDocument): void {
  if (doc.fileData && doc.fileData.startsWith('data:')) {
    const link = document.createElement('a');
    link.href = doc.fileData;
    link.download = doc.fileName || `${doc.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return;
  }

  // Create formatted institutional transparency PDF/Text certificate payload
  const reportContent = `
================================================================================
NEW WORLD STATE ORGANIZATION - OFFICIAL FINANCIAL TRANSPARENCY ARCHIVE
Via San Basilio 12, San Giovanni La Punta (CT) Italy • C.F. 90076060871
Conto Corrente Ufficiale IBAN: IT70F0326816900052535344000
================================================================================

DOCUMENTO ISTITUZIONALE: ${doc.title.toUpperCase()}
CATEGORIA: ${getCategoryLabel(doc.category).toUpperCase()}
PERIODO DI RIFERIMENTO: ${doc.period} (Anno ${doc.year})
DATA DI PUBBLICAZIONE: ${new Date(doc.uploadDate).toLocaleDateString('it-IT')}
IMPORTO / SALDO RIFERITO: ${doc.totalAmount || 'Vedi dettaglio allegato'}
ID DOCUMENTO: ${doc.id}

NOTE & RELAZIONE SULL'USO DEI FONDI:
${doc.notes || 'Nessuna nota aggiuntiva.'}

ATTESTAZIONE DI CONFORMITA':
Il presente documento attesta la trasparenza e la corretta rendicontazione dei fondi
ricevuti e delle spese sostenute per il funzionamento dell'infrastruttura democratica,
delle piattaforme di voto digitale e delle missioni civiche internazionali del New World State.

Pubblicato ad uso esclusivo di consultazione per i Cittadini Sovrani iscritti.
================================================================================
  `.trim();

  const blob = new Blob([reportContent], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = doc.fileName || `NWS_Trasparenza_${doc.year}_${doc.id}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getCategoryLabel(category: FinancialDocument['category'], lang = 'it'): string {
  const map: Record<FinancialDocument['category'], { it: string; en: string }> = {
    bank_statement: {
      it: 'Estratto Conto Bancario',
      en: 'Bank Statement'
    },
    expense_report: {
      it: 'Rendiconto Spese & Uscite',
      en: 'Expense Report'
    },
    balance_sheet: {
      it: 'Bilancio d\'Esercizio',
      en: 'Balance Sheet'
    },
    receipt_invoice: {
      it: 'Giustificativo / Ricevuta',
      en: 'Receipt & Expense Proof'
    }
  };
  return map[category]?.[lang === 'it' ? 'it' : 'en'] || category;
}
