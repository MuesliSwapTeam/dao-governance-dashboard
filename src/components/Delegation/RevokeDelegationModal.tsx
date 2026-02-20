import {
  Button,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  Box,
  useColorModeValue,
  Text,
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Icon,
  Flex,
  Tooltip,
} from "@chakra-ui/react"
import { useState, FC } from "react"
import { CheckCircleIcon } from "@chakra-ui/icons"
import { formatNumber, fromNativeAmount } from "../../utils/numericHelpers"
import { GOV_TOKEN_DECIMALS, GOV_TOKEN_SYMBOL } from "../../cardano/config"
import { revokeDelegation } from "../../cardano/delegation/base"
import { DelegationPosition } from "../../api/model/delegation"

interface RevokeDelegationModalProps {
  isOpen: boolean
  onClose: () => void
  position: DelegationPosition
}

const RevokeDelegationModal: FC<RevokeDelegationModalProps> = ({
  isOpen,
  onClose,
  position,
}) => {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [txHash, setTxHash] = useState<string | null>(null)

  const handleRevoke = async () => {
    setIsLoading(true)
    setError(null)
    setTxHash(null)
    try {
      const hash = await revokeDelegation(position)
      setTxHash(hash)
    } catch (error) {
      console.error("Revoke delegation failed", error)
      setError("Revoke delegation failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const amount = formatNumber(
    fromNativeAmount(position.stake_amount.toString(), GOV_TOKEN_DECIMALS),
    GOV_TOKEN_DECIMALS,
  )
  const expiryDate = new Date(position.delegate_until)

  const bgColor = useColorModeValue("background.light", "background.dark")
  const bgSecColor = useColorModeValue(
    "backgroundSecondary.light",
    "backgroundSecondary.dark",
  )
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
    >
      <ModalOverlay />
      <ModalContent bg={bgColor}>
        <ModalHeader textAlign="center" fontSize="xl" fontWeight="bold" p={4}>
          {isLoading
            ? "Creating Transaction"
            : txHash
              ? "Success"
              : "Revoke Delegation"}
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
                <Text fontSize="lg">Delegation Revoked!</Text>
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
              <Text fontSize="md" mb={4}>
                Are you sure you want to revoke this delegation? Your{" "}
                {GOV_TOKEN_SYMBOL} tokens will be returned to your wallet.
              </Text>
              <Box bg={bgSecColor} p={4} borderRadius="md" mb={4}>
                <Text fontSize="sm" mb={1}>
                  <b>Representative:</b>{" "}
                  <Tooltip label={position.representative_address} hasArrow placement="top">
                    <Text as="span" cursor="help">
                      {position.representative_address.slice(0, 20)}...
                      {position.representative_address.slice(-8)}
                    </Text>
                  </Tooltip>
                </Text>
                <Text fontSize="sm" mb={1}>
                  <b>Amount:</b> {amount} {GOV_TOKEN_SYMBOL}
                </Text>
                <Text fontSize="sm">
                  <b>Expires:</b> {expiryDate.toLocaleDateString()}{" "}
                  {expiryDate.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </Box>
              <Flex justify="space-evenly" mt={6} gap={2}>
                <Button
                  onClick={handleRevoke}
                  size="lg"
                  flex="2"
                  colorScheme="red"
                >
                  Revoke
                </Button>
                <Button variant="outline" onClick={onClose} size="lg" flex="1">
                  Cancel
                </Button>
              </Flex>
            </>
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  )
}

export default RevokeDelegationModal
