import crypto from 'crypto';
import {
  BARTER_CATEGORIES,
  BarterCategory,
  ListingStatus,
  ListingType,
  MondialListing,
  MondialTransaction,
  MondialWallet,
  PublicLedgerEntry,
  ReferredCitizenDetail
} from '../types/mondial.ts';

export { BARTER_CATEGORIES };
export type {
  BarterCategory,
  ListingStatus,
  ListingType,
  MondialListing,
  MondialTransaction,
  MondialWallet,
  PublicLedgerEntry,
  ReferredCitizenDetail
};

const MAX_PIN_ATTEMPTS = 5;
const PIN_LOCK_MINUTES = 15;
const PBKDF2_ITERATIONS = 100000;
const PBKDF2_KEYLEN = 32;

function requireDb(dbPool: any) {
  if (!dbPool) {
    throw new Error('Connessione al database PostgreSQL Neon non disponibile.');
  }
}

function derivePinHex(pin: string, saltHex: string): string {
  return crypto.pbkdf2Sync(pin, saltHex, PBKDF2_ITERATIONS, PBKDF2_KEYLEN, 'sha256').toString('hex');
}

function legacyHashPin(pin: string): string {
  return crypto.createHash('sha256').update(pin + '_nws_mondial_salt_2026').digest('hex');
}

function safeHexEqual(hexA: string, hexB: string): boolean {
  if (!hexA || !hexB || hexA.length !== hexB.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(hexA, 'hex'), Buffer.from(hexB, 'hex'));
  } catch {
    return false;
  }
}

export function createSaltedPinRecord(pin: string): { pinHash: string; pinSalt: string } {
  const clean = pin.trim();
  const pinSalt = crypto.randomBytes(16).toString('hex');
  const derived = derivePinHex(clean, pinSalt);
  return {
    pinHash: `pbkdf2$${pinSalt}$${derived}`,
    pinSalt
  };
}

export function verifyPinAgainstRow(
  pin: string,
  row: { pin_hash?: string | null; pin_salt?: string | null }
): { valid: boolean; needsUpgrade: boolean } {
  const clean = (pin || '').trim();
  const storedHash = row.pin_hash || '';
  if (!storedHash || !clean) {
    return { valid: false, needsUpgrade: false };
  }

  if (storedHash.startsWith('pbkdf2$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return { valid: false, needsUpgrade: false };
    const [, saltHex, expectedHex] = parts;
    const candidateHex = derivePinHex(clean, saltHex);
    return { valid: safeHexEqual(candidateHex, expectedHex), needsUpgrade: false };
  }

  if (row.pin_salt) {
    const candidateHex = derivePinHex(clean, row.pin_salt);
    return { valid: safeHexEqual(candidateHex, storedHash), needsUpgrade: false };
  }

  // Legacy SHA-256 compatibility check (auto-upgraded on first valid verification)
  const legacyCandidate = legacyHashPin(clean);
  const valid = safeHexEqual(legacyCandidate, storedHash);
  return { valid, needsUpgrade: valid };
}

export function maskCitizenCode(code: string): string {
  if (!code) return 'NWS-***';
  const clean = code.trim();
  if (clean.toUpperCase().includes('SYSTEM') || clean.toUpperCase().includes('SISTEMA')) {
    return 'FONDO SOLIDALE NWS';
  }
  if (clean.length <= 6) {
    return clean.slice(0, 2) + '***' + clean.slice(-1);
  }
  return clean.slice(0, 4) + '***' + clean.slice(-4);
}

function mapTransactionRow(r: any): MondialTransaction {
  return {
    id: r.id,
    tx_hash: r.tx_hash,
    sender_citizen_id: r.sender_citizen_id,
    sender_code: r.sender_code,
    sender_name: r.sender_name || 'Cittadino NWS',
    receiver_citizen_id: r.receiver_citizen_id,
    receiver_code: r.receiver_code,
    receiver_name: r.receiver_name || 'Cittadino NWS',
    amount: parseFloat(r.amount),
    category: r.category as BarterCategory,
    description: r.description,
    idempotency_key: r.idempotency_key || null,
    listing_id: r.listing_id ? Number(r.listing_id) : null,
    status: r.status,
    created_at: r.created_at
  };
}

function mapListingRow(r: any): MondialListing {
  return {
    id: Number(r.id),
    seller_citizen_id: Number(r.seller_citizen_id),
    seller_code: r.seller_code,
    seller_name: r.seller_name,
    title: r.title,
    description: r.description,
    category: r.category as BarterCategory,
    listing_type: r.listing_type as ListingType,
    price_mondial: parseFloat(r.price_mondial),
    is_recurring: Boolean(r.is_recurring),
    location_hint: r.location_hint || null,
    status: r.status as ListingStatus,
    created_at: r.created_at,
    updated_at: r.updated_at
  };
}

/**
 * Inizializza e aggiorna le tabelle del circuito Mondial (Ɱ) su PostgreSQL Neon
 */
export async function ensureMondialTables(dbPool: any): Promise<void> {
  if (!dbPool) return;
  try {
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS nws_mondial_wallets (
        id SERIAL PRIMARY KEY,
        citizen_id INT UNIQUE,
        citizen_code TEXT NOT NULL UNIQUE,
        balance NUMERIC(14,2) DEFAULT 5000.00,
        pin_hash TEXT,
        pin_salt TEXT,
        pin_failed_attempts INT DEFAULT 0,
        pin_locked_until TIMESTAMPTZ,
        referral_count INT DEFAULT 0,
        referral_bonus_awarded BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      ALTER TABLE nws_mondial_wallets ADD COLUMN IF NOT EXISTS pin_salt TEXT;
      ALTER TABLE nws_mondial_wallets ADD COLUMN IF NOT EXISTS pin_failed_attempts INT DEFAULT 0;
      ALTER TABLE nws_mondial_wallets ADD COLUMN IF NOT EXISTS pin_locked_until TIMESTAMPTZ;
      CREATE INDEX IF NOT EXISTS idx_mondial_wallets_code ON nws_mondial_wallets(LOWER(citizen_code));

      CREATE TABLE IF NOT EXISTS nws_mondial_transactions (
        id SERIAL PRIMARY KEY,
        tx_hash VARCHAR(64) UNIQUE NOT NULL,
        sender_citizen_id INT,
        sender_code TEXT NOT NULL,
        sender_name TEXT,
        receiver_citizen_id INT,
        receiver_code TEXT NOT NULL,
        receiver_name TEXT,
        amount NUMERIC(14,2) NOT NULL,
        category VARCHAR(60) NOT NULL,
        description TEXT NOT NULL,
        idempotency_key VARCHAR(80),
        listing_id INT,
        status VARCHAR(20) DEFAULT 'completed',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      ALTER TABLE nws_mondial_transactions ADD COLUMN IF NOT EXISTS idempotency_key VARCHAR(80);
      ALTER TABLE nws_mondial_transactions ADD COLUMN IF NOT EXISTS listing_id INT;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_mondial_tx_idempotency ON nws_mondial_transactions(idempotency_key) WHERE idempotency_key IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_mondial_tx_sender ON nws_mondial_transactions(sender_code);
      CREATE INDEX IF NOT EXISTS idx_mondial_tx_receiver ON nws_mondial_transactions(receiver_code);
      CREATE INDEX IF NOT EXISTS idx_mondial_tx_created ON nws_mondial_transactions(created_at DESC);

      CREATE TABLE IF NOT EXISTS nws_citizen_referrals (
        id SERIAL PRIMARY KEY,
        referrer_citizen_id INT NOT NULL,
        referred_citizen_id INT UNIQUE NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_cit_referrals_referrer ON nws_citizen_referrals(referrer_citizen_id);

      CREATE TABLE IF NOT EXISTS nws_mondial_listings (
        id SERIAL PRIMARY KEY,
        seller_citizen_id INT NOT NULL,
        seller_code TEXT NOT NULL,
        seller_name TEXT NOT NULL,
        title VARCHAR(120) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(60) NOT NULL,
        listing_type VARCHAR(20) NOT NULL DEFAULT 'offerta',
        price_mondial NUMERIC(14,2) NOT NULL,
        is_recurring BOOLEAN DEFAULT FALSE,
        location_hint VARCHAR(120),
        status VARCHAR(20) NOT NULL DEFAULT 'active',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_mondial_listings_status ON nws_mondial_listings(status);
      CREATE INDEX IF NOT EXISTS idx_mondial_listings_category ON nws_mondial_listings(category);
      CREATE INDEX IF NOT EXISTS idx_mondial_listings_seller ON nws_mondial_listings(seller_citizen_id);
      CREATE INDEX IF NOT EXISTS idx_mondial_listings_created ON nws_mondial_listings(created_at DESC);
    `);

    await dbPool.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'chk_mondial_balance_nonneg'
        ) THEN
          ALTER TABLE nws_mondial_wallets
          ADD CONSTRAINT chk_mondial_balance_nonneg CHECK (balance >= 0);
        END IF;
      END $$;
    `);

    console.log('[MONDIAL] Circuit tables verified and initialized.');
  } catch (err: any) {
    console.warn('[MONDIAL] ensureMondialTables warning:', err.message);
  }
}

/**
 * Registra un tentativo PIN errato al di fuori della transazione di pagamento per persistenza su rollback
 */
async function recordFailedPinAttempt(dbPool: any, walletId: number, currentAttempts: number): Promise<number> {
  const nextAttempts = (currentAttempts || 0) + 1;
  if (nextAttempts >= MAX_PIN_ATTEMPTS) {
    await dbPool.query(
      `UPDATE nws_mondial_wallets
       SET pin_failed_attempts = $1,
           pin_locked_until = NOW() + ($2 || ' minutes')::INTERVAL,
           updated_at = NOW()
       WHERE id = $3`,
      [nextAttempts, String(PIN_LOCK_MINUTES), walletId]
    );
  } else {
    await dbPool.query(
      `UPDATE nws_mondial_wallets
       SET pin_failed_attempts = $1,
           updated_at = NOW()
       WHERE id = $2`,
      [nextAttempts, walletId]
    );
  }
  return nextAttempts;
}

function assertNotPinLocked(walletRow: any) {
  if (walletRow.pin_locked_until) {
    const lockedUntilMs = new Date(walletRow.pin_locked_until).getTime();
    if (!isNaN(lockedUntilMs) && lockedUntilMs > Date.now()) {
      const remainingMin = Math.max(1, Math.ceil((lockedUntilMs - Date.now()) / 60000));
      throw new Error(
        `PIN temporaneamente bloccato dopo troppi tentativi errati. Riprova tra ${remainingMin} ${remainingMin === 1 ? 'minuto' : 'minuti'}.`
      );
    }
  }
}

/**
 * Ottiene o crea il portafoglio Mondial per il cittadino approvato con credito iniziale di 5.000 Ɱ
 */
export async function getOrCreateWallet(
  dbPool: any,
  citizenId: number,
  citizenCode: string,
  citizenName: string
): Promise<{ wallet: MondialWallet; transactions: MondialTransaction[] }> {
  requireDb(dbPool);
  const normCode = (citizenCode || `NWS-CIT-${citizenId}`).trim().toUpperCase();

  const res = await dbPool.query(
    `SELECT id, citizen_id, citizen_code, balance, pin_hash, pin_locked_until, referral_count, referral_bonus_awarded, created_at, updated_at
     FROM nws_mondial_wallets
     WHERE citizen_id = $1 OR UPPER(citizen_code) = $2
     LIMIT 1`,
    [citizenId, normCode]
  );

  let walletData: any;
  if (res.rows.length > 0) {
    walletData = res.rows[0];
    // Riallinea citizen_id se il wallet era stato creato prima via codice
    if (!walletData.citizen_id && citizenId) {
      await dbPool.query(
        `UPDATE nws_mondial_wallets SET citizen_id = $1, updated_at = NOW() WHERE id = $2`,
        [citizenId, walletData.id]
      );
      walletData.citizen_id = citizenId;
    }
  } else {
    const ins = await dbPool.query(
      `INSERT INTO nws_mondial_wallets (citizen_id, citizen_code, balance, referral_count, referral_bonus_awarded)
       VALUES ($1, $2, 5000.00, 0, FALSE)
       ON CONFLICT (citizen_code) DO UPDATE SET citizen_id = COALESCE(nws_mondial_wallets.citizen_id, EXCLUDED.citizen_id)
       RETURNING *`,
      [citizenId, normCode]
    );
    walletData = ins.rows[0];

    const initialTxHash = `TX-Ɱ-INIT-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    await dbPool.query(
      `INSERT INTO nws_mondial_transactions 
       (tx_hash, sender_citizen_id, sender_code, sender_name, receiver_citizen_id, receiver_code, receiver_name, amount, category, description, status)
       VALUES ($1, NULL, 'NWS-SISTEMA', 'Anagrafe Centrale NWS', $2, $3, $4, 5000.00, 'Aiuto Reciproco', 'Accredito di benvenuto istituzionale per la partecipazione al baratto solidale', 'completed')
       ON CONFLICT (tx_hash) DO NOTHING`,
      [initialTxHash, citizenId, walletData.citizen_code || normCode, citizenName || 'Cittadino Sovrano']
    );
  }

  // Verifica referrals approvati per bonus 50 iscritti
  const refCountRes = await dbPool.query(
    `SELECT COUNT(*) as count
     FROM nws_citizen_referrals r
     JOIN citizens c ON c.id = r.referred_citizen_id
     WHERE r.referrer_citizen_id = $1`,
    [citizenId]
  );
  const actualRefCount = parseInt(refCountRes.rows[0]?.count || '0', 10);

  if (actualRefCount >= 50 && !walletData.referral_bonus_awarded) {
    const bonusTxHash = `TX-Ɱ-BONUS-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const updated = await dbPool.query(
      `UPDATE nws_mondial_wallets
       SET balance = balance + 5000.00, referral_count = $1, referral_bonus_awarded = TRUE, updated_at = NOW()
       WHERE id = $2 AND referral_bonus_awarded = FALSE
       RETURNING *`,
      [actualRefCount, walletData.id]
    );
    if (updated.rows.length > 0) {
      walletData = updated.rows[0];
      await dbPool.query(
        `INSERT INTO nws_mondial_transactions 
         (tx_hash, sender_citizen_id, sender_code, sender_name, receiver_citizen_id, receiver_code, receiver_name, amount, category, description, status)
         VALUES ($1, NULL, 'NWS-SISTEMA', 'Comunità Solidale NWS', $2, $3, $4, 5000.00, 'Aiuto Reciproco', 'Premio Solidale per aver favorito l''adesione di oltre 50 cittadini sovrani', 'completed')`,
        [bonusTxHash, citizenId, walletData.citizen_code || normCode, citizenName || 'Cittadino Sovrano']
      );
    }
  } else if (actualRefCount !== walletData.referral_count) {
    await dbPool.query(
      `UPDATE nws_mondial_wallets SET referral_count = $1, updated_at = NOW() WHERE id = $2`,
      [actualRefCount, walletData.id]
    );
    walletData.referral_count = actualRefCount;
  }

  const effectiveCode = (walletData.citizen_code || normCode).trim().toUpperCase();
  const txRes = await dbPool.query(
    `SELECT * FROM nws_mondial_transactions
     WHERE sender_citizen_id = $1 OR receiver_citizen_id = $1 OR UPPER(sender_code) = $2 OR UPPER(receiver_code) = $2
     ORDER BY created_at DESC
     LIMIT 60`,
    [citizenId, effectiveCode]
  );

  const resultWallet: MondialWallet = {
    id: walletData.id,
    citizen_id: walletData.citizen_id,
    citizen_code: effectiveCode,
    citizen_name: citizenName || 'Cittadino Sovrano',
    balance: parseFloat(walletData.balance),
    has_pin: Boolean(walletData.pin_hash),
    pin_locked_until: walletData.pin_locked_until || null,
    referral_count: walletData.referral_count || 0,
    referral_bonus_awarded: Boolean(walletData.referral_bonus_awarded),
    created_at: walletData.created_at,
    updated_at: walletData.updated_at
  };

  return {
    wallet: resultWallet,
    transactions: txRes.rows.map(mapTransactionRow)
  };
}

/**
 * Imposta o aggiorna il PIN numerico obbligatorio (4-6 cifre) con hashing PBKDF2-SHA256 salato per singolo wallet
 */
export async function setWalletPin(
  dbPool: any,
  citizenId: number,
  pin: string,
  currentPin?: string
): Promise<{ success: boolean; message: string }> {
  requireDb(dbPool);
  const cleanPin = (pin || '').trim();
  if (!/^\d{4,6}$/.test(cleanPin)) {
    throw new Error('Il PIN deve essere composto esclusivamente da 4 a 6 cifre numeriche.');
  }

  const wRes = await dbPool.query(
    `SELECT id, pin_hash, pin_salt, pin_failed_attempts, pin_locked_until
     FROM nws_mondial_wallets
     WHERE citizen_id = $1
     LIMIT 1`,
    [citizenId]
  );

  if (wRes.rows.length === 0) {
    throw new Error('Portafoglio non trovato. Ricarica il portafoglio e riprova.');
  }

  const walletRow = wRes.rows[0];
  if (walletRow.pin_hash) {
    assertNotPinLocked(walletRow);
    if (!currentPin || !currentPin.trim()) {
      throw new Error('Inserisci il PIN attuale per poterlo modificare.');
    }
    const { valid } = verifyPinAgainstRow(currentPin, walletRow);
    if (!valid) {
      const nextCount = await recordFailedPinAttempt(dbPool, walletRow.id, walletRow.pin_failed_attempts || 0);
      const remaining = Math.max(0, MAX_PIN_ATTEMPTS - nextCount);
      throw new Error(
        remaining > 0
          ? `PIN attuale non corretto (${remaining} ${remaining === 1 ? 'tentativo rimasto' : 'tentativi rimasti'}).`
          : `PIN temporaneamente bloccato per ${PIN_LOCK_MINUTES} minuti dopo troppi tentativi errati.`
      );
    }
  }

  const { pinHash, pinSalt } = createSaltedPinRecord(cleanPin);
  await dbPool.query(
    `UPDATE nws_mondial_wallets
     SET pin_hash = $1,
         pin_salt = $2,
         pin_failed_attempts = 0,
         pin_locked_until = NULL,
         updated_at = NOW()
     WHERE id = $3`,
    [pinHash, pinSalt, walletRow.id]
  );

  return { success: true, message: 'PIN di sicurezza salvato e attivato sul dispositivo.' };
}

/**
 * Helper interno per regolamento atomico P2P e acquisto annunci con PIN obbligatorio e idempotenza
 */
async function executeAtomicSettlement(
  dbPool: any,
  params: {
    senderCitizenId: number;
    senderCode: string;
    senderName: string;
    receiverCode?: string;
    amount?: number;
    category?: BarterCategory;
    description?: string;
    pin: string;
    idempotencyKey?: string;
    listingId?: number;
  }
): Promise<{
  success: boolean;
  transaction: MondialTransaction;
  newBalance: number;
  listing?: MondialListing;
  idempotentReplay?: boolean;
}> {
  requireDb(dbPool);
  const { senderCitizenId, senderCode, senderName, pin, idempotencyKey, listingId } = params;
  const cleanIdemp = idempotencyKey ? String(idempotencyKey).trim().slice(0, 80) : null;

  if (cleanIdemp) {
    const existingRes = await dbPool.query(
      `SELECT * FROM nws_mondial_transactions WHERE idempotency_key = $1 LIMIT 1`,
      [cleanIdemp]
    );
    if (existingRes.rows.length > 0) {
      const existingTx = existingRes.rows[0];
      if (Number(existingTx.sender_citizen_id) !== Number(senderCitizenId)) {
        throw new Error('Chiave di idempotenza associata ad un altro cittadino.');
      }
      const balRes = await dbPool.query(
        `SELECT balance FROM nws_mondial_wallets WHERE citizen_id = $1 LIMIT 1`,
        [senderCitizenId]
      );
      return {
        success: true,
        transaction: mapTransactionRow(existingTx),
        newBalance: parseFloat(balRes.rows[0]?.balance || '0'),
        idempotentReplay: true
      };
    }
  }

  const client = await dbPool.connect();
  let updatedListing: MondialListing | undefined;

  try {
    await client.query('BEGIN');

    let effectiveReceiverCode = (params.receiverCode || '').trim().toUpperCase();
    let effectiveAmount = Number(params.amount);
    let effectiveCategory = params.category as BarterCategory;
    let effectiveDescription = (params.description || '').trim();
    let lockedListing: any = null;

    if (listingId) {
      const lRes = await client.query(
        `SELECT * FROM nws_mondial_listings WHERE id = $1 FOR UPDATE`,
        [listingId]
      );
      if (lRes.rows.length === 0) {
        throw new Error('Annuncio non trovato nella Bacheca Baratto.');
      }
      lockedListing = lRes.rows[0];
      if (lockedListing.status !== 'active') {
        throw new Error('Questo annuncio non è più attivo o è già stato completato.');
      }
      if (lockedListing.listing_type !== 'offerta') {
        throw new Error('Per le richieste di baratto invia una proposta P2P al richiedente.');
      }
      if (Number(lockedListing.seller_citizen_id) === Number(senderCitizenId)) {
        throw new Error('Non puoi acquistare il tuo stesso annuncio.');
      }
      effectiveReceiverCode = String(lockedListing.seller_code || '').trim().toUpperCase();
      effectiveAmount = parseFloat(lockedListing.price_mondial);
      effectiveCategory = lockedListing.category as BarterCategory;
      effectiveDescription = `Scambio Bacheca #${lockedListing.id}: ${lockedListing.title}`.slice(0, 240);
    }

    if (isNaN(effectiveAmount) || effectiveAmount <= 0 || effectiveAmount > 1000000) {
      throw new Error('Importo di baratto non valido: deve essere compreso tra 0,01 e 1.000.000 Ɱ.');
    }
    if (!effectiveDescription || effectiveDescription.length < 3) {
      throw new Error('La causale del baratto (descrizione del bene o servizio) è obbligatoria.');
    }
    if (!effectiveCategory || !BARTER_CATEGORIES.includes(effectiveCategory)) {
      throw new Error('Seleziona una categoria di baratto valida.');
    }
    if (!effectiveReceiverCode) {
      throw new Error('Specificare il codice cittadino destinatario.');
    }

    const normSenderCode = senderCode.trim().toUpperCase();
    if (normSenderCode === effectiveReceiverCode) {
      throw new Error('Non è possibile trasferire Mondial a se stessi.');
    }

    // 1. Blocca e verifica il portafoglio del mittente
    const sRes = await client.query(
      `SELECT id, citizen_id, citizen_code, balance, pin_hash, pin_salt, pin_failed_attempts, pin_locked_until
       FROM nws_mondial_wallets
       WHERE citizen_id = $1
       FOR UPDATE`,
      [senderCitizenId]
    );
    if (sRes.rows.length === 0) {
      throw new Error('Portafoglio del mittente non trovato.');
    }
    const senderRow = sRes.rows[0];

    // 2. PIN obbligatorio su ogni trasferimento / acquisto
    if (!senderRow.pin_hash) {
      throw new Error('Devi prima impostare il PIN dispositivo (4–6 cifre) prima di autorizzare pagamenti.');
    }
    assertNotPinLocked(senderRow);

    if (!pin || !String(pin).trim()) {
      throw new Error('PIN di sicurezza obbligatorio per autorizzare l\'operazione.');
    }

    const { valid: pinOk, needsUpgrade } = verifyPinAgainstRow(String(pin), senderRow);
    if (!pinOk) {
      // Registra il fallimento su dbPool (non sulla transazione che verrà annullata)
      const nextCount = await recordFailedPinAttempt(dbPool, senderRow.id, senderRow.pin_failed_attempts || 0);
      const remaining = Math.max(0, MAX_PIN_ATTEMPTS - nextCount);
      throw new Error(
        remaining > 0
          ? `PIN di sicurezza non corretto (${remaining} ${remaining === 1 ? 'tentativo rimasto' : 'tentativi rimasti'}).`
          : `PIN temporaneamente bloccato per ${PIN_LOCK_MINUTES} minuti dopo ${MAX_PIN_ATTEMPTS} tentativi errati.`
      );
    }

    if (needsUpgrade) {
      const upgraded = createSaltedPinRecord(String(pin));
      await client.query(
        `UPDATE nws_mondial_wallets SET pin_hash = $1, pin_salt = $2 WHERE id = $3`,
        [upgraded.pinHash, upgraded.pinSalt, senderRow.id]
      );
    }

    const currentSenderBal = parseFloat(senderRow.balance);
    if (currentSenderBal < effectiveAmount) {
      throw new Error(
        `Saldo insufficiente: disponi di ${currentSenderBal.toFixed(2)} Ɱ ma l'importo richiesto è ${effectiveAmount.toFixed(2)} Ɱ.`
      );
    }

    // 3. Verifica che il destinatario esista e sia un cittadino APPROVATO nell'Anagrafe
    const citRes = await client.query(
      `SELECT id, "citizenCode", "firstName", surname, username, status
       FROM citizens
       WHERE UPPER("citizenCode") = $1 OR UPPER(username) = $1
       LIMIT 1`,
      [effectiveReceiverCode]
    );

    if (citRes.rows.length === 0 || citRes.rows[0].status !== 'approved') {
      throw new Error('Il destinatario indicato non risulta un cittadino censito e approvato nell\'Anagrafe Sovrana.');
    }

    const recCit = citRes.rows[0];
    const receiverCitizenId = Number(recCit.id);
    if (receiverCitizenId === Number(senderCitizenId)) {
      throw new Error('Non è possibile trasferire Mondial a se stessi.');
    }

    const canonicalReceiverCode = (recCit.citizenCode || recCit.username || effectiveReceiverCode).trim().toUpperCase();
    const fn = recCit.firstName || '';
    const sn = recCit.surname || '';
    const receiverName = `${fn} ${sn}`.trim() || recCit.username || 'Cittadino Sovrano';

    // 4. Blocca o inizializza il portafoglio del destinatario
    const rRes = await client.query(
      `SELECT id, balance FROM nws_mondial_wallets WHERE citizen_id = $1 OR UPPER(citizen_code) = $2 FOR UPDATE`,
      [receiverCitizenId, canonicalReceiverCode]
    );

    if (rRes.rows.length === 0) {
      await client.query(
        `INSERT INTO nws_mondial_wallets (citizen_id, citizen_code, balance, referral_count)
         VALUES ($1, $2, $3, 0)`,
        [receiverCitizenId, canonicalReceiverCode, 5000.00 + effectiveAmount]
      );
      const initHash = `TX-Ɱ-INIT-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
      await client.query(
        `INSERT INTO nws_mondial_transactions
         (tx_hash, sender_citizen_id, sender_code, sender_name, receiver_citizen_id, receiver_code, receiver_name, amount, category, description, status)
         VALUES ($1, NULL, 'NWS-SISTEMA', 'Anagrafe Centrale NWS', $2, $3, $4, 5000.00, 'Aiuto Reciproco', 'Accredito di benvenuto istituzionale per la partecipazione al baratto solidale', 'completed')`,
        [initHash, receiverCitizenId, canonicalReceiverCode, receiverName]
      );
    } else {
      await client.query(
        `UPDATE nws_mondial_wallets
         SET balance = balance + $1, citizen_id = COALESCE(citizen_id, $2), updated_at = NOW()
         WHERE id = $3`,
        [effectiveAmount, receiverCitizenId, rRes.rows[0].id]
      );
    }

    // 5. Scala saldo al mittente con controllo atomico balance >= amount
    const updatedSenderRes = await client.query(
      `UPDATE nws_mondial_wallets
       SET balance = balance - $1,
           pin_failed_attempts = 0,
           pin_locked_until = NULL,
           updated_at = NOW()
       WHERE id = $2 AND balance >= $1
       RETURNING balance`,
      [effectiveAmount, senderRow.id]
    );
    if (updatedSenderRes.rows.length === 0) {
      throw new Error('Saldo insufficiente per completare il trasferimento.');
    }
    const newSenderBalance = parseFloat(updatedSenderRes.rows[0].balance);

    // 6. Registra la transazione
    const txHash = `TX-Ɱ-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    const insTx = await client.query(
      `INSERT INTO nws_mondial_transactions 
       (tx_hash, sender_citizen_id, sender_code, sender_name, receiver_citizen_id, receiver_code, receiver_name, amount, category, description, idempotency_key, listing_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'completed')
       RETURNING *`,
      [
        txHash,
        senderCitizenId,
        (senderRow.citizen_code || normSenderCode).trim().toUpperCase(),
        senderName || 'Cittadino Mittente',
        receiverCitizenId,
        canonicalReceiverCode,
        receiverName,
        effectiveAmount,
        effectiveCategory,
        effectiveDescription,
        cleanIdemp,
        listingId || null
      ]
    );

    // 7. Aggiorna stato annuncio se non ricorrente
    if (lockedListing) {
      if (!lockedListing.is_recurring) {
        const upL = await client.query(
          `UPDATE nws_mondial_listings SET status = 'completed', updated_at = NOW() WHERE id = $1 RETURNING *`,
          [lockedListing.id]
        );
        updatedListing = mapListingRow(upL.rows[0]);
      } else {
        updatedListing = mapListingRow(lockedListing);
      }
    }

    await client.query('COMMIT');

    return {
      success: true,
      transaction: mapTransactionRow(insTx.rows[0]),
      newBalance: newSenderBalance,
      listing: updatedListing
    };
  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Esegue un trasferimento P2P di valore solidale in Mondial con verifica atomica, PIN obbligatorio e causale
 */
export async function executeMondialTransfer(
  dbPool: any,
  params: {
    senderCitizenId: number;
    senderCode: string;
    senderName: string;
    receiverCode: string;
    amount: number;
    category: BarterCategory;
    description: string;
    pin: string;
    idempotencyKey?: string;
  }
): Promise<{ success: boolean; transaction: MondialTransaction; newBalance: number; idempotentReplay?: boolean }> {
  return executeAtomicSettlement(dbPool, params);
}

/**
 * Acquista un annuncio attivo dalla Bacheca Baratto Solidale regolando il pagamento istantaneo in Ɱ
 */
export async function purchaseMondialListing(
  dbPool: any,
  listingId: number,
  buyer: { citizenId: number; citizenCode: string; citizenName: string },
  pin: string,
  idempotencyKey?: string
): Promise<{ success: boolean; transaction: MondialTransaction; newBalance: number; listing?: MondialListing; idempotentReplay?: boolean }> {
  return executeAtomicSettlement(dbPool, {
    senderCitizenId: buyer.citizenId,
    senderCode: buyer.citizenCode,
    senderName: buyer.citizenName,
    pin,
    idempotencyKey,
    listingId
  });
}

/**
 * Recupera gli annunci dalla Bacheca Baratto Solidale
 */
export async function getMondialListings(
  dbPool: any,
  filters: {
    status?: ListingStatus | 'all';
    category?: string;
    listingType?: ListingType | 'all';
    search?: string;
    sellerCitizenId?: number;
    limit?: number;
  } = {}
): Promise<MondialListing[]> {
  requireDb(dbPool);
  const conditions: string[] = [];
  const params: any[] = [];

  if (filters.sellerCitizenId) {
    params.push(filters.sellerCitizenId);
    conditions.push(`seller_citizen_id = $${params.length}`);
    if (filters.status && filters.status !== 'all') {
      params.push(filters.status);
      conditions.push(`status = $${params.length}`);
    } else {
      conditions.push(`status != 'removed'`);
    }
  } else {
    const targetStatus = filters.status && filters.status !== 'all' ? filters.status : 'active';
    params.push(targetStatus);
    conditions.push(`status = $${params.length}`);
  }

  if (filters.category && filters.category !== 'all') {
    params.push(filters.category);
    conditions.push(`category = $${params.length}`);
  }

  if (filters.listingType && filters.listingType !== 'all') {
    params.push(filters.listingType);
    conditions.push(`listing_type = $${params.length}`);
  }

  if (filters.search && filters.search.trim()) {
    params.push(`%${filters.search.trim()}%`);
    conditions.push(`(title ILIKE $${params.length} OR description ILIKE $${params.length} OR seller_name ILIKE $${params.length})`);
  }

  const limitVal = Math.min(Math.max(1, Number(filters.limit) || 60), 100);
  params.push(limitVal);

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sql = `
    SELECT * FROM nws_mondial_listings
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT $${params.length}
  `;

  const res = await dbPool.query(sql, params);
  return res.rows.map(mapListingRow);
}

/**
 * Crea un nuovo annuncio nella Bacheca Baratto Solidale
 */
export async function createMondialListing(
  dbPool: any,
  seller: { citizenId: number; citizenCode: string; citizenName: string },
  input: {
    title: string;
    description: string;
    category: BarterCategory;
    listing_type: ListingType;
    price_mondial: number;
    is_recurring?: boolean;
    location_hint?: string | null;
  }
): Promise<MondialListing> {
  requireDb(dbPool);

  const title = (input.title || '').trim();
  const description = (input.description || '').trim();
  const category = input.category;
  const listingType: ListingType = input.listing_type === 'richiesta' ? 'richiesta' : 'offerta';
  const price = Number(input.price_mondial);
  const isRecurring = Boolean(input.is_recurring);
  const locationHint = input.location_hint ? String(input.location_hint).trim().slice(0, 120) : null;

  if (title.length < 3 || title.length > 120) {
    throw new Error('Il titolo dell\'annuncio deve essere compreso tra 3 e 120 caratteri.');
  }
  if (description.length < 10 || description.length > 1500) {
    throw new Error('La descrizione deve contenere tra 10 e 1500 caratteri.');
  }
  if (!BARTER_CATEGORIES.includes(category)) {
    throw new Error('Categoria di baratto non valida.');
  }
  if (isNaN(price) || price <= 0 || price > 100000) {
    throw new Error('Il prezzo in Mondial deve essere compreso tra 0,01 e 100.000 Ɱ.');
  }

  const res = await dbPool.query(
    `INSERT INTO nws_mondial_listings
     (seller_citizen_id, seller_code, seller_name, title, description, category, listing_type, price_mondial, is_recurring, location_hint, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'active')
     RETURNING *`,
    [
      seller.citizenId,
      seller.citizenCode.trim().toUpperCase(),
      seller.citizenName.trim() || 'Cittadino Sovrano',
      title,
      description,
      category,
      listingType,
      price,
      isRecurring,
      locationHint
    ]
  );

  return mapListingRow(res.rows[0]);
}

/**
 * Aggiorna o rimuove un annuncio previa verifica di proprietà del cittadino autenticato
 */
export async function updateMondialListing(
  dbPool: any,
  listingId: number,
  sellerCitizenId: number,
  updates: {
    status?: ListingStatus;
    title?: string;
    description?: string;
    category?: BarterCategory;
    price_mondial?: number;
    is_recurring?: boolean;
    location_hint?: string | null;
  }
): Promise<MondialListing> {
  requireDb(dbPool);

  const existingRes = await dbPool.query(
    `SELECT * FROM nws_mondial_listings WHERE id = $1 LIMIT 1`,
    [listingId]
  );
  if (existingRes.rows.length === 0) {
    throw new Error('Annuncio non trovato.');
  }
  const existing = existingRes.rows[0];
  if (Number(existing.seller_citizen_id) !== Number(sellerCitizenId)) {
    throw new Error('Non hai i permessi per modificare questo annuncio.');
  }

  const nextStatus = updates.status || existing.status;
  if (!['active', 'paused', 'completed', 'removed'].includes(nextStatus)) {
    throw new Error('Stato annuncio non valido.');
  }

  const nextTitle = updates.title !== undefined ? updates.title.trim() : existing.title;
  if (nextTitle.length < 3 || nextTitle.length > 120) {
    throw new Error('Il titolo dell\'annuncio deve essere compreso tra 3 e 120 caratteri.');
  }

  const nextDesc = updates.description !== undefined ? updates.description.trim() : existing.description;
  if (nextDesc.length < 10 || nextDesc.length > 1500) {
    throw new Error('La descrizione deve contenere tra 10 e 1500 caratteri.');
  }

  const nextCat = updates.category || existing.category;
  if (!BARTER_CATEGORIES.includes(nextCat)) {
    throw new Error('Categoria di baratto non valida.');
  }

  const nextPrice = updates.price_mondial !== undefined ? Number(updates.price_mondial) : parseFloat(existing.price_mondial);
  if (isNaN(nextPrice) || nextPrice <= 0 || nextPrice > 100000) {
    throw new Error('Prezzo in Mondial non valido.');
  }

  const nextRecurring = updates.is_recurring !== undefined ? Boolean(updates.is_recurring) : Boolean(existing.is_recurring);
  const nextLocation = updates.location_hint !== undefined
    ? (updates.location_hint ? String(updates.location_hint).trim().slice(0, 120) : null)
    : existing.location_hint;

  const updRes = await dbPool.query(
    `UPDATE nws_mondial_listings
     SET title = $1,
         description = $2,
         category = $3,
         price_mondial = $4,
         is_recurring = $5,
         location_hint = $6,
         status = $7,
         updated_at = NOW()
     WHERE id = $8 AND seller_citizen_id = $9
     RETURNING *`,
    [nextTitle, nextDesc, nextCat, nextPrice, nextRecurring, nextLocation, nextStatus, listingId, sellerCitizenId]
  );

  return mapListingRow(updRes.rows[0]);
}

/**
 * Restituisce il registro pubblico trasparente dei baratti con codici anonimizzati
 */
export async function getPublicMondialLedger(
  dbPool: any,
  limit: number = 50
): Promise<PublicLedgerEntry[]> {
  requireDb(dbPool);
  const res = await dbPool.query(
    `SELECT tx_hash, sender_code, receiver_code, amount, category, description, created_at
     FROM nws_mondial_transactions
     WHERE status = 'completed'
     ORDER BY created_at DESC
     LIMIT $1`,
    [Math.min(Math.max(1, limit), 100)]
  );

  return res.rows.map((r: any) => ({
    tx_hash: r.tx_hash,
    masked_sender: maskCitizenCode(r.sender_code),
    masked_receiver: maskCitizenCode(r.receiver_code),
    amount: parseFloat(r.amount),
    category: r.category,
    description: r.description,
    created_at: r.created_at
  }));
}

/**
 * Ricerca rapida di un cittadino approvato per verifica destinatario prima del trasferimento
 */
export async function lookupCitizenByCode(
  dbPool: any,
  codeQuery: string
): Promise<{ found: boolean; citizenCode?: string; fullName?: string }> {
  requireDb(dbPool);
  if (!codeQuery || codeQuery.trim().length < 2) {
    return { found: false };
  }
  const clean = codeQuery.trim().toUpperCase();

  const res = await dbPool.query(
    `SELECT id, "citizenCode", "firstName", surname, username, status
     FROM citizens 
     WHERE (UPPER("citizenCode") = $1 OR UPPER(username) = $1)
       AND status = 'approved'
     LIMIT 1`,
    [clean]
  );

  if (res.rows.length > 0) {
    const c = res.rows[0];
    const fn = c.firstName || '';
    const sn = c.surname || '';
    return {
      found: true,
      citizenCode: (c.citizenCode || c.username || clean).trim().toUpperCase(),
      fullName: `${fn} ${sn}`.trim() || c.username || 'Cittadino Sovrano'
    };
  }

  return { found: false };
}

/**
 * Registra un referral (cittadino invitato) e aggiorna i progressi verso il bonus di 5.000 Ɱ
 */
export async function registerReferral(
  dbPool: any,
  referrerCitizenId: number,
  referredCitizenId: number
): Promise<{ success: boolean; referralCount: number; bonusEarned: boolean }> {
  requireDb(dbPool);
  if (!referrerCitizenId || !referredCitizenId || referrerCitizenId === referredCitizenId) {
    return { success: false, referralCount: 0, bonusEarned: false };
  }

  await dbPool.query(
    `INSERT INTO nws_citizen_referrals (referrer_citizen_id, referred_citizen_id)
     VALUES ($1, $2)
     ON CONFLICT (referred_citizen_id) DO NOTHING`,
    [referrerCitizenId, referredCitizenId]
  );

  const cntRes = await dbPool.query(
    `SELECT COUNT(*) as count FROM nws_citizen_referrals WHERE referrer_citizen_id = $1`,
    [referrerCitizenId]
  );
  const newCount = parseInt(cntRes.rows[0]?.count || '0', 10);

  let bonusEarned = false;
  if (newCount >= 50) {
    const wRes = await dbPool.query(
      `SELECT id, citizen_code, referral_bonus_awarded FROM nws_mondial_wallets WHERE citizen_id = $1`,
      [referrerCitizenId]
    );
    if (wRes.rows.length > 0 && !wRes.rows[0].referral_bonus_awarded) {
      const upd = await dbPool.query(
        `UPDATE nws_mondial_wallets 
         SET balance = balance + 5000.00, referral_count = $1, referral_bonus_awarded = TRUE, updated_at = NOW()
         WHERE citizen_id = $2 AND referral_bonus_awarded = FALSE
         RETURNING citizen_code`,
        [newCount, referrerCitizenId]
      );
      if (upd.rows.length > 0) {
        bonusEarned = true;
        const bonusTxHash = `TX-Ɱ-BONUS-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
        await dbPool.query(
          `INSERT INTO nws_mondial_transactions 
           (tx_hash, sender_citizen_id, sender_code, sender_name, receiver_citizen_id, receiver_code, receiver_name, amount, category, description, status)
           VALUES ($1, NULL, 'NWS-SISTEMA', 'Comunità Solidale NWS', $2, $3, 'Cittadino Segnalatore', 5000.00, 'Aiuto Reciproco', 'Premio Solidale per aver favorito l''adesione di oltre 50 cittadini sovrani', 'completed')`,
          [bonusTxHash, referrerCitizenId, upd.rows[0].citizen_code]
        );
      }
    } else {
      await dbPool.query(
        `UPDATE nws_mondial_wallets SET referral_count = $1, updated_at = NOW() WHERE citizen_id = $2`,
        [newCount, referrerCitizenId]
      );
    }
  } else {
    await dbPool.query(
      `UPDATE nws_mondial_wallets SET referral_count = $1, updated_at = NOW() WHERE citizen_id = $2`,
      [newCount, referrerCitizenId]
    );
  }

  return { success: true, referralCount: newCount, bonusEarned };
}

/**
 * Recupera l'elenco e lo stato dettagliato dei cittadini iscritti grazie al contributo del segnalatore
 */
export async function getReferralDetails(
  dbPool: any,
  referrerCitizenId: number
): Promise<{
  totalCount: number;
  target: number;
  bonusAwarded: boolean;
  referredCitizens: ReferredCitizenDetail[];
}> {
  requireDb(dbPool);
  const target = 50;

  const wRes = await dbPool.query(
    `SELECT referral_count, referral_bonus_awarded FROM nws_mondial_wallets WHERE citizen_id = $1`,
    [referrerCitizenId]
  );
  const bonusAwarded = Boolean(wRes.rows[0]?.referral_bonus_awarded);

  const refRes = await dbPool.query(
    `SELECT 
       c.id, 
       COALESCE(c."citizenCode", c.username, CONCAT('NWS-CIT-', c.id)) as citizen_code,
       CONCAT(COALESCE(c."firstName", ''), ' ', COALESCE(c.surname, '')) as full_name,
       c.status,
       COALESCE(r.created_at, NOW()) as registered_at
     FROM nws_citizen_referrals r
     JOIN citizens c ON c.id = r.referred_citizen_id
     WHERE r.referrer_citizen_id = $1
     ORDER BY r.created_at DESC`,
    [referrerCitizenId]
  );

  const list: ReferredCitizenDetail[] = refRes.rows.map((row: any) => ({
    id: row.id,
    citizenCode: row.citizen_code,
    fullName: row.full_name?.trim() || 'Cittadino Sovrano',
    status: row.status || 'pending',
    registeredAt: row.registered_at
  }));

  return {
    totalCount: list.length,
    target,
    bonusAwarded,
    referredCitizens: list
  };
}
