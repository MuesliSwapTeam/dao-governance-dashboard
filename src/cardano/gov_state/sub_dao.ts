import { getWallet, getWalletAddress } from "../wallet"
import { toast } from "../../components/ToastContainer"
import { store } from "../../store"
import { governanceApi } from "../../api/governanceStateApi"
import { vaultApi } from "../../api/vaultApi"
import { Vote } from "../../api/model/tally"

/**
 * Returns the stake key hash (hex, 28 bytes / 56 chars) from the currently
 * connected wallet's first used address, or null if the address has no
 * staking credential (e.g. enterprise address).
 */
export async function getWalletStakeKeyHash(): Promise<string | null> {
  const rawAddr = await getWalletAddress()
  if (!rawAddr) return null
  const CSL = await import("@emurgo/cardano-serialization-lib-browser")
  const addr = CSL.Address.from_hex(rawAddr as string)
  const base = CSL.BaseAddress.from_address(addr)
  if (!base) return null
  const hash = base.stake_cred().to_keyhash()
  return hash ? hash.to_hex() : null
}

/**
 * Accepts either a bech32 stake address (`stake1…` / `stake_test1…`) or a
 * raw 56-char hex stake key hash and returns the hex key hash.
 */
export async function stakeInputToKeyHash(input: string): Promise<string> {
  const trimmed = input.trim()
  if (trimmed.startsWith("stake")) {
    const CSL = await import("@emurgo/cardano-serialization-lib-browser")
    const addr = CSL.Address.from_bech32(trimmed)
    const reward = CSL.RewardAddress.from_address(addr)
    if (!reward) throw new Error("Not a valid stake address")
    const hash = reward.payment_cred().to_keyhash()
    if (!hash) throw new Error("Stake address uses a script credential — only key credentials are supported")
    return hash.to_hex()
  }
  if (!/^[0-9a-fA-F]{56}$/.test(trimmed)) {
    throw new Error("Must be a 56-char hex stake key hash or a bech32 stake address")
  }
  return trimmed.toLowerCase()
}

/**
 * Derives a sub-DAO governance state address by keeping the same payment
 * credential (script hash) as `parentGovStateAddrBech32` but replacing the
 * staking credential with the supplied stake key hash.
 *
 * Both addresses will therefore use the same on-chain validator, satisfying
 * the constraint that the script credential is identical while the full
 * address is distinct.
 */
export async function deriveSubDaoAddress(
  parentGovStateAddrBech32: string,
  stakeKeyHashHex: string,
): Promise<string> {
  const CSL = await import("@emurgo/cardano-serialization-lib-browser")
  const parentAddr = CSL.Address.from_bech32(parentGovStateAddrBech32)
  const networkId = parentAddr.network_id()

  // Extract the payment credential from the parent (works for both Base and Enterprise)
  let paymentCred: ReturnType<typeof CSL.BaseAddress.prototype.payment_cred>
  const asBase = CSL.BaseAddress.from_address(parentAddr)
  if (asBase) {
    paymentCred = asBase.payment_cred()
  } else {
    const asEnterprise = CSL.EnterpriseAddress.from_address(parentAddr)
    if (!asEnterprise) throw new Error("Unsupported parent address type")
    paymentCred = asEnterprise.payment_cred()
  }

  const stakeKeyHash = CSL.Ed25519KeyHash.from_hex(stakeKeyHashHex)
  const stakeCred = CSL.Credential.from_keyhash(stakeKeyHash)

  return CSL.BaseAddress.new(networkId, paymentCred, stakeCred)
    .to_address()
    .to_bech32()
}

export interface WalletUtxo {
  txHash: string
  outputIndex: number
  /** Lovelace only, for display */
  lovelace: number
}

/** Fetch UTxOs from the connected wallet via CIP-30 */
export async function getWalletUtxos(): Promise<WalletUtxo[]> {
  const wallet = await getWallet()
  if (!wallet) return []

  const rawUtxos: string[] = (await wallet.getUtxos()) ?? []

  const { TransactionUnspentOutput } = await import(
    "@emurgo/cardano-serialization-lib-browser"
  )

  return rawUtxos.map((hex) => {
    const utxo = TransactionUnspentOutput.from_hex(hex)
    const lovelace = Number(
      utxo.output().amount().coin().to_str(),
    )
    return {
      txHash: utxo.input().transaction_id().to_hex(),
      outputIndex: utxo.input().index(),
      lovelace,
    }
  })
}

/**
 * Build, sign and submit a create-sub-dao-tally transaction.
 *
 * The `nft_utxo` provided here is NOT spent in this transaction – it is
 * pre-committed so the backend can derive the sub-DAO NFT name
 * deterministically.  The proposer must keep it unspent until
 * execute-sub-dao is called later.
 */
export async function createSubDaoTally(params: {
  parentGovNftName: string
  nftUtxoTxHash: string
  nftUtxoIndex: number
  subDaoAddress: string
  durationMinutes: number
  minQuorum: number | null
  minWinningThresholdNum: number
  minWinningThresholdDen: number
  minProposalDuration: number | null
  title: string
  description: string
}): Promise<{ txHash: string; subDaoNftName: string }> {
  const rawAddress = await getWalletAddress()
  if (!rawAddress) {
    throw new Error("No wallet address available")
  }

  // The API expects a hex-encoded address (pycardano Address.to_primitive().hex())
  // CIP-30 getUsedAddresses() already returns hex-encoded addresses.
  const proposerAddress = rawAddress as string

  const action = governanceApi.endpoints.createSubDaoTally.initiate
  let signed_tx: string
  let tx_body: string
  let sub_dao_nft_name: string

  try {
    ;({ signed_tx, tx_body, sub_dao_nft_name } = await store
      .dispatch(
        action({
          proposer_address: proposerAddress,
          parent_gov_nft_name: params.parentGovNftName,
          nft_utxo_tx_hash: params.nftUtxoTxHash,
          nft_utxo_index: params.nftUtxoIndex,
          sub_dao_address: params.subDaoAddress,
          duration_minutes: params.durationMinutes,
          sub_dao_min_quorum: params.minQuorum,
          sub_dao_min_winning_threshold_num: params.minWinningThresholdNum,
          sub_dao_min_winning_threshold_den: params.minWinningThresholdDen,
          sub_dao_min_proposal_duration: params.minProposalDuration,
          title: params.title,
          description: params.description,
        }),
      )
      .unwrap())
  } catch (error) {
    console.error("create-sub-dao-tally API error:", error)
    toast({
      title: "Sub-DAO Proposal Error",
      description: `Failed to build the transaction: ${error}`,
      status: "error",
      duration: 9000,
      isClosable: true,
    })
    throw error
  }

  // Sign
  const wallet = await getWallet()
  let txVkeyWitnesses: string
  try {
    txVkeyWitnesses = await wallet.signTx(signed_tx, true)
  } catch (error) {
    toast({
      title: "Signing cancelled",
      description: "Did you cancel the signing request?",
      status: "error",
      duration: 5000,
      isClosable: true,
    })
    throw error
  }

  // Append signature
  try {
    const appendAction = vaultApi.endpoints.appendSignature.initiate
    signed_tx = await store
      .dispatch(
        appendAction({ tx: signed_tx, tx_body, witness_set: txVkeyWitnesses }),
      )
      .unwrap()
  } catch (error) {
    console.error("Failed to append signature:", error)
    toast({
      title: "Signature Error",
      description: "Failed to append signature to transaction.",
      status: "error",
      duration: 9000,
      isClosable: true,
    })
    throw error
  }

  // Submit
  let txHash: string
  try {
    txHash = await wallet.submitTx(signed_tx)
  } catch (error) {
    console.error("Transaction submission failed:", error)
    toast({
      title: "Submission Failed",
      description: `${error}`,
      status: "error",
      duration: 9000,
      isClosable: true,
    })
    throw error
  }

  toast({
    title: "Sub-DAO Proposal Created",
    description: "Tally submitted successfully.",
    status: "success",
    duration: 5000,
    isClosable: true,
  })

  return { txHash, subDaoNftName: sub_dao_nft_name }
}

/**
 * Build, sign and submit a create-tally transaction for any DAO (root or sub).
 *
 * Uses the backend `/api/v1/gov/create-tally` endpoint so that the server can
 * resolve the correct script references for the target DAO.
 */
export async function createDaoTally(params: {
  govNftAssetName: string
  title: string
  summary: string
  description: string
  creatorName: string
  votes: Vote[]
}): Promise<string> {
  const rawAddress = await getWalletAddress()
  if (!rawAddress) {
    throw new Error("No wallet address available")
  }

  const proposerAddress = rawAddress as string

  const action = governanceApi.endpoints.createDaoTally.initiate
  let signed_tx: string
  let tx_body: string

  try {
    ;({ signed_tx, tx_body } = await store
      .dispatch(
        action({
          proposer_address: proposerAddress,
          gov_nft_asset_name: params.govNftAssetName,
          title: params.title,
          summary: params.summary,
          description: params.description,
          creator_name: params.creatorName,
          votes: params.votes.map((v) => ({
            type: v.type,
            title: v.title,
            description: v.description,
            args: v.args,
          })),
        }),
      )
      .unwrap())
  } catch (error) {
    console.error("create-tally API error:", error)
    toast({
      title: "Proposal Error",
      description: `Failed to build the transaction: ${error}`,
      status: "error",
      duration: 9000,
      isClosable: true,
    })
    throw error
  }

  const wallet = await getWallet()
  let txVkeyWitnesses: string
  try {
    txVkeyWitnesses = await wallet.signTx(signed_tx, true)
  } catch (error) {
    toast({
      title: "Signing cancelled",
      description: "Did you cancel the signing request?",
      status: "error",
      duration: 5000,
      isClosable: true,
    })
    throw error
  }

  try {
    const appendAction = vaultApi.endpoints.appendSignature.initiate
    signed_tx = await store
      .dispatch(
        appendAction({ tx: signed_tx, tx_body, witness_set: txVkeyWitnesses }),
      )
      .unwrap()
  } catch (error) {
    console.error("Failed to append signature:", error)
    toast({
      title: "Signature Error",
      description: "Failed to append signature to transaction.",
      status: "error",
      duration: 9000,
      isClosable: true,
    })
    throw error
  }

  let txHash: string
  try {
    txHash = await wallet.submitTx(signed_tx)
  } catch (error) {
    console.error("Transaction submission failed:", error)
    toast({
      title: "Submission Failed",
      description: `${error}`,
      status: "error",
      duration: 9000,
      isClosable: true,
    })
    throw error
  }

  toast({
    title: "Proposal Created",
    description: "Tally submitted successfully.",
    status: "success",
    duration: 5000,
    isClosable: true,
  })

  return txHash
}
