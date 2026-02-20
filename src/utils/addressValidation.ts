import {
  Address,
  BaseAddress,
  EnterpriseAddress,
  PointerAddress,
  RewardAddress,
} from "@emurgo/cardano-serialization-lib-browser"

export type AddressValidationResult =
  | { valid: true }
  | { valid: false; error: string }

/**
 * Validates a Cardano address for use as a delegation representative.
 * - Must be valid Bech32 format (addr1..., addr_test1..., stake1..., stake_test1...)
 * - Must have a stake credential (BaseAddress, PointerAddress, or RewardAddress)
 * - Enterprise addresses (payment-only, no stake key) are rejected
 */
export function validateRepresentativeAddress(
  address: string,
): AddressValidationResult {
  const trimmed = address.trim()
  if (!trimmed) {
    return { valid: false, error: "Address is required." }
  }

  let addr: Address
  try {
    addr = Address.from_bech32(trimmed)
  } catch {
    return {
      valid: false,
      error: "Invalid Cardano address format. Use Bech32 (e.g. addr_test1... or addr1...).",
    }
  }

  // BaseAddress and PointerAddress have stake credentials
  if (BaseAddress.from_address(addr) || PointerAddress.from_address(addr)) {
    return { valid: true }
  }

  // RewardAddress (stake1..., stake_test1...) has stake credential
  if (RewardAddress.from_address(addr)) {
    return { valid: true }
  }

  // EnterpriseAddress has no stake key - cannot receive delegation
  if (EnterpriseAddress.from_address(addr)) {
    return {
      valid: false,
      error: "This address has no stake key. The representative must use a base address (addr1... or addr_test1...) with a stake credential.",
    }
  }

  // Unknown address type
  return {
    valid: false,
    error: "This address type cannot receive delegation. Use a base address with a stake key.",
  }
}
