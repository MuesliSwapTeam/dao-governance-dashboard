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
  Link,
} from "@chakra-ui/react"
import { Link as RouterLink, useNavigate } from "react-router-dom"
import { ExternalLinkIcon } from "@chakra-ui/icons"
import {
  GOV_TOKEN_DECIMALS,
  TALLY_AUTH_NFT_NAME_HEX,
  TALLY_AUTH_NFT_POLICY_ID,
} from "../../cardano/config"
import { Participation, StakingPosition } from "../../api/model/staking"
import { formatNumber, fromNativeAmount } from "../../utils/numericHelpers"
import RemoveVoteModal from "./RevokeVoteModal"

interface ParticipationsTableProps {
  stakingPosition: StakingPosition
  displayLockDate: (date: Date, showVoteEnded: boolean) => string
}

const ParticipationsTable: FC<ParticipationsTableProps> = ({
  stakingPosition,
  displayLockDate,
}) => {
  const navigate = useNavigate()
  const participations: Participation[] = stakingPosition.participations

  const handleRemoveVote = (participation: Participation) => {
    setSelectedParticipation(participation)
  }

  const [selectedParticipation, setSelectedParticipation] =
    useState<Participation | null>(null)

  const handleCloseVoteRemove = () => {
    setSelectedParticipation(null)
  }

  const formatWeight = (weight: string) => {
    return formatNumber(
      fromNativeAmount(weight, GOV_TOKEN_DECIMALS),
      GOV_TOKEN_DECIMALS,
    )
  }

  console.log(participations)

  return participations.length > 0 ? (
    <Table size="sm" variant="simple">
      <Thead>
        <Tr>
          <Th>Proposal Title</Th>
          <Th>Your Vote</Th>
          <Th>Vote Weight</Th>
          <Th>End Date</Th>
          <Th>Action</Th>
        </Tr>
      </Thead>
      <Tbody>
        {participations.map((p, idx) => {
          const unlockDate = new Date(Number(p.end_time))
          const now = new Date()
          const isVoteActive = p.end_time ? unlockDate > now : true

          return (
            <Tr key={idx}>
              <Td>
                <Link
                  as={RouterLink}
                  to={`/proposals/${TALLY_AUTH_NFT_POLICY_ID}.${TALLY_AUTH_NFT_NAME_HEX}/${p.proposal_id}`}
                >
                  {p.tally_metadata?.title ?? p.proposal_id}
                  <ExternalLinkIcon ml={1} />
                </Link>
              </Td>
              <Td>
                <i>{p.proposal_metadata?.title ?? p.proposal_index}</i>
              </Td>
              <Td>{formatWeight(p.weight)}</Td>
              <Td>
                {p.end_time ? displayLockDate(unlockDate, true) : "No end date"}
              </Td>
              <Td>
                {isVoteActive ? (
                  <Button
                    size="sm"
                    onClick={() => handleRemoveVote(p)}
                  >
                    Revoke Vote
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    colorScheme="teal"
                    onClick={() => navigate("/reputation")}
                  >
                    Claim Reputation
                  </Button>
                )}
              </Td>
            </Tr>
          )
        })}
      </Tbody>
      {selectedParticipation && (
        <RemoveVoteModal
          isOpen={!!selectedParticipation}
          onClose={handleCloseVoteRemove}
          position={stakingPosition}
          participation={selectedParticipation}
        />
      )}
    </Table>
  ) : (
    <Text ml="15px">You did not participate in any votes.</Text>
  )
}

export default ParticipationsTable
