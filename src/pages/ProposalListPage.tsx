import {
  Box,
  Button,
  Flex,
  Heading,
  useColorModeValue,
  Badge,
  Text,
  HStack,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Spinner,
  Alert,
  AlertIcon,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  MenuDivider,
  MenuOptionGroup,
  MenuItemOption,
  Select,
} from "@chakra-ui/react"
import { useGetTalliesQuery, useGetTalliesByDaoQuery } from "../api/tallyApi"
import { useGetGovernanceStateQuery } from "../api/governanceStateApi"
import { Fragment, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { TiPlus, TiDocument, TiKey, TiCog } from "react-icons/ti"
import { FaDollarSign, FaThumbsUp } from "react-icons/fa"
import { ChevronDownIcon } from "@chakra-ui/icons"
import { Proposal, VoteType } from "../api/model/tally"
import VoteRatioBar from "../components/VoteRatioBar"
import { getCreateSubDaoDisplayText } from "../utils/proposals"

const getIconForType = (type: string) => {
  switch (type) {
    case "GovStateUpdate":
      return <TiDocument />
    case "LicenseRelease":
    case "LicenseReleaseOrCreateSubDao":
      return <TiKey />
    case "PoolUpgrade":
      return <TiCog />
    case "FundPayout":
      return <FaDollarSign />
    default:
      return <FaThumbsUp />
  }
}


const ProposalList: React.FC<{ proposals: Proposal[] }> = ({ proposals }) => {
  const textColor = useColorModeValue("text.light", "text.dark")
  const typeColor = useColorModeValue("gray.500", "gray.400")
  const cardBg = useColorModeValue("white", "gray.800")
  const cardBorderColor = useColorModeValue("gray.200", "gray.700")

  return (
    <Flex flexDir="column" rowGap="1em">
      {proposals.length === 0 ? (
        <Alert status="info">
          <AlertIcon />
          There are currently no proposals.
        </Alert>
      ) : (
        proposals.map((proposal) => {
          const displayText = getCreateSubDaoDisplayText(proposal)

          return (
            <Box
              key={proposal.output.hash + proposal.output.index}
              p="16px"
              bg={cardBg}
              borderRadius="md"
              boxShadow="md"
              border={`1px solid ${cardBorderColor}`}
              _hover={{ boxShadow: "lg" }}
            >
              <Flex justify="space-between" align="center">
                <Heading as="h3" size="md" color={textColor}>
                  {displayText.title}
                </Heading>
                <Badge
                  colorScheme={proposal.status === "closed" ? "red" : "green"}
                  px="2"
                  py="1"
                  borderRadius="md"
                >
                  {proposal.status}
                </Badge>
              </Flex>
              <HStack mt="1" spacing="2" align="center">
                {proposal.voteTypes.map((t) => (
                  <Fragment key={t}>
                    {getIconForType(t)}
                    <Text color={typeColor}>{t}</Text>
                  </Fragment>
                ))}
              </HStack>
              <Text mt="2" color={textColor}>
                {displayText.summary}
              </Text>
              {displayText.creatorName && (
                <Text mt="1" fontSize="sm" color={typeColor}>
                  By {displayText.creatorName}
                </Text>
              )}
              <VoteRatioBar
                votes={proposal.totalWeight}
                total={proposal.quorum}
              />
              <Flex mt="4" justify="space-between" align="center">
                <Link
                  to={`/proposals/${proposal.authNft.policyId}.${proposal.authNft.name}/${proposal.id}`}
                >
                  <Button size="sm">View Details</Button>
                </Link>
                <HStack spacing="2">
                  <Text color={textColor}>
                    End Date: {new Date(proposal.endDate).toLocaleString()}
                  </Text>
                </HStack>
              </Flex>
            </Box>
          )
        })
      )}
    </Flex>
  )
}

// Separate component to fetch and display tallies for a specific sub-DAO
const SubDaoProposalList: React.FC<{
  govNftAssetName: string
  selectedTypes: VoteType[]
}> = ({ govNftAssetName, selectedTypes }) => {
  const {
    data: tallies = [],
    isLoading,
    error,
  } = useGetTalliesByDaoQuery({ gov_nft_asset_name: govNftAssetName, open: true, closed: true })

  const [filteredOpenProposals, filteredClosedProposals] = useMemo(() => {
    const filteredTallies = !selectedTypes.length
      ? tallies
      : tallies.filter((p) => {
          const s = new Set(p.voteTypes)
          return selectedTypes.some((item) => s.has(item))
        })
    return filteredTallies.reduce<[Proposal[], Proposal[]]>(
      (acc, item) => {
        if (item.status === "open") acc[0].push(item)
        else acc[1].push(item)
        return acc
      },
      [[], []],
    )
  }, [selectedTypes, tallies])

  if (isLoading) {
    return (
      <Flex justify="center" align="center" height="200px">
        <Spinner size="xl" />
      </Flex>
    )
  }
  if (error) {
    return (
      <Alert status="error">
        <AlertIcon />
        There was an error loading the proposals.
      </Alert>
    )
  }

  return (
    <Tabs variant="line">
      <TabList>
        <Tab
          borderRadius="6px"
          border="1px solid grey"
          mr="4px"
          _selected={{ color: "white", bg: "green.500" }}
        >
          Open Proposals
        </Tab>
        <Tab
          borderRadius="6px"
          border="1px solid grey"
          _selected={{ color: "white", bg: "red.500" }}
        >
          Closed Proposals
        </Tab>
      </TabList>
      <TabPanels>
        <TabPanel>
          <ProposalList proposals={filteredOpenProposals} />
        </TabPanel>
        <TabPanel>
          <ProposalList proposals={filteredClosedProposals} />
        </TabPanel>
      </TabPanels>
    </Tabs>
  )
}

const ProposalListPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedDaoNft = searchParams.get("dao") ?? ""

  const {
    data: tallies = [],
    isLoading: rootLoading,
    error: rootError,
  } = useGetTalliesQuery(
    { open: true, closed: true },
    { skip: !!selectedDaoNft },
  )

  const { data: allDaos = [], isLoading: daosLoading } =
    useGetGovernanceStateQuery()

  const [selectedTypes, setSelectedTypes] = useState<VoteType[]>([])

  const subDaos = useMemo(() => allDaos.filter((d) => !d.is_root_dao), [allDaos])
  const rootDaos = useMemo(() => allDaos.filter((d) => d.is_root_dao), [allDaos])

  const selectedDaoLabel = useMemo(() => {
    if (!selectedDaoNft) return "Root DAO"
    const found = subDaos.find((d) => d.gov_nft.asset_name === selectedDaoNft)
    return found
      ? `Sub-DAO (…${found.gov_nft.asset_name.slice(-8)})`
      : `DAO (…${selectedDaoNft.slice(-8)})`
  }, [selectedDaoNft, subDaos])

  const [filteredOpenProposals, filteredClosedProposals] = useMemo(() => {
    const filteredTallies = !selectedTypes.length
      ? tallies
      : tallies.filter((p) => {
          const s = new Set(p.voteTypes)
          return selectedTypes.some((item) => s.has(item))
        })
    return filteredTallies.reduce<[Proposal[], Proposal[]]>(
      (acc, item) => {
        if (item.status === "open") acc[0].push(item)
        else acc[1].push(item)
        return acc
      },
      [[], []],
    )
  }, [selectedTypes, tallies])

  const textColor = useColorModeValue("text.light", "text.dark")
  const buttonBg = useColorModeValue("accent.light", "accent.dark")
  const buttonHoverBg = useColorModeValue(
    "accentPressed.light",
    "accentPressed.dark",
  )

  const isLoading = rootLoading || daosLoading
  const error = rootError

  return (
    <Box m="24px 16px" sx={{ textAlign: "start" }}>
      <Flex justify="space-between" align="center" p="16px" mb="48px">
        <Heading display="flex" alignItems="center" color={textColor}>
          <TiDocument size="32px" style={{ marginRight: "8px" }} />
          Proposals
        </Heading>
        <HStack spacing={3}>
          {(subDaos.length > 0 || rootDaos.length > 0) && (
            <Select
              size="sm"
              width="auto"
              minW="200px"
              value={selectedDaoNft}
              onChange={(e) => {
                if (e.target.value) {
                  setSearchParams({ dao: e.target.value })
                } else {
                  setSearchParams({})
                }
              }}
            >
              <option value="">Root DAO</option>
              {subDaos.map((d) => (
                <option key={d.gov_nft.asset_name} value={d.gov_nft.asset_name}>
                  Sub-DAO (…{d.gov_nft.asset_name.slice(-8)})
                </option>
              ))}
            </Select>
          )}
          <Link to={selectedDaoNft ? `/proposals/create?dao=${selectedDaoNft}` : `/proposals/create`}>
            <Button
              leftIcon={<TiPlus />}
              bg={buttonBg}
              _hover={{ bg: buttonHoverBg }}
              color="white"
            >
              Propose Idea
            </Button>
          </Link>
          {!selectedDaoNft && (
            <Link to="/sub-daos/create">
              <Button
                leftIcon={<TiPlus />}
                bg={buttonBg}
                _hover={{ bg: buttonHoverBg }}
                color="white"
              >
                Propose SubDao
              </Button>
            </Link>
          )}
        </HStack>
      </Flex>

      {selectedDaoNft ? (
        <Box>
          <Flex align="center" mb={4} mx="16px">
            <Badge colorScheme="blue" px={2} py={1} borderRadius="md" mr={2}>
              {selectedDaoLabel}
            </Badge>
            <Menu>
              <MenuButton as={Button} rightIcon={<ChevronDownIcon />} size="sm">
                Filter
              </MenuButton>
              <MenuList>
                <MenuOptionGroup
                  value={selectedTypes}
                  title="Type"
                  type="checkbox"
                  onChange={(v) => setSelectedTypes(v as VoteType[])}
                >
                  <MenuItemOption value="Opinion" icon={<FaThumbsUp />}>
                    Opinion
                  </MenuItemOption>
                  <MenuItemOption value="GovStateUpdate" icon={<TiDocument />}>
                    GovStateUpdate
                  </MenuItemOption>
                  <MenuItemOption value="FundPayout" icon={<FaDollarSign />}>
                    FundPayout
                  </MenuItemOption>
                  <MenuItemOption value="PoolUpgrade" icon={<TiCog />}>
                    PoolUpgrade
                  </MenuItemOption>
                  <MenuItemOption value="LicenseReleaseOrCreateSubDao" icon={<TiKey />}>
                    CreateSubDao
                  </MenuItemOption>
                </MenuOptionGroup>
                <MenuDivider />
                <MenuItem onClick={() => setSelectedTypes([])}>
                  Clear Filter
                </MenuItem>
              </MenuList>
            </Menu>
          </Flex>
          <SubDaoProposalList
            govNftAssetName={selectedDaoNft}
            selectedTypes={selectedTypes}
          />
        </Box>
      ) : isLoading ? (
        <Flex justify="center" align="center" height="100vh">
          <Spinner size="xl" />
        </Flex>
      ) : error ? (
        <Alert status="error">
          <AlertIcon />
          There was an error loading the proposals.
        </Alert>
      ) : (
        <Tabs variant="line">
          <Flex flexDir="row" justify="space-between" align="center" mx="16px">
            <TabList>
              <Tab
                borderRadius="6px"
                border="1px solid grey"
                mr="4px"
                _selected={{ color: "white", bg: "green.500" }}
              >
                Open Proposals
              </Tab>
              <Tab
                borderRadius="6px"
                border="1px solid grey"
                _selected={{ color: "white", bg: "red.500" }}
              >
                Closed Proposals
              </Tab>
            </TabList>
            <Menu>
              <MenuButton as={Button} rightIcon={<ChevronDownIcon />}>
                Filter
              </MenuButton>
              <MenuList>
                <MenuOptionGroup
                  value={selectedTypes}
                  title="Type"
                  type="checkbox"
                  onChange={(v) => setSelectedTypes(v as VoteType[])}
                >
                  <MenuItemOption value="Opinion" icon={<FaThumbsUp />}>
                    Opinion
                  </MenuItemOption>
                  <MenuItemOption value="GovStateUpdate" icon={<TiDocument />}>
                    GovStateUpdate
                  </MenuItemOption>
                  <MenuItemOption value="FundPayout" icon={<FaDollarSign />}>
                    FundPayout
                  </MenuItemOption>
                  <MenuItemOption value="PoolUpgrade" icon={<TiCog />}>
                    PoolUpgrade
                  </MenuItemOption>
                  <MenuItemOption value="LicenseReleaseOrCreateSubDao" icon={<TiKey />}>
                    CreateSubDao
                  </MenuItemOption>
                </MenuOptionGroup>
                <MenuDivider />
                <MenuItem onClick={() => setSelectedTypes([])}>
                  Clear Filter
                </MenuItem>
              </MenuList>
            </Menu>
          </Flex>
          <TabPanels>
            <TabPanel>
              <ProposalList proposals={filteredOpenProposals} />
            </TabPanel>
            <TabPanel>
              <ProposalList proposals={filteredClosedProposals} />
            </TabPanel>
          </TabPanels>
        </Tabs>
      )}
    </Box>
  )
}

export default ProposalListPage
