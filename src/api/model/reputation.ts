import { Asset } from "./common"

export interface ReputationHolder {
  owner: string
  reputation_policy: string
  reputation_count: number
}

export interface ClaimableParticipation {
  index: number
  proposal_id: number
  end_time: number
  weight: number
}

export interface ReputationPosition {
  owner: string
  transaction_hash: string
  output_index: number
  reputation_policy: string
  reputation_count: number
  funds: Asset[]
  claimable_participations: ClaimableParticipation[]
}
