import { FC } from "react"
import {
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Text,
  Link,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react"
import { DelegationHistoryEntry } from "../../api/model/delegation"
import { formatNumber, fromNativeAmount } from "../../utils/numericHelpers"
import { GOV_TOKEN_DECIMALS, GOV_TOKEN_SYMBOL } from "../../cardano/config"

interface DelegationHistoryTableProps {
  history: DelegationHistoryEntry[]
}

/** Normalize API action to user-friendly "Create" or "Update" */
function getActionLabel(action: string): string {
  const lower = (action ?? "").toLowerCase()
  if (lower === "create" || lower === "delegate") return "Create"
  if (lower === "update" || lower === "update_delegation") return "Update"
  return action ? action.charAt(0).toUpperCase() + action.slice(1).toLowerCase() : "—"
}

const DelegationHistoryTable: FC<DelegationHistoryTableProps> = ({
  history,
}) => {
  const bgSecColor = useColorModeValue(
    "backgroundSecondary.light",
    "backgroundSecondary.dark",
  )
  const textColor = useColorModeValue("text.light", "text.dark")

  if (history.length === 0) {
    return (
      <Text fontSize="sm" color={textColor} textAlign="center" p={4}>
        No delegation history yet.
      </Text>
    )
  }

  return (
    <Table variant="simple" size="sm">
      <Thead bg={bgSecColor}>
        <Tr>
          <Th>Action</Th>
          <Th>Date</Th>
          <Th>Representative</Th>
          <Th>Amount</Th>
          <Th>Transaction</Th>
        </Tr>
      </Thead>
      <Tbody>
        {history.map((entry, index) => {
          const date = new Date(entry.timestamp)
          const amountDisplay =
            entry.stake_amount > 0
              ? `${formatNumber(
                  fromNativeAmount(
                    entry.stake_amount.toString(),
                    GOV_TOKEN_DECIMALS,
                  ),
                  GOV_TOKEN_DECIMALS,
                )} ${GOV_TOKEN_SYMBOL}`
              : "—"

          return (
            <Tr key={index}>
              <Td>
                <Text color={textColor} fontSize="sm">
                  {getActionLabel(entry.action)}
                </Text>
              </Td>
              <Td>
                <Text color={textColor} fontSize="sm">
                  {date.toLocaleDateString()}{" "}
                  {date.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
              </Td>
              <Td>
                <Tooltip label={entry.representative_address} hasArrow placement="top">
                  <Text color={textColor} fontFamily="mono" fontSize="sm" as="span" cursor="help">
                    {entry.representative_address.slice(0, 12)}...
                    {entry.representative_address.slice(-8)}
                  </Text>
                </Tooltip>
              </Td>
              <Td>
                <Text color={textColor} fontSize="sm">
                  {amountDisplay}
                </Text>
              </Td>
              <Td>
                <Tooltip label={entry.transaction_hash} hasArrow placement="top">
                  <Link
                    color="teal.500"
                    href={`https://preprod.cardanoscan.io/transaction/${entry.transaction_hash}`}
                    isExternal
                    fontSize="sm"
                  >
                    {entry.transaction_hash.slice(0, 6)}...
                    {entry.transaction_hash.slice(-6)}
                  </Link>
                </Tooltip>
              </Td>
            </Tr>
          )
        })}
      </Tbody>
    </Table>
  )
}

export default DelegationHistoryTable
