export interface SharedCitizenSession {
  id: number;
  firstName: string;
  surname: string;
  username: string;
  email: string;
  citizenCode: string;
  status?: string;
  isAmbassador: boolean;
  isPeacekeeper: boolean;
  operationalRole?: string | null;
  isAdmin?: boolean;
}

const STORAGE_KEY = 'nws_democracy_citizen';
const TOKEN_STORAGE_KEY = 'nws_democracy_token';
const SESSION_EVENT = 'nws_unified_session_changed';
const LEGACY_CITIZEN_EVENT = 'nws_citizen_updated';

// Signed Bearer session token cached in memory and persisted in web storage to remember device login across tabs and reloads.
let inMemoryToken: string | null = null;
let lastKnownCitizenId: number | null = null;

export function readStoredCitizen(): SharedCitizenSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.id) return null;
    return parsed as SharedCitizenSession;
  } catch {
    return null;
  }
}

export function getCitizenSessionToken(): string | null {
  if (typeof window === 'undefined') return inMemoryToken;
  if (inMemoryToken) return inMemoryToken;
  try {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (storedToken) {
      inMemoryToken = storedToken;
      return storedToken;
    }
  } catch {}
  return inMemoryToken;
}

function notifySessionListeners() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(SESSION_EVENT));
  window.dispatchEvent(new Event(LEGACY_CITIZEN_EVENT));
}

export function setUnifiedCitizenSession(
  citizen: SharedCitizenSession,
  token?: string | null
): void {
  if (typeof window !== 'undefined') {
    const serialized = JSON.stringify(citizen);
    sessionStorage.setItem(STORAGE_KEY, serialized);
    localStorage.setItem(STORAGE_KEY, serialized);

    if (token !== undefined) {
      if (token) {
        sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
        inMemoryToken = token;
      } else {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        inMemoryToken = null;
      }
    }
  } else if (token !== undefined) {
    inMemoryToken = token || null;
  }
  lastKnownCitizenId = citizen.id;
  notifySessionListeners();
}

export function clearCitizenSessionToken(): void {
  inMemoryToken = null;
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
  notifySessionListeners();
}

export function clearUnifiedCitizenSession(): void {
  inMemoryToken = null;
  lastKnownCitizenId = null;
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
  notifySessionListeners();
}

export function subscribeCitizenSession(
  listener: (state: { citizen: SharedCitizenSession | null; token: string | null }) => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  const emit = () => {
    const citizen = readStoredCitizen();
    if (!citizen) {
      inMemoryToken = null;
      lastKnownCitizenId = null;
    } else if (lastKnownCitizenId !== null && lastKnownCitizenId !== citizen.id) {
      inMemoryToken = null;
      lastKnownCitizenId = citizen.id;
    } else {
      lastKnownCitizenId = citizen.id;
    }
    listener({ citizen, token: inMemoryToken });
  };

  window.addEventListener(SESSION_EVENT, emit);
  window.addEventListener('storage', emit);
  return () => {
    window.removeEventListener(SESSION_EVENT, emit);
    window.removeEventListener('storage', emit);
  };
}
