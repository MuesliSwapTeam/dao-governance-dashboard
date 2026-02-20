import {
  Button,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  FormControl,
  FormLabel,
  NumberInput,
  NumberInputField,
  Input,
  Box,
  useColorModeValue,
  Text,
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Icon,
  FormErrorMessage,
  Flex,
  Select,
} from "@chakra-ui/react"
import { useState, useEffect, FC } from "react"
import { CheckCircleIcon } from "@chakra-ui/icons"
import { toNativeAmount, fromNativeAmount } from "../../utils/numericHelpers"
import { GOV_TOKEN_DECIMALS, GOV_TOKEN_SYMBOL } from "../../cardano/config"
import {
  updateDelegation,
  getDelegatorAddressBech32,
} from "../../cardano/delegation/base"
import { DelegationPosition } from "../../api/model/delegation"
import { validateRepresentativeAddress } from "../../utils/addressValidation"
import {
  type DurationUnit,
  DURATION_UNIT_CONFIG,
  getDelegateUntil,
  msToDurationValueAndUnit,
} from "../../utils/delegationDuration"

interface UpdateDelegationModalProps {
  isOpen: boolean
  onClose: () => void
  position: DelegationPosition
  balance: number
}

const UpdateDelegationModal: FC<UpdateDelegationModalProps> = ({
  isOpen,
  onClose,
  position,
  balance,
}) => {
  const currentAmount = fromNativeAmount(
    position.stake_amount.toString(),
    GOV_TOKEN_DECIMALS,
  ).toNumber()

  const remainingMs = position.delegate_until - Date.now()
  const { value: initialDurationValue, unit: initialDurationUnit } =
    msToDurationValueAndUnit(remainingMs)

  const [representativeAddress, setRepresentativeAddress] = useState(
    position.representative_address,
  )
  const [amount, setAmount] = useState(currentAmount)
  const [durationValue, setDurationValue] = useState(initialDurationValue)
  const [durationUnit, setDurationUnit] = useState<DurationUnit>(
    initialDurationUnit,
  )
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (isOpen && position) {
      const { value, unit } = msToDurationValueAndUnit(
        position.delegate_until - Date.now(),
      )
      setDurationValue(value)
      setDurationUnit(unit)
    }
  }, [isOpen, position])
  const [error, setError] = useState<string | null>(null)
  const [txHash, setTxHash] = useState<string | null>(null)

  const handleUpdate = async () => {
    setIsLoading(true)
    setError(null)
    setTxHash(null)
    try {
      const addressValidation = validateRepresentativeAddress(
        representativeAddress,
      )
      if (!addressValidation.valid) {
        setError(addressValidation.error)
        setIsLoading(false)
        return
      }
      const delegatorAddress = await getDelegatorAddressBech32()
      const repAddress = representativeAddress.trim().toLowerCase()
      if (delegatorAddress.toLowerCase() === repAddress) {
        setError("You cannot delegate to your own address.")
        setIsLoading(false)
        return
      }
      const stakeAmount = Number(toNativeAmount(amount, GOV_TOKEN_DECIMALS))
      const delegateUntil = getDelegateUntil(durationValue, durationUnit)
      const hash = await updateDelegation(
        position,
        representativeAddress,
        stakeAmount,
        delegateUntil,
      )
      setTxHash(hash)
    } catch (error) {
      console.error("Update delegation failed", error)
      setError("Update delegation failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const totalAvailable = balance + currentAmount
  const isAmountError = amount > totalAvailable
  const addressValidation =
    representativeAddress.trim().length > 0
      ? validateRepresentativeAddress(representativeAddress)
      : null
  const isAddressError =
    addressValidation !== null && !addressValidation.valid
  const isFormError = isAmountError || isAddressError
  const isButtonDisabled =
    amount <= 0 || representativeAddress.length === 0 || isFormError

  const bgColor = useColorModeValue("background.light", "background.dark")
  const bgSecColor = useColorModeValue(
    "backgroundSecondary.light",
    "backgroundSecondary.dark",
  )
  const textSubtleColor = useColorModeValue(
    "textSubtle.light",
    "textSubtle.dark",
  )
  const disabledColor = useColorModeValue("grays.200.light", "grays.800.dark")
  const successColor = useColorModeValue("greens.500.light", "greens.500.dark")

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setIsLoading(false)
        setError(null)
        setTxHash(null)
        onClose()
      }}
      size="lg"
    >
      <ModalOverlay />
      <ModalContent bg={bgColor}>
        <ModalHeader textAlign="center" fontSize="xl" fontWeight="bold" p={4}>
          {isLoading
            ? "Creating Transaction"
            : txHash
              ? "Success"
              : "Update Delegation"}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody p={6}>
          {isLoading ? (
            <Box textAlign="center">
              <Spinner size="xl" />
              <Text mt={4}>Creating transaction, please wait...</Text>
            </Box>
          ) : error ? (
            <Alert
              status="error"
              justifyItems="center"
              alignContent="center"
              gap="1em"
              borderRadius="8px"
            >
              <AlertIcon w={10} h={10} />
              <Box>
                <AlertTitle>Error!</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Box>
            </Alert>
          ) : txHash ? (
            <Box textAlign="center" color={successColor}>
              <Flex justify="center" align="center" gap="1em" mb="1em">
                <Icon as={CheckCircleIcon} w={10} h={10} />
                <Text fontSize="lg">Delegation Updated!</Text>
              </Flex>
              <Button
                as="a"
                href={`https://preprod.cardanoscan.io/transaction/${txHash}`}
                target="_blank"
                variant="link"
                m="1em"
                size="lg"
              >
                View on Cardanoscan
              </Button>
            </Box>
          ) : (
            <>
              <Box mb={4}>
                <Text fontSize="md" mb={4}>
                  Update your delegation parameters.
                </Text>

                {/* Representative Address */}
                <FormControl isInvalid={isAddressError} isRequired mb={4}>
                  <FormLabel fontSize="sm">Representative Address</FormLabel>
                  <Input
                    bg={bgSecColor}
                    placeholder="addr_test1..."
                    value={representativeAddress}
                    onChange={(e) => setRepresentativeAddress(e.target.value)}
                    size="lg"
                  />
                  <FormErrorMessage>
                    {isAddressError && addressValidation
                      ? addressValidation.error
                      : "Please enter a valid Cardano address"}
                  </FormErrorMessage>
                </FormControl>

                {/* Amount */}
                <FormControl isInvalid={isAmountError} isRequired mb={4}>
                  <Box
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                  >
                    <FormLabel fontSize="sm" mb={0}>
                      New {GOV_TOKEN_SYMBOL} Amount
                    </FormLabel>
                    <Text fontSize="sm" color={textSubtleColor}>
                      Available: {totalAvailable}
                    </Text>
                  </Box>
                  <NumberInput
                    bg={bgSecColor}
                    min={0}
                    value={amount}
                    onChange={(valueString) =>
                      setAmount(parseInt(valueString) || 0)
                    }
                    size="lg"
                  >
                    <NumberInputField />
                  </NumberInput>
                  <FormErrorMessage>
                    Amount exceeds available balance
                  </FormErrorMessage>
                </FormControl>

                {/* Delegation Period */}
                <FormControl>
                  <FormLabel fontSize="sm" mb={2}>
                    New Delegation Period
                  </FormLabel>
                  <Flex gap={2} align="center">
                    <NumberInput
                      bg={bgSecColor}
                      flex={1}
                      min={DURATION_UNIT_CONFIG[durationUnit].min}
                      max={DURATION_UNIT_CONFIG[durationUnit].max}
                      value={durationValue}
                      onChange={(_, value) =>
                        setDurationValue(isNaN(value) ? 0 : value)
                      }
                      size="lg"
                    >
                      <NumberInputField />
                    </NumberInput>
                    <Select
                      bg={bgSecColor}
                      flexShrink={0}
                      width="120px"
                      value={durationUnit}
                      onChange={(e) => {
                        const unit = e.target.value as DurationUnit
                        setDurationUnit(unit)
                        const config = DURATION_UNIT_CONFIG[unit]
                        setDurationValue((v) =>
                          Math.max(config.min, Math.min(config.max, v)),
                        )
                      }}
                      size="lg"
                    >
                      <option value="minutes">Minutes</option>
                      <option value="hours">Hours</option>
                      <option value="days">Days</option>
                      <option value="weeks">Weeks</option>
                    </Select>
                  </Flex>
                </FormControl>
              </Box>
              <Flex justify="space-evenly" mt={6} gap={2}>
                <Button
                  onClick={handleUpdate}
                  size="lg"
                  flex="2"
                  isDisabled={isButtonDisabled}
                  bg={isButtonDisabled ? disabledColor : undefined}
                  _disabled={{ cursor: "not-allowed" }}
                >
                  Update
                </Button>
                <Button variant="outline" onClick={onClose} size="lg" flex="1">
                  Close
                </Button>
              </Flex>
            </>
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  )
}

export default UpdateDelegationModal
