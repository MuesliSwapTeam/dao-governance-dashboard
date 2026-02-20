import { FC, useEffect, useState } from "react"
import {
  Box,
  Heading,
  Text,
  VStack,
  Spinner,
  Flex,
  Button,
  useDisclosure,
  useColorModeValue,
  Collapse,
} from "@chakra-ui/react"
import { ChevronDownIcon, ChevronUpIcon } from "@chakra-ui/icons"
import DelegationTable from "../components/Delegation/DelegationTable"
import DelegateModal from "../components/Delegation/DelegateModal"
import UpdateDelegationModal from "../components/Delegation/UpdateDelegationModal"
import RevokeDelegationModal from "../components/Delegation/RevokeDelegationModal"
import DelegationHistoryTable from "../components/Delegation/DelegationHistoryTable"
import {
  getGovernanceTokenBalance,
  getWalletAddress,
} from "../cardano/wallet"
import { fromNativeAmount } from "../utils/numericHelpers"
import { GOV_TOKEN_DECIMALS, GOV_TOKEN_SYMBOL } from "../cardano/config"
import { skipToken } from "@reduxjs/toolkit/query/react"
import useWalletContext from "../context/wallet"
import { DelegationPosition } from "../api/model/delegation"
import {
  useGetDelegationPositionsQuery,
  useGetDelegationHistoryQuery,
} from "../api/delegationApi"

const DelegationPage: FC = () => {
  const { isConnected } = useWalletContext()
  const [walletPkhHex, setWalletPkhHex] = useState<string | null>(null)
  const [selectedUpdatePosition, setSelectedUpdatePosition] =
    useState<DelegationPosition | null>(null)
  const [selectedRevokePosition, setSelectedRevokePosition] =
    useState<DelegationPosition | null>(null)
  const { isOpen, onOpen, onClose } = useDisclosure()
  const [showHistory, setShowHistory] = useState(false)
  const [balance, setBalance] = useState(0)

  // Styles
  const bgColor = useColorModeValue("background.light", "background.dark")
  const disabledColor = useColorModeValue("grays.300.dark", "grays.600.dark")

  // Effects
  useEffect(() => {
    if (!isConnected) return

    const updateBalance = async () => {
      const b = await getGovernanceTokenBalance()
      setBalance(fromNativeAmount(b, GOV_TOKEN_DECIMALS).toNumber())
    }

    updateBalance()
    const interval = setInterval(updateBalance, 1000)
    return () => clearInterval(interval)
  }, [isConnected])

  useEffect(() => {
    const fetchWalletAddress = async () => {
      try {
        let address = await getWalletAddress()
        if (address) address = address.slice(2, 58)
        setWalletPkhHex((prevAddress) =>
          prevAddress !== address ? address : prevAddress,
        )
      } catch (error) {
        console.error("Failed to fetch wallet address", error)
      }
    }
    if (isConnected) {
      fetchWalletAddress()
    }
  }, [isConnected])

  // Data fetching
  const {
    data: delegationPositions = [],
    isLoading,
    isUninitialized,
  } = useGetDelegationPositionsQuery(
    walletPkhHex ? { pkh: walletPkhHex } : skipToken,
  )

  const { data: delegationHistory = [] } = useGetDelegationHistoryQuery(
    walletPkhHex ? { pkh: walletPkhHex } : skipToken,
  )

  // Handlers
  const handleUpdate = (position: DelegationPosition) => {
    setSelectedUpdatePosition(position)
  }

  const handleRevoke = (position: DelegationPosition) => {
    setSelectedRevokePosition(position)
  }

  return (
    <Box m="24px 16px" sx={{ textAlign: "start" }}>
      <VStack align="start" spacing={4} w="100%">
        <Flex justify="space-between" align="center" w="100%" gap={10}>
          {/* Description Box */}
          <Box>
            <Heading as="h2" size="lg">
              Delegation
            </Heading>
            <Text fontSize="md">
              Delegate your {GOV_TOKEN_SYMBOL} voting power to a representative
              who will vote on your behalf in DAO governance decisions.
            </Text>
          </Box>

          {/* Balance & Delegate Button */}
          {isConnected && (
            <Box
              bg={bgColor}
              p={4}
              borderRadius="md"
              boxShadow="md"
              borderWidth="1px"
              textAlign="left"
            >
              <Text fontSize="md">
                <b>{GOV_TOKEN_SYMBOL} Balance:</b> {balance}
              </Text>
              <Button
                width="100%"
                onClick={onOpen}
                isDisabled={balance <= 0}
                mt={2}
                bg={balance <= 0 ? disabledColor : undefined}
                _disabled={{ cursor: "not-allowed" }}
              >
                Delegate {GOV_TOKEN_SYMBOL}
              </Button>
            </Box>
          )}
        </Flex>

        {/* Delegate Modal */}
        <DelegateModal isOpen={isOpen} onClose={onClose} balance={balance} />

        {/* Active Delegations Table */}
        {isLoading || (isUninitialized && isConnected) ? (
          <Flex justify="center" align="center" w="100%" h="20vh">
            <Spinner size="xl" />
          </Flex>
        ) : delegationPositions.length > 0 ? (
          <Box
            bg={bgColor}
            p={4}
            borderRadius="md"
            boxShadow="md"
            borderWidth="1px"
            width="100%"
            overflowX="auto"
          >
            <Text fontSize="md" fontWeight="bold" mb={2}>
              Active Delegations
            </Text>
            <DelegationTable
              positions={delegationPositions}
              onUpdate={handleUpdate}
              onRevoke={handleRevoke}
            />
          </Box>
        ) : (
          <Box
            bg={bgColor}
            p={4}
            borderRadius="md"
            boxShadow="md"
            borderWidth="1px"
            width="100%"
            textAlign="center"
          >
            <Text fontSize="md">
              {isConnected ? (
                <b>
                  No active delegations. Delegate your {GOV_TOKEN_SYMBOL} to let
                  a representative vote on your behalf.
                </b>
              ) : (
                <b>
                  Connect your wallet to manage your voting power delegations.
                </b>
              )}
            </Text>
          </Box>
        )}

        {/* Delegation History (collapsible) */}
        {isConnected && delegationHistory.length > 0 && (
          <Box
            bg={bgColor}
            p={4}
            borderRadius="md"
            boxShadow="md"
            borderWidth="1px"
            width="100%"
          >
            <Button
              variant="ghost"
              onClick={() => setShowHistory(!showHistory)}
              width="100%"
              justifyContent="space-between"
              rightIcon={showHistory ? <ChevronUpIcon /> : <ChevronDownIcon />}
            >
              <Text fontSize="md" fontWeight="bold">
                Delegation History
              </Text>
            </Button>
            <Collapse in={showHistory} animateOpacity>
              <Box mt={2}>
                <DelegationHistoryTable history={delegationHistory} />
              </Box>
            </Collapse>
          </Box>
        )}
      </VStack>

      {/* Update Delegation Modal */}
      {selectedUpdatePosition && (
        <UpdateDelegationModal
          isOpen={!!selectedUpdatePosition}
          onClose={() => setSelectedUpdatePosition(null)}
          position={selectedUpdatePosition}
          balance={balance}
        />
      )}

      {/* Revoke Delegation Modal */}
      {selectedRevokePosition && (
        <RevokeDelegationModal
          isOpen={!!selectedRevokePosition}
          onClose={() => setSelectedRevokePosition(null)}
          position={selectedRevokePosition}
        />
      )}
    </Box>
  )
}

export default DelegationPage
