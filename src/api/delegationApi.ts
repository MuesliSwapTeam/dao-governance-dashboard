import {
  BaseQueryFn,
  createApi,
  EndpointBuilder,
  fetchBaseQuery,
} from "@reduxjs/toolkit/query/react"
import { API_URL } from "../constants"
import {
  DelegationPosition,
  DelegationHistoryEntry,
  DelegationPositionRaw,
  DelegationHistoryRaw,
  AttachedAsset,
} from "./model/delegation"
import { store } from "../store"

/** Extract stake amount from attached_assets: prefer gov token, else first token with policy_id */
function getStakeAmountFromAttachedAssets(
  attachedAssets: AttachedAsset[] | undefined,
): number {
  if (!attachedAssets?.length) return 0
  const state = store.getState()
  const govToken = state?.constants?.data?.governance_token
  const policyId = govToken?.policy_id ?? ""
  const tokenName = govToken?.token_name ?? ""

  const govAsset = attachedAssets.find(
    (a) =>
      a.policy_id === policyId &&
      (a.asset_name === tokenName ||
        a.asset_name?.toLowerCase() === tokenName?.toLowerCase()),
  )
  if (govAsset) return Number(govAsset.amount) || 0

  const firstToken = attachedAssets.find(
    (a) => a.policy_id && a.policy_id !== "",
  )
  return firstToken ? Number(firstToken.amount) || 0 : 0
}

interface DelegationPositionsParams {
  pkh: string
}

interface DelegateParams {
  delegator_address: string
  representative_address: string
  stake_amount: number
  delegate_until: number
}

interface UpdateDelegationParams {
  open_position_tx_hash: string
  delegator_address: string
  new_delegate_until: number
  representative_address: string
  new_stake_amount: number
}

interface RevokeDelegationParams {
  open_position_tx_hash: string
  delegator_address: string
}

interface TransactionResponse {
  signed_tx: string
  tx_body: string
}

function transformDelegationPosition(raw: DelegationPositionRaw): DelegationPosition {
  const stakeAmount = getStakeAmountFromAttachedAssets(raw.attached_assets)

  return {
    ...raw,
    representative_address: raw.delegated_to,
    delegate_until: raw.expiry,
    stake_amount: stakeAmount,
  }
}

const buildEndpoints = (
  builder: EndpointBuilder<BaseQueryFn, any, "delegationApi">,
) => ({
  getDelegationPositions: builder.query<
    DelegationPosition[],
    DelegationPositionsParams
  >({
    query: ({ pkh }) => `/api/v1/delegation/positions?pkh=${pkh}`,
    transformResponse: (response: DelegationPositionRaw[]) =>
      (response ?? []).map(transformDelegationPosition),
  }),
  getDelegationHistory: builder.query<
    DelegationHistoryEntry[],
    DelegationPositionsParams
  >({
    query: ({ pkh }) => `/api/v1/delegation/history?pkh=${pkh}`,
    transformResponse: (response: DelegationHistoryRaw[]) =>
      (response ?? []).map((raw) => ({
        ...raw,
        delegator_address: raw.owner,
        representative_address: raw.delegated_to,
        delegate_until: raw.expiry,
        stake_amount: getStakeAmountFromAttachedAssets(raw.attached_assets),
      })),
  }),
  delegate: builder.mutation<TransactionResponse, DelegateParams>({
    query: (body) => ({
      url: `/api/v1/delegation/delegate`,
      method: "POST",
      body,
    }),
  }),
  updateDelegation: builder.mutation<
    TransactionResponse,
    UpdateDelegationParams
  >({
    query: (body) => ({
      url: `/api/v1/delegation/update_delegation`,
      method: "POST",
      body,
    }),
  }),
  revokeDelegation: builder.mutation<
    TransactionResponse,
    RevokeDelegationParams
  >({
    query: (body) => ({
      url: `/api/v1/delegation/revoke_delegation`,
      method: "POST",
      body,
    }),
  }),
})

export const delegationApi = createApi({
  reducerPath: "delegationApi",
  baseQuery: fetchBaseQuery({ baseUrl: API_URL }),
  endpoints: (builder) => buildEndpoints(builder),
})

export const {
  useGetDelegationPositionsQuery,
  useGetDelegationHistoryQuery,
  useDelegateMutation,
  useUpdateDelegationMutation,
  useRevokeDelegationMutation,
} = delegationApi
