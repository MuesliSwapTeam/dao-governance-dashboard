import { FC, useState } from "react"
import {
  Button,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  Box,
  Text,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Icon,
  useColorModeValue,
  Spinner,
  Flex,
} from "@chakra-ui/react"
import { CheckCircleIcon } from "@chakra-ui/icons"
import { claimReputation } from "../../cardano/reputation/claim"
import { formatNumber, fromNativeAmount } from "../../utils/numericHelpers"
import {
  ClaimableParticipation,
  ReputationPosition,
} from "../../api/model/reputation"
import { GOV_TOKEN_DECIMALS } from "../../cardano/config"

interface ClaimReputationModalProps {
  isOpen: boolean
  onClose: () => void
  position: ReputationPosition
  participation: ClaimableParticipation
}

const ClaimReputationModal: FC<ClaimReputationModalProps> = ({
  isOpen,
  onClose,
  position,
  participation,
}) => {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [txHash, setTxHash] = useState<string | null>(null)

  const handleClaim = async () => {
    setIsLoading(true)
    setError(null)
    setTxHash(null)
    try {
      const hash = await claimReputation(
        position.transaction_hash,
        position.output_index,
        participation.index,
      )
      setTxHash(hash)
    } catch (error) {
      console.error("Claim reputation failed", error)
      setError("Claim reputation failed. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setIsLoading(false)
    setError(null)
    setTxHash(null)
    onClose()
  }

  const bgColor = useColorModeValue("background.light", "background.dark")
  const successColor = useColorModeValue("greens.500.light", "greens.500.dark")

  return (
    <Modal isOpen={isOpen} onClose={handleClose}>
      <ModalOverlay />
      <ModalContent bg={bgColor}>
        <ModalHeader textAlign="center" fontSize="xl" fontWeight="bold" p={4}>
          {isLoading
            ? "Claiming Reputation"
            : txHash
              ? "Success"
              : "Claim Reputation"}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody p={6}>
          {isLoading ? (
            <Box textAlign="center">
              <Spinner size="xl" />
              <Text mt={4}>Claiming reputation token, please wait...</Text>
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
                <Text fontSize="lg">Reputation Claimed!</Text>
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
                <Text fontSize="md" mb={2}>
                  <b>Proposal ID: </b> #{participation.proposal_id}
                </Text>
                <Text fontSize="md" mb={2}>
                  <b>Vote Weight: </b>{" "}
                  {formatNumber(
                    fromNativeAmount(
                      participation.weight.toString(),
                      GOV_TOKEN_DECIMALS,
                    ),
                    GOV_TOKEN_DECIMALS,
                  )}
                </Text>
              </Box>
              <Flex justify="space-evenly" mt={6} gap={2}>
                <Button onClick={handleClaim} size="lg" flex="1">
                  Claim Reputation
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

export default ClaimReputationModal
