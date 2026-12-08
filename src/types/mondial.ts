export type BarterCategory =
  | 'Cibo & Agricoltura'
  | 'Servizi & Consulenze'
  | 'Beni & Artigianato'
  | 'Cultura & Formazione'
  | 'Aiuto Reciproco'
  | 'Altro Baratto Solidale';

export const BARTER_CATEGORIES: BarterCategory[] = [
  'Cibo & Agricoltura',
  'Servizi & Consulenze',
  'Beni & Artigianato',
  'Cultura & Formazione',
  'Aiuto Reciproco',
  'Altro Baratto Solidale'
];

export type ListingType = 'offerta' | 'richiesta';
export type ListingStatus = 'active' | 'paused' | 'completed' | 'removed';

export interface MondialWallet {
  id?: number;
  citizen_id: number;
  citizen_code: string;
  citizen_name?: string;
  balance: number;
  has_pin: boolean;
  pin_locked_until?: string | null;
  referral_count: number;
  referral_bonus_awarded: boolean;
  created_at: string;
  updated_at: string;
}

export interface MondialTransaction {
  id?: number;
  tx_hash: string;
  sender_citizen_id: number | null;
  sender_code: string;
  sender_name: string;
  receiver_citizen_id: number;
  receiver_code: string;
  receiver_name: string;
  amount: number;
  category: BarterCategory;
  description: string;
  idempotency_key?: string | null;
  listing_id?: number | null;
  status: 'completed' | 'pending' | 'failed';
  created_at: string;
}

export interface PublicLedgerEntry {
  tx_hash: string;
  masked_sender: string;
  masked_receiver: string;
  amount: number;
  category: string;
  description: string;
  created_at: string;
}

export interface MondialListing {
  id: number;
  seller_citizen_id: number;
  seller_code: string;
  seller_name: string;
  title: string;
  description: string;
  category: BarterCategory;
  listing_type: ListingType;
  price_mondial: number;
  is_recurring: boolean;
  location_hint?: string | null;
  status: ListingStatus;
  created_at: string;
  updated_at: string;
}

export interface ReferredCitizenDetail {
  id: number;
  citizenCode: string;
  fullName: string;
  status: string;
  registeredAt: string;
}
