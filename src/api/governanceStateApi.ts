import {
  BaseQueryFn,
  createApi,
  EndpointBuilder,
  fetchBaseQuery,
} from "@reduxjs/toolkit/query/react"
import { API_URL } from "../constants"
import { GovernanceState } from "./model/governanceState"

export interface CreateSubDaoTallyRequest {
  proposer_address: string
  parent_gov_nft_name: string
  nft_utxo_tx_hash: string
  nft_utxo_index: number
  sub_dao_address: string
  duration_minutes?: number
  sub_dao_min_quorum?: number | null
  sub_dao_min_winning_threshold_num?: number
  sub_dao_min_winning_threshold_den?: number
  sub_dao_min_proposal_duration?: number | null
  title: string
  description: string
}

export interface CreateSubDaoTallyResponse {
  signed_tx: string
  tx_body: string
  sub_dao_nft_name: string
}

export interface CreateDaoTallyRequest {
  proposer_address: string
  gov_nft_asset_name: string
  title: string
  summary: string
  description: string
  creator_name: string
  votes: {
    type: string
    title: string
    description: string
    args?: any
  }[]
}

export interface CreateDaoTallyResponse {
  signed_tx: string
  tx_body: string
}

const buildEndpoints = (
  builder: EndpointBuilder<BaseQueryFn, any, "governanceApi">,
) => ({
  getGovernanceState: builder.query<GovernanceState[], void>({
    query: () => `/api/v1/gov/state`,
  }),
  getSubDaos: builder.query<GovernanceState[], void>({
    query: () => `/api/v1/gov/sub-daos`,
  }),
  createSubDaoTally: builder.mutation<
    CreateSubDaoTallyResponse,
    CreateSubDaoTallyRequest
  >({
    query: (body) => ({
      url: `/api/v1/gov/create-sub-dao-tally`,
      method: "POST",
      body,
    }),
  }),
  createDaoTally: builder.mutation<
    CreateDaoTallyResponse,
    CreateDaoTallyRequest
  >({
    query: (body) => ({
      url: `/api/v1/gov/create-tally`,
      method: "POST",
      body,
    }),
  }),
})

export const governanceApi = createApi({
  reducerPath: "governanceApi",
  baseQuery: fetchBaseQuery({ baseUrl: API_URL }),
  endpoints: (builder) => buildEndpoints(builder),
})

export const {
  useGetGovernanceStateQuery,
  useLazyGetGovernanceStateQuery,
  useGetSubDaosQuery,
  useCreateSubDaoTallyMutation,
  useCreateDaoTallyMutation,
} = governanceApi
