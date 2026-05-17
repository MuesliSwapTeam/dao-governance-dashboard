import { getWallet, getWalletAddress } from "../wallet"
import { toast } from "../../components/ToastContainer"
import { reputationApi } from "../../api/reputationApi"
import { vaultApi } from "../../api/vaultApi"
import { store } from "../../store"

async function signAndSubmit(signed_tx: string, tx_body: string) {
  const wallet = await getWallet()

  let txVkeyWitnesses, signError
  try {
    txVkeyWitnesses = await wallet.signTx(signed_tx, true)
  } catch (error) {
    console.error("Transaction signing failed", error)
    signError = error
  }

  if (!txVkeyWitnesses || signError) {
    toast({
      title: "Claim Reputation Error",
      description: "Signing failed. Did you cancel the sign request?",
      status: "error",
      duration: 5000,
      isClosable: true,
    })
    return Promise.reject(`An error occurred: \n${signError}`)
  }

  try {
    const action = vaultApi.endpoints.appendSignature.initiate
    const getAppendSignature = action({
      tx: signed_tx,
      tx_body: tx_body,
      witness_set: txVkeyWitnesses,
    })
    signed_tx = await store.dispatch(getAppendSignature).unwrap()
  } catch (error) {
    console.error("Failed to append signature:", error)
    throw error
  }

  try {
    const txHash = await wallet.submitTx(signed_tx)
    return txHash
  } catch (error) {
    console.error("Transaction submission failed", error)
    toast({
      title: "Transaction submission failed",
      description: "Please try again.",
      status: "error",
      duration: 5000,
      isClosable: true,
    })
    throw error
  }
}

export async function claimReputation(
  stakingTxHash: string,
  stakingOutputIndex: number,
  participationIndex: number,
) {
  const address = (await getWalletAddress()) as string

  let signed_tx: string
  let tx_body: string

  try {
    const action = reputationApi.endpoints.mintReputation.initiate
    const mintAction = action({
      address,
      staking_tx_hash: stakingTxHash,
      staking_output_index: stakingOutputIndex,
      participation_index: participationIndex,
    })
    ;({ signed_tx, tx_body } = await store.dispatch(mintAction).unwrap())
  } catch (error) {
    console.error("Failed to create reputation mint transaction:", error)
    throw error
  }

  const txHash = await signAndSubmit(signed_tx, tx_body)
  toast({
    title: "Reputation claimed",
    description: "Reputation token minted successfully.",
    status: "success",
    duration: 5000,
    isClosable: true,
  })
  return txHash
}
