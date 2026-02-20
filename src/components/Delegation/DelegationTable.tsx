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
  Button,
  Flex,
  Tooltip,
  useColorModeValue,
} from "@chakra-ui/react"
import { DelegationPosition } from "../../api/model/delegation"
import { formatNumber, fromNativeAmount } from "../../utils/numericHelpers"
import { GOV_TOKEN_DECIMALS, GOV_TOKEN_SYMBOL } from "../../cardano/config"

interface DelegationTableProps {
  positions: DelegationPosition[]
  onUpdate: (position: DelegationPosition) => void
  onRevoke: (position: DelegationPosition) => void
}

const displayDate = (timestamp: number) => {
  const date = new Date(timestamp)
  const now = new Date()
  if (date <= now) return "Expired"
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`
}

const DelegationTable: FC<DelegationTableProps> = ({
  positions,
  onUpdate,
  onRevoke,
}) => {
  const bgSecColor = useColorModeValue(
    "backgroundSecondary.light",
    "backgroundSecondary.dark",
  )
  const textColor = useColorModeValue("text.light", "text.dark")
  const disabledBg = useColorModeValue("gray.200", "gray.700")
  const disabledColor = useColorModeValue("gray.500", "gray.400")

  return (
    <Table variant="simple">
      <Thead bg={bgSecColor}>
        <Tr>
          <Th>Representative</Th>
          <Th>Amount</Th>
          <Th>Expires</Th>
          <Th>Transaction</Th>
          <Th textAlign="center">Actions</Th>
        </Tr>
      </Thead>
      <Tbody>
        {positions.map((position, index) => {
          const amount = formatNumber(
            fromNativeAmount(
              position.stake_amount.toString(),
              GOV_TOKEN_DECIMALS,
            ),
            GOV_TOKEN_DECIMALS,
          )
          const isExpired = new Date(position.delegate_until) <= new Date()

          return (
            <Tr key={index} _hover={{ bg: bgSecColor }}>
              <Td>
                <Tooltip label={position.representative_address} hasArrow placement="top">
                  <Text color={textColor} fontFamily="mono" fontSize="sm" as="span" cursor="help">
                    {position.representative_address.slice(0, 12)}...
                    {position.representative_address.slice(-8)}
                  </Text>
                </Tooltip>
              </Td>
              <Td>
                <Text color={textColor}>
                  {amount} {GOV_TOKEN_SYMBOL}
                </Text>
              </Td>
              <Td>
                <Text color={isExpired ? "red.400" : textColor}>
                  {displayDate(position.delegate_until)}
                </Text>
              </Td>
              <Td>
                <Tooltip label={position.transaction_hash} hasArrow placement="top">
                  <Link
                    color="teal.500"
                    href={`https://preprod.cardanoscan.io/transaction/${position.transaction_hash}`}
                    isExternal
                  >
                    {position.transaction_hash.slice(0, 6)}...
                    {position.transaction_hash.slice(-6)}
                  </Link>
                </Tooltip>
              </Td>
              <Td>
                <Flex gap={2} justify="center">
                  <Tooltip
                    label={
                      isExpired
                        ? undefined
                        : "Update is available after the delegation expires"
                    }
                    hasArrow
                  >
                    <span>
                      <Button
                        size="sm"
                        onClick={() => onUpdate(position)}
                        isDisabled={!isExpired}
                        _disabled={{
                          cursor: "not-allowed",
                          opacity: 0.6,
                          bg: disabledBg,
                          color: disabledColor,
                          _hover: {
                            opacity: 0.6,
                            bg: disabledBg,
                            color: disabledColor,
                          },
                        }}
                      >
                        Update
                      </Button>
                    </span>
                  </Tooltip>
                  <Tooltip
                    label={
                      isExpired
                        ? undefined
                        : "Revoke is available after the delegation expires"
                    }
                    hasArrow
                  >
                    <span>
                      <Button
                        size="sm"
                        variant="outline"
                        colorScheme="red"
                        onClick={() => onRevoke(position)}
                        isDisabled={!isExpired}
                        _disabled={{
                          cursor: "not-allowed",
                          opacity: 0.6,
                          borderColor: disabledColor,
                          color: disabledColor,
                          _hover: {
                            opacity: 0.6,
                            borderColor: disabledColor,
                            color: disabledColor,
                            bg: "transparent",
                          },
                        }}
                      >
                        Revoke
                      </Button>
                    </span>
                  </Tooltip>
                </Flex>
              </Td>
            </Tr>
          )
        })}
      </Tbody>
    </Table>
  )
}

export default DelegationTable
