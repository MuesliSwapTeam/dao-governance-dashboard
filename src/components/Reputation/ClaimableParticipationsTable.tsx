import { FC, useState } from "react"
import {
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Button,
  Text,
  Badge,
  Box,
  HStack,
  Icon,
  useColorModeValue,
} from "@chakra-ui/react"
import { FiCheckCircle, FiZap } from "react-icons/fi"
import { GOV_TOKEN_DECIMALS } from "../../cardano/config"
import {
  ClaimableParticipation,
  ReputationPosition,
} from "../../api/model/reputation"
import { formatNumber, fromNativeAmount } from "../../utils/numericHelpers"
import ClaimReputationModal from "./ClaimReputationModal"

interface ClaimableParticipationsTableProps {
  position: ReputationPosition
  claimableParticipations: ClaimableParticipation[]
}

const ClaimableParticipationsTable: FC<ClaimableParticipationsTableProps> = ({
  position,
  claimableParticipations,
}) => {
  const [selectedParticipation, setSelectedParticipation] =
    useState<ClaimableParticipation | null>(null)

  const formatWeight = (weight: number) => {
    return formatNumber(
      fromNativeAmount(weight.toString(), GOV_TOKEN_DECIMALS),
      GOV_TOKEN_DECIMALS,
    )
  }

  const displayEndDate = (endTime: number) => {
    const date = new Date(endTime)
    return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })}`
  }

  const bgSecColor = useColorModeValue(
    "backgroundSecondary.light",
    "backgroundSecondary.dark",
  )
  const subtleText = useColorModeValue("textSubtle.light", "textSubtle.dark")
  const rowHoverBg = useColorModeValue("primaryAlpha.light", "whiteAlpha.100")
  const iconBg = useColorModeValue("greens.50.light", "whiteAlpha.100")
  const iconColor = useColorModeValue("greens.500.light", "greens.500.dark")

  return claimableParticipations.length > 0 ? (
    <>
      <Table
        variant="simple"
        sx={{ borderCollapse: "separate", borderSpacing: "0 8px" }}
      >
        <Thead bg={bgSecColor}>
          <Tr>
            <Th>Proposal ID</Th>
            <Th>Vote Weight</Th>
            <Th>End Date</Th>
            <Th>Action</Th>
          </Tr>
        </Thead>
        <Tbody>
          {claimableParticipations.map((p) => (
            <Tr
              key={`${position.transaction_hash}-${p.index}`}
              transition="background 0.18s ease, transform 0.18s ease"
              _hover={{ bg: rowHoverBg, transform: "translateY(-1px)" }}
            >
              <Td>
                <HStack spacing={3}>
                  <Box
                    display="grid"
                    placeItems="center"
                    boxSize="34px"
                    borderRadius="10px"
                    bg={iconBg}
                    color={iconColor}
                  >
                    <Icon as={FiCheckCircle} boxSize={4} />
                  </Box>
                  <Box>
                    <Text fontWeight="bold">#{p.proposal_id}</Text>
                    <Text fontSize="xs" color={subtleText}>
                      Completed proposal
                    </Text>
                  </Box>
                </HStack>
              </Td>
              <Td>
                <Text fontWeight="semibold">{formatWeight(p.weight)}</Text>
                <Text fontSize="xs" color={subtleText}>
                  vote weight
                </Text>
              </Td>
              <Td>
                <Badge borderRadius="999px" px={3} py={1} colorScheme="green">
                  {displayEndDate(p.end_time)}
                </Badge>
              </Td>
              <Td>
                <Button
                  size="sm"
                  colorScheme="teal"
                  rightIcon={<FiZap />}
                  onClick={() => setSelectedParticipation(p)}
                >
                  Claim
                </Button>
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
      {selectedParticipation && (
        <ClaimReputationModal
          isOpen={!!selectedParticipation}
          onClose={() => setSelectedParticipation(null)}
          position={position}
          participation={selectedParticipation}
        />
      )}
    </>
  ) : (
    <Text ml="15px" color={subtleText}>
      No claimable participations.
    </Text>
  )
}

export default ClaimableParticipationsTable
