import { Address } from "@emurgo/cardano-serialization-lib-browser"
import { getWallet, getWalletAddress } from "../wallet"
import { toast } from "../../components/ToastContainer"
import { DelegationPosition } from "../../api/model/delegation"
import { delegationApi } from "../../api/delegationApi"
import { vaultApi } from "../../api/vaultApi"
import { store } from "../../store"

/** Convert wallet address (hex or Bech32) to Bech32. The delegation API expects Bech32. */
function toBech32Address(address: string): string {
  if (address.startsWith("addr1") || address.startsWith("addr_test1")) {
    return address
  }
  return Address.from_hex(address).to_bech32()
}

/** Get the current wallet address in Bech32 format (for validation). */
export async function getDelegatorAddressBech32(): Promise<string> {
  const address = await getWalletAddress()
  return toBech32Address(address as string)
}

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
      title: "Cancel Request Error",
      description: `Signing failed. Did you cancel the sign request?`,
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
    console.log("Signed Transaction:", signed_tx)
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

export async function createDelegation(
  representative_address: string,
  stake_amount: number,
  delegate_until: number,
) {
  const address = await getWalletAddress()
  const delegatorAddress = toBech32Address(address as string)

  let signed_tx: string
  let tx_body: string

  try {
    const action = delegationApi.endpoints.delegate.initiate
    const delegateAction = action({
      delegator_address: delegatorAddress,
      representative_address,
      stake_amount,
      delegate_until,
    })
    ;({ signed_tx, tx_body } = await store
      .dispatch(delegateAction)
      .unwrap())
    console.log("Delegation transaction:", tx_body)
  } catch (error) {
    console.error("Failed to create delegation transaction:", error)
    throw error
  }

  const txHash = await signAndSubmit(signed_tx, tx_body)
  toast({
    title: "Delegation created.",
    description: "Delegation created successfully.",
    status: "success",
    duration: 5000,
    isClosable: true,
  })
  return txHash
}

export async function updateDelegation(
  position: DelegationPosition,
  representative_address: string,
  new_stake_amount: number,
  new_delegate_until: number,
) {
  const address = await getWalletAddress()
  const delegatorAddress = toBech32Address(address as string)

  let signed_tx: string
  let tx_body: string

  try {
    const action = delegationApi.endpoints.updateDelegation.initiate
    const updateAction = action({
      open_position_tx_hash: position.transaction_hash,
      delegator_address: delegatorAddress,
      representative_address,
      new_stake_amount,
      new_delegate_until,
    })
    ;({ signed_tx, tx_body } = await store
      .dispatch(updateAction)
      .unwrap())
    console.log("Update delegation transaction:", tx_body)
  } catch (error) {
    console.error("Failed to update delegation transaction:", error)
    throw error
  }

  const txHash = await signAndSubmit(signed_tx, tx_body)
  toast({
    title: "Delegation updated.",
    description: "Delegation updated successfully.",
    status: "success",
    duration: 5000,
    isClosable: true,
  })
  return txHash
}

export async function revokeDelegation(position: DelegationPosition) {
  const address = await getWalletAddress()
  const delegatorAddress = toBech32Address(address as string)

  let signed_tx: string
  let tx_body: string

  try {
    const action = delegationApi.endpoints.revokeDelegation.initiate
    const revokeAction = action({
      open_position_tx_hash: position.transaction_hash,
      delegator_address: delegatorAddress,
    })
    ;({ signed_tx, tx_body } = await store
      .dispatch(revokeAction)
      .unwrap())
    console.log("Revoke delegation transaction:", tx_body)
  } catch (error) {
    console.error("Failed to revoke delegation transaction:", error)
    throw error
  }

  const txHash = await signAndSubmit(signed_tx, tx_body)
  toast({
    title: "Delegation revoked.",
    description: "Delegation revoked successfully.",
    status: "success",
    duration: 5000,
    isClosable: true,
  })
  return txHash
}
