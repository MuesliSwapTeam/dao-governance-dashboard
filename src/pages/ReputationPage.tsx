import { FC, useEffect, useState } from "react"
import {
  Box,
  Heading,
  Text,
  VStack,
  Spinner,
  Flex,
  SimpleGrid,
  HStack,
  Icon,
  Badge,
  useColorModeValue,
} from "@chakra-ui/react"
import { skipToken } from "@reduxjs/toolkit/query/react"
import { Address } from "@emurgo/cardano-serialization-lib-browser"
import { FiAward, FiCheckCircle, FiClock, FiTrendingUp } from "react-icons/fi"
import useWalletContext from "../context/wallet"
import { getWalletAddress } from "../cardano/wallet"
import {
  useGetReputationHoldersQuery,
  useGetReputationPositionsQuery,
} from "../api/reputationApi"
import LeaderboardTable from "../components/Reputation/LeaderboardTable"
import ClaimableParticipationsTable from "../components/Reputation/ClaimableParticipationsTable"

const ReputationPage: FC = () => {
  const { isConnected } = useWalletContext()
  const [walletAddressHex, setWalletAddressHex] = useState<string | null>(null)

  useEffect(() => {
    const fetchWalletAddress = async () => {
      try {
        const address = await getWalletAddress()
        setWalletAddressHex((prev) => (prev !== address ? address : prev))
      } catch (error) {
        console.error("Failed to fetch wallet address", error)
      }
    }
    if (isConnected) {
      fetchWalletAddress()
    }
  }, [isConnected])

  const { data: holders = [], isLoading: isLoadingHolders } =
    useGetReputationHoldersQuery()

  const { data: reputationPositions = [], isLoading: isLoadingPositions } =
    useGetReputationPositionsQuery(
      walletAddressHex ? { wallet: walletAddressHex } : skipToken,
    )

  const totalReputation = reputationPositions.reduce(
    (sum, pos) => sum + pos.reputation_count,
    0,
  )

  const totalClaimable = reputationPositions.reduce(
    (sum, pos) =>
      sum +
      pos.claimable_participations.filter((p) => p.end_time < Date.now())
        .length,
    0,
  )
  const pendingParticipations = reputationPositions.reduce(
    (sum, pos) =>
      sum +
      pos.claimable_participations.filter((p) => p.end_time >= Date.now())
        .length,
    0,
  )
  const topHolder = holders[0]
  const topHolderAddr = (() => {
    if (!topHolder) return ""
    try {
      return Address.from_hex(topHolder.owner).to_bech32()
    } catch {
      return topHolder.owner
    }
  })()

  const pageBg = useColorModeValue("background.light", "background.dark")
  const cardBg = useColorModeValue(
    "backgroundSecondary.light",
    "backgroundSecondary.dark",
  )
  const subtleText = useColorModeValue("textSubtle.light", "textSubtle.dark")
  const borderColor = useColorModeValue("grays.200.light", "whiteAlpha.200")
  const heroBg = useColorModeValue(
    "linear-gradient(135deg, #ffffff 0%, #f4f2ff 48%, #eefbf2 100%)",
    "linear-gradient(135deg, #252E40 0%, #171F36 52%, #10251d 100%)",
  )
  const accentText = useColorModeValue("accent.light", "accent.dark")
  const mutedBadgeBg = useColorModeValue("blackAlpha.50", "whiteAlpha.100")
  const iconBg = useColorModeValue("blackAlpha.50", "whiteAlpha.100")
  const emptyBg = useColorModeValue("primaryAlpha.light", "whiteAlpha.100")

  const statCards = [
    {
      label: "Your reputation",
      value: totalReputation,
      icon: FiAward,
      tone: "accent.light",
    },
    {
      label: "Ready to claim",
      value: totalClaimable,
      icon: FiCheckCircle,
      tone: "greens.500.light",
    },
    {
      label: "Still pending",
      value: pendingParticipations,
      icon: FiClock,
      tone: "special.unverified.dark",
    },
  ]

  return (
    <Box m="24px 16px" sx={{ textAlign: "start" }}>
      <VStack align="stretch" spacing={5} w="100%">
        <Flex
          bg={heroBg}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="18px"
          boxShadow="0 20px 50px rgba(12, 22, 41, 0.12)"
          justify="space-between"
          align="stretch"
          w="100%"
          gap={8}
          p={6}
          overflow="hidden"
          position="relative"
        >
          <Box
            position="absolute"
            top="-72px"
            right="-58px"
            w="210px"
            h="210px"
            borderRadius="999px"
            bg="rgba(15, 196, 59, 0.14)"
            pointerEvents="none"
          />
          <Box
            position="absolute"
            bottom="-90px"
            left="42%"
            w="260px"
            h="260px"
            borderRadius="999px"
            bg="rgba(83, 70, 255, 0.12)"
            pointerEvents="none"
          />
          <Box position="relative" maxW="680px">
            <HStack spacing={3} mb={4}>
              <Flex
                align="center"
                justify="center"
                boxSize="44px"
                borderRadius="14px"
                bg="accent.light"
                color="white"
                boxShadow="0 12px 28px rgba(83, 70, 255, 0.28)"
              >
                <Icon as={FiAward} boxSize={5} />
              </Flex>
              <Badge
                px={3}
                py={1}
                borderRadius="999px"
                bg={mutedBadgeBg}
                color={subtleText}
                textTransform="none"
                letterSpacing="0"
              >
                Voting power multiplier
              </Badge>
            </HStack>
            <Heading as="h2" size="xl" lineHeight="1.05" mb={3}>
              Reputation
            </Heading>
            <Text fontSize="md" color={subtleText} maxW="620px">
              Claim completed vote participations to build permanent reputation
              and strengthen your weight in DAO governance.
            </Text>
          </Box>

          <Flex
            position="relative"
            minW="240px"
            direction="column"
            justify="center"
            gap={2}
          >
            <Text fontSize="sm" color={subtleText} fontWeight="semibold">
              Leaderboard leader
            </Text>
            <HStack>
              <Icon as={FiTrendingUp} color={accentText} boxSize={5} />
              <Heading as="p" size="md">
                {topHolder ? topHolder.reputation_count : 0}
              </Heading>
            </HStack>
            <Text fontSize="sm" color={subtleText}>
              {topHolder
                ? `${topHolderAddr.slice(0, 12)}...${topHolderAddr.slice(-6)}`
                : "No reputation holders yet"}
            </Text>
          </Flex>
        </Flex>

        {isConnected && (
          <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4} w="100%">
            {statCards.map(({ label, value, icon, tone }) => (
              <Flex
                key={label}
                bg={cardBg}
                border="1px solid"
                borderColor={borderColor}
                borderRadius="14px"
                boxShadow="md"
                p={4}
                align="center"
                gap={4}
              >
                <Flex
                  align="center"
                  justify="center"
                  boxSize="42px"
                  borderRadius="12px"
                  bg={iconBg}
                  color={tone}
                >
                  <Icon as={icon} boxSize={5} />
                </Flex>
                <Box>
                  <Text fontSize="sm" color={subtleText}>
                    {label}
                  </Text>
                  <Heading as="p" size="md">
                    {value}
                  </Heading>
                </Box>
              </Flex>
            ))}
          </SimpleGrid>
        )}

        {isConnected && (
          <>
            {isLoadingPositions ? (
              <Flex justify="center" align="center" w="100%" h="18vh">
                <Spinner size="xl" />
              </Flex>
            ) : totalClaimable > 0 ? (
              reputationPositions
                .filter(
                  (pos) =>
                    pos.claimable_participations.filter(
                      (p) => p.end_time < Date.now(),
                    ).length > 0,
                )
                .map((pos) => (
                  <Box
                    key={`${pos.transaction_hash}-${pos.output_index}`}
                    bg={cardBg}
                    p={5}
                    borderRadius="14px"
                    boxShadow="md"
                    border="1px solid"
                    borderColor={borderColor}
                    width="100%"
                    overflowX="auto"
                  >
                    <Flex align="center" justify="space-between" mb={4}>
                      <Box>
                        <Heading as="h3" size="md">
                          Claimable Participations
                        </Heading>
                        <Text fontSize="sm" color={subtleText}>
                          Completed votes ready to convert into reputation.
                        </Text>
                      </Box>
                      <Badge colorScheme="green" borderRadius="999px" px={3}>
                        {
                          pos.claimable_participations.filter(
                            (p) => p.end_time < Date.now(),
                          ).length
                        }{" "}
                        ready
                      </Badge>
                    </Flex>
                    <ClaimableParticipationsTable
                      position={pos}
                      claimableParticipations={pos.claimable_participations.filter(
                        (p) => p.end_time < Date.now(),
                      )}
                    />
                  </Box>
                ))
            ) : (
              <Box
                bg={emptyBg}
                p={6}
                borderRadius="14px"
                border="1px dashed"
                borderColor={borderColor}
                width="100%"
                textAlign="center"
              >
                <Icon as={FiClock} color={subtleText} boxSize={7} mb={2} />
                <Text fontSize="md" fontWeight="bold">
                  No claimable participations yet
                </Text>
                <Text fontSize="sm" color={subtleText}>
                  Participate in votes and return after they complete to claim
                  reputation.
                </Text>
              </Box>
            )}
          </>
        )}

        <Box
          bg={cardBg}
          p={5}
          borderRadius="14px"
          boxShadow="md"
          border="1px solid"
          borderColor={borderColor}
          width="100%"
          overflowX="auto"
        >
          <Flex align="center" justify="space-between" mb={4}>
            <Box>
              <Heading as="h3" size="md">
                Reputation Leaderboard
              </Heading>
              <Text fontSize="sm" color={subtleText}>
                Highest reputation holders across the DAO.
              </Text>
            </Box>
            <Badge borderRadius="999px" px={3} bg={pageBg} color={subtleText}>
              {holders.length} holders
            </Badge>
          </Flex>
          {isLoadingHolders ? (
            <Flex justify="center" align="center" w="100%" h="18vh">
              <Spinner size="xl" />
            </Flex>
          ) : (
            <LeaderboardTable holders={holders} />
          )}
        </Box>
      </VStack>
    </Box>
  )
}

export default ReputationPage
