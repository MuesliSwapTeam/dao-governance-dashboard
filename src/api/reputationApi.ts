import {
  BaseQueryFn,
  createApi,
  EndpointBuilder,
  fetchBaseQuery,
} from "@reduxjs/toolkit/query/react"
import { API_URL } from "../constants"
import { ReputationHolder, ReputationPosition } from "./model/reputation"

interface ReputationPositionsParams {
  wallet: string
}

interface MintReputationParams {
  address: string
  staking_tx_hash: string
  staking_output_index: number
  participation_index: number
}

interface TransactionResponse {
  signed_tx: string
  tx_body: string
}

const buildEndpoints = (
  builder: EndpointBuilder<BaseQueryFn, any, "reputationApi">,
) => ({
  getReputationHolders: builder.query<ReputationHolder[], void>({
    query: () => `/api/v1/reputation/holders`,
  }),
  getReputationPositions: builder.query<
    ReputationPosition[],
    ReputationPositionsParams
  >({
    query: ({ wallet }) => `/api/v1/reputation/positions?wallet=${wallet}`,
  }),
  mintReputation: builder.mutation<TransactionResponse, MintReputationParams>({
    query: (body) => ({
      url: `/api/v1/reputation/mint`,
      method: "POST",
      body,
    }),
  }),
})

export const reputationApi = createApi({
  reducerPath: "reputationApi",
  baseQuery: fetchBaseQuery({ baseUrl: API_URL }),
  endpoints: (builder) => buildEndpoints(builder),
})

export const {
  useGetReputationHoldersQuery,
  useGetReputationPositionsQuery,
  useMintReputationMutation,
} = reputationApi
