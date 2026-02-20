/** Raw asset from API attached_assets array */
export interface AttachedAsset {
  policy_id: string
  asset_name: string
  amount: string
  symbol: string
  decimalPlaces: number
  image: string
}

/** Raw API response item from /delegation/positions/ */
export interface DelegationPositionRaw {
  transaction_hash: string
  output_index: number
  attached_assets: AttachedAsset[]
  expiry: number
  owner: string
  delegated_to: string
}

/** Normalized view for components (derived from raw API response) */
export interface DelegationPosition {
  transaction_hash: string
  output_index: number
  attached_assets: AttachedAsset[]
  expiry: number
  owner: string
  delegated_to: string
  /** Mapped from delegated_to for component compatibility */
  representative_address: string
  /** Mapped from expiry for component compatibility */
  delegate_until: number
  /** Gov token amount from attached_assets (native units) */
  stake_amount: number
}

/** Raw API response item from /delegation/history/ */
export interface DelegationHistoryRaw {
  transaction_hash: string
  timestamp: string
  action: string
  expiry: number
  owner: string
  delegated_to: string
  utxo_spent_at: string | null
  attached_assets?: AttachedAsset[]
}

/** Normalized view for components (derived from raw API response) */
export interface DelegationHistoryEntry {
  transaction_hash: string
  timestamp: string
  action: string
  expiry: number
  owner: string
  delegated_to: string
  utxo_spent_at: string | null
  /** Mapped from owner for component compatibility */
  delegator_address: string
  /** Mapped from delegated_to for component compatibility */
  representative_address: string
  /** Mapped from expiry for component compatibility */
  delegate_until: number
  /** Not provided by history API; 0 when absent */
  stake_amount: number
}
