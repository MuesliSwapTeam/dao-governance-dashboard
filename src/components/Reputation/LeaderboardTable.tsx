import { FC, useMemo } from "react"
import {
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Text,
  Badge,
  Box,
  Flex,
  HStack,
  Icon,
  useColorModeValue,
} from "@chakra-ui/react"
import { FiAward } from "react-icons/fi"
import { Address } from "@emurgo/cardano-serialization-lib-browser"
import { ReputationHolder } from "../../api/model/reputation"

function toBech32(hex: string): string {
  try {
    return Address.from_hex(hex).to_bech32()
  } catch {
    return hex
  }
}

interface LeaderboardTableProps {
  holders: ReputationHolder[]
}

const LeaderboardTable: FC<LeaderboardTableProps> = ({ holders }) => {
  const bech32Map = useMemo(
    () => new Map(holders.map((h) => [h.owner, toBech32(h.owner)])),
    [holders],
  )

  const bgSecColor = useColorModeValue(
    "backgroundSecondary.light",
    "backgroundSecondary.dark",
  )
  const textColor = useColorModeValue("text.light", "text.dark")
  const subtleText = useColorModeValue("textSubtle.light", "textSubtle.dark")
  const rowHoverBg = useColorModeValue("primaryAlpha.light", "whiteAlpha.100")
  const medalBg = useColorModeValue("blackAlpha.50", "whiteAlpha.100")
  const topRankColor = useColorModeValue(
    "special.unverified.dark",
    "special.unverified.light",
  )
  const maxReputation = Math.max(
    ...holders.map((holder) => holder.reputation_count),
    1,
  )

  return holders.length > 0 ? (
    <Table
      variant="simple"
      sx={{ borderCollapse: "separate", borderSpacing: "0 8px" }}
    >
      <Thead bg={bgSecColor}>
        <Tr>
          <Th>Rank</Th>
          <Th>Address</Th>
          <Th isNumeric>Reputation</Th>
        </Tr>
      </Thead>
      <Tbody>
        {holders.map((holder, index) => (
          <Tr
            key={holder.owner}
            transition="background 0.18s ease, transform 0.18s ease"
            _hover={{ bg: rowHoverBg, transform: "translateY(-1px)" }}
          >
            <Td>
              <HStack spacing={2}>
                <Flex
                  align="center"
                  justify="center"
                  boxSize="32px"
                  borderRadius="10px"
                  bg={medalBg}
                  color={index < 3 ? topRankColor : subtleText}
                >
                  {index < 3 ? (
                    <Icon as={FiAward} boxSize={4} />
                  ) : (
                    <Text fontSize="sm" fontWeight="bold">
                      {index + 1}
                    </Text>
                  )}
                </Flex>
                {index < 3 && (
                  <Badge borderRadius="999px" colorScheme="purple">
                    Top {index + 1}
                  </Badge>
                )}
              </HStack>
            </Td>
            <Td>
              <Box>
                <Text color={textColor} fontWeight="semibold">
                  {(() => {
                    const addr = bech32Map.get(holder.owner) ?? holder.owner
                    return `${addr.slice(0, 12)}...${addr.slice(-6)}`
                  })()}
                </Text>
                <Text color={subtleText} fontSize="xs">
                  Reputation holder
                </Text>
              </Box>
            </Td>
            <Td isNumeric>
              <Text color={textColor} fontWeight="bold" fontSize="md">
                {holder.reputation_count}
              </Text>
              <Box
                ml="auto"
                mt={2}
                w="120px"
                h="4px"
                borderRadius="999px"
                bg={medalBg}
                overflow="hidden"
              >
                <Box
                  h="100%"
                  w={`${Math.max((holder.reputation_count / maxReputation) * 100, 4)}%`}
                  borderRadius="999px"
                  bg={index < 3 ? topRankColor : "accent.light"}
                />
              </Box>
            </Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  ) : (
    <Text ml="15px" color={subtleText}>
      No reputation holders yet.
    </Text>
  )
}

export default LeaderboardTable
