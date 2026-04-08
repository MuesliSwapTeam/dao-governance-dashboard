import React from "react"
import {
  Box,
  Flex,
  Heading,
  Text,
  Spinner,
  Alert,
  AlertIcon,
  Badge,
  Button,
  Tag,
  TagLabel,
  useColorModeValue,
  VStack,
  HStack,
  Divider,
  Tooltip,
} from "@chakra-ui/react"
import { TiDocument, TiPlus } from "react-icons/ti"
import { MdAccountTree } from "react-icons/md"
import { useNavigate } from "react-router-dom"
import { useGetGovernanceStateQuery } from "../api/governanceStateApi"
import { GovernanceState } from "../api/model/governanceState"

function shortenHex(hex: string, chars = 8): string {
  if (hex.length <= chars * 2) return hex
  return `${hex.slice(0, chars)}…${hex.slice(-chars)}`
}

const DaoCard: React.FC<{
  dao: GovernanceState
  depth: number
  children: GovernanceState[]
  allDaos: GovernanceState[]
}> = ({ dao, depth, children, allDaos }) => {
  const cardBg = useColorModeValue("white", "gray.800")
  const cardBorderColor = useColorModeValue("gray.200", "gray.700")
  const textColor = useColorModeValue("text.light", "text.dark")
  const subtleColor = useColorModeValue("gray.500", "gray.400")
  const navigate = useNavigate()

  const govNftName = dao.gov_nft.asset_name
  const displayName = dao.is_root_dao
    ? "Root DAO"
    : `Sub-DAO (…${govNftName.slice(-8)})`

  return (
    <Box ml={depth > 0 ? `${depth * 24}px` : 0}>
      {depth > 0 && (
        <Box
          ml="11px"
          mb="-2px"
          h="16px"
          borderLeft="2px dashed"
          borderColor={cardBorderColor}
        />
      )}
      <Box
        p="16px"
        bg={cardBg}
        borderRadius="md"
        boxShadow="md"
        border={`1px solid ${cardBorderColor}`}
        _hover={{ boxShadow: "lg" }}
      >
        <Flex justify="space-between" align="flex-start">
          <VStack align="flex-start" spacing={1}>
            <HStack>
              <Heading as="h3" size="sm" color={textColor}>
                {displayName}
              </Heading>
              <Badge colorScheme={dao.is_root_dao ? "purple" : "blue"}>
                {dao.is_root_dao ? "Root" : "Sub-DAO"}
              </Badge>
              {children.length > 0 && (
                <Tag size="sm" colorScheme="teal">
                  <TagLabel>{children.length} child{children.length !== 1 ? "ren" : ""}</TagLabel>
                </Tag>
              )}
            </HStack>
            <Tooltip label={govNftName} placement="top">
              <Text fontSize="xs" color={subtleColor} fontFamily="mono">
                NFT: {shortenHex(govNftName)}
              </Text>
            </Tooltip>
          </VStack>
          <HStack>
            <Button
              size="sm"
              leftIcon={<TiDocument />}
              onClick={() => navigate(`/proposals?dao=${govNftName}`)}
            >
              View Proposals
            </Button>
            {!dao.is_root_dao && (
              <Button
                size="sm"
                colorScheme="green"
                leftIcon={<TiPlus />}
                onClick={() =>
                  navigate(`/proposals/create?dao=${govNftName}`)
                }
              >
                Propose Idea
              </Button>
            )}
            <Button
              size="sm"
              colorScheme="teal"
              onClick={() =>
                navigate(`/sub-daos/create?parent=${govNftName}`)
              }
            >
              Propose Sub-DAO
            </Button>
          </HStack>
        </Flex>
        <Divider my={3} />
        <Flex wrap="wrap" gap={4} fontSize="sm" color={subtleColor}>
          <Box>
            <Text fontWeight="semibold" color={textColor} display="inline">Min Quorum: </Text>
            {dao.min_quorum.toLocaleString()}
          </Box>
          <Box>
            <Text fontWeight="semibold" color={textColor} display="inline">Min Threshold: </Text>
            {dao.min_winning_threshold}
          </Box>
          <Box>
            <Text fontWeight="semibold" color={textColor} display="inline">Last Proposal: </Text>
            #{dao.last_proposal_id}
          </Box>
          {dao.latest_applied_parent_proposal_id != null && (
            <Box>
              <Text fontWeight="semibold" color={textColor} display="inline">Last Applied Parent: </Text>
              #{dao.latest_applied_parent_proposal_id}
            </Box>
          )}
        </Flex>
        {dao.tally_address && (
          <Tooltip label={dao.tally_address} placement="bottom">
            <Text fontSize="xs" color={subtleColor} mt={2} fontFamily="mono" noOfLines={1}>
              Tally: {shortenHex(dao.tally_address, 12)}
            </Text>
          </Tooltip>
        )}
      </Box>
      {children.length > 0 && (
        <VStack align="stretch" spacing={0} mt={0}>
          {children.map((child) => (
            <DaoCard
              key={child.gov_nft.asset_name}
              dao={child}
              depth={depth + 1}
              children={allDaos.filter(
                (d) => d.parent_gov_nft.asset_name === child.gov_nft.asset_name,
              )}
              allDaos={allDaos}
            />
          ))}
        </VStack>
      )}
    </Box>
  )
}

const SubDaosPage: React.FC = () => {
  const { data: allDaos = [], isLoading, error } = useGetGovernanceStateQuery()
  const navigate = useNavigate()
  const textColor = useColorModeValue("text.light", "text.dark")

  const rootDaos = allDaos.filter((d) => d.is_root_dao)
  const subDaos = allDaos.filter((d) => !d.is_root_dao)
  const firstRootWithSubDaos = rootDaos.find((root) =>
    allDaos.some((d) => d.parent_gov_nft.asset_name === root.gov_nft.asset_name),
  )

  return (
    <Box m="24px 16px" sx={{ textAlign: "start" }}>
      <Flex justify="space-between" align="center" p="16px" mb="48px">
        <Heading display="flex" alignItems="center" color={textColor}>
          <MdAccountTree size="32px" style={{ marginRight: "8px" }} />
          DAO Governance Tree
        </Heading>
        <HStack>
          <Badge colorScheme="purple" px={2} py={1} borderRadius="md">
            {rootDaos.length} Root DAO{rootDaos.length !== 1 ? "s" : ""}
          </Badge>
          <Badge colorScheme="blue" px={2} py={1} borderRadius="md">
            {subDaos.length} Sub-DAO{subDaos.length !== 1 ? "s" : ""}
          </Badge>
          <Button
            size="sm"
            colorScheme="teal"
            onClick={() => navigate("/sub-daos/create")}
          >
            + Propose Sub-DAO
          </Button>
        </HStack>
      </Flex>

      {isLoading ? (
        <Flex justify="center" align="center" height="200px">
          <Spinner size="xl" />
        </Flex>
      ) : error ? (
        <Alert status="error">
          <AlertIcon />
          There was an error loading the governance state.
        </Alert>
      ) : allDaos.length === 0 ? (
        <Alert status="info">
          <AlertIcon />
          No governance threads found.
        </Alert>
      ) : !firstRootWithSubDaos ? (
        <Alert status="info">
          <AlertIcon />
          No root DAO with sub-DAOs found.
        </Alert>
      ) : (
        <VStack align="stretch" spacing={4}>
          <DaoCard
            key={firstRootWithSubDaos.gov_nft.asset_name}
            dao={firstRootWithSubDaos}
            depth={0}
            children={allDaos.filter(
              (d) =>
                d.parent_gov_nft.asset_name ===
                firstRootWithSubDaos.gov_nft.asset_name,
            )}
            allDaos={allDaos}
          />
        </VStack>
      )}
    </Box>
  )
}

export default SubDaosPage
