import React, { useEffect, useState } from "react"
import {
  Box,
  Button,
  Code,
  Flex,
  FormControl,
  FormErrorMessage,
  FormHelperText,
  FormLabel,
  Heading,
  HStack,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  Select,
  Spinner,
  Text,
  Textarea,
  useColorModeValue,
  useDisclosure,
  VStack,
  Alert,
  AlertIcon,
  Tag,
  TagLabel,
} from "@chakra-ui/react"
import { CheckCircleIcon, WarningIcon } from "@chakra-ui/icons"
import { IoArrowBack } from "react-icons/io5"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { useSelector } from "react-redux"
import { RootState } from "../store"
import { useGetGovernanceStateQuery } from "../api/governanceStateApi"
import {
  createSubDaoTally,
  deriveSubDaoAddress,
  getWalletStakeKeyHash,
  getWalletUtxos,
  stakeInputToKeyHash,
  WalletUtxo,
} from "../cardano/gov_state/sub_dao"
import useWalletContext from "../context/wallet"
import ConnectButton from "../components/ConnectButton"

function lovelaceToAda(lovelace: number) {
  return (lovelace / 1_000_000).toFixed(2)
}

const ALLOWED_ROOT_DAO_ASSET_NAME =
  "515910150d55e539368812f295c68aa3e4532402536c6572e9462727250c04c3"

const CreateSubDaoProposalPage: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedParent = searchParams.get("parent") ?? ""

  const { isConnected } = useWalletContext()
  const { data: allDaos = [], isLoading: daosLoading } = useGetGovernanceStateQuery()
  const parentDaos = allDaos.filter(
    (d) => d.is_root_dao && d.gov_nft.asset_name === ALLOWED_ROOT_DAO_ASSET_NAME,
  )

  // gov_state address from global config (same script hash for all DAOs)
  const govStateAddr: string | undefined = useSelector(
    (state: RootState) => state.constants.data?.addresses?.gov_state,
  )

  const [utxos, setUtxos] = useState<WalletUtxo[]>([])
  const [utxosLoading, setUtxosLoading] = useState(false)

  // Form state
  const [parentNftName, setParentNftName] = useState(preselectedParent)
  const [selectedUtxo, setSelectedUtxo] = useState("")

  // Address derivation state
  const [stakeKeyInput, setStakeKeyInput] = useState("")
  const [derivedAddress, setDerivedAddress] = useState("")
  const [deriveError, setDeriveError] = useState("")
  const [isDerivingAddress, setIsDerivingAddress] = useState(false)

  // Tally duration: maximum(1 week, parent DAO's min_proposal_duration), in minutes
  const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000
  const parentMinDurationMs =
    allDaos.find((d) => d.gov_nft.asset_name === parentNftName)?.min_proposal_duration ?? 0
  const durationMinutes = Math.ceil(Math.max(ONE_WEEK_MS, parentMinDurationMs) / 1000 / 60)
  const [minQuorum, setMinQuorum] = useState("")
  const [thresholdNum, setThresholdNum] = useState(1)
  const [thresholdDen, setThresholdDen] = useState(4)
  const [minProposalDuration, setMinProposalDuration] = useState("")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [txHash, setTxHash] = useState("")
  const [subDaoNftName, setSubDaoNftName] = useState("")
  const selectedParentDao = allDaos.find((d) => d.gov_nft.asset_name === parentNftName)

  const { isOpen, onOpen, onClose } = useDisclosure()

  const detailBg = useColorModeValue("white", "gray.700")
  const bgColor = useColorModeValue("gray.100", "gray.600")
  const previewBg = useColorModeValue("gray.50", "gray.800")
  const textColor = useColorModeValue("gray.800", "white")
  const buttonBg = useColorModeValue("accent.light", "accent.dark")
  const buttonHoverBg = useColorModeValue("accentPressed.light", "accentPressed.dark")

  // Set default parent when DAOs load
  useEffect(() => {
    if (!parentNftName && parentDaos.length > 0) {
      setParentNftName(parentDaos[0].gov_nft.asset_name)
    }
  }, [parentDaos, parentNftName])

  // Prefill governance params from the selected parent DAO
  useEffect(() => {
    if (!parentNftName) return
    const parent = allDaos.find((d) => d.gov_nft.asset_name === parentNftName)
    if (!parent) return

    setMinQuorum(String(parent.min_quorum))
    setMinProposalDuration(String(parent.min_proposal_duration))
    const parts = parent.min_winning_threshold.split("/")
    if (parts.length === 2) {
      const num = parseInt(parts[0].trim(), 10)
      const den = parseInt(parts[1].trim(), 10)
      if (!isNaN(num) && !isNaN(den)) {
        setThresholdNum(num)
        setThresholdDen(den)
      }
    }
  }, [parentNftName, allDaos])

  // Fetch UTxOs and pre-fill stake key when wallet connects
  useEffect(() => {
    if (!isConnected) {
      setUtxos([])
      setStakeKeyInput("")
      return
    }
    setUtxosLoading(true)
    getWalletUtxos()
      .then(setUtxos)
      .catch(console.error)
      .finally(() => setUtxosLoading(false))

    getWalletStakeKeyHash()
      .then((hash) => { if (hash) setStakeKeyInput(hash) })
      .catch(console.error)
  }, [isConnected])

  // Derive address from stake key input
  useEffect(() => {
    if (!isConnected || !govStateAddr || !stakeKeyInput.trim()) {
      setDerivedAddress("")
      setDeriveError("")
      return
    }

    let cancelled = false
    setIsDerivingAddress(true)
    setDeriveError("")

    async function derive() {
      try {
        const keyHash = await stakeInputToKeyHash(stakeKeyInput)
        const addr = await deriveSubDaoAddress(govStateAddr!, keyHash)
        if (!cancelled) {
          setDerivedAddress(addr)
          setIsDerivingAddress(false)
        }
      } catch (err: any) {
        if (!cancelled) {
          setDeriveError(err?.message ?? String(err))
          setDerivedAddress("")
          setIsDerivingAddress(false)
        }
      }
    }

    derive()
    return () => { cancelled = true }
  }, [isConnected, govStateAddr, stakeKeyInput])

  function validate() {
    const errs: Record<string, string> = {}
    if (!parentNftName) errs.parentNftName = "Select a parent DAO"
    if (!selectedUtxo) errs.selectedUtxo = "Select a UTxO to pre-commit"
    if (!derivedAddress) errs.subDaoAddress = deriveError || "Address could not be derived"
    if (!title.trim() || title.length < 10)
      errs.title = "Title must be at least 10 characters"
    if (!description.trim() || description.length < 20)
      errs.description = "Description must be at least 20 characters"
    return errs
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    const [utxoTxHash, utxoIndex] = selectedUtxo.split(":")

    setIsSubmitting(true)
    try {
      if (!selectedParentDao) {
        setErrors((prev) => ({
          ...prev,
          parentNftName: "Selected parent DAO was not found",
        }))
        return
      }

      const [parentThresholdNum, parentThresholdDen] = selectedParentDao.min_winning_threshold
        .split("/")
        .map((v) => Number(v.trim()))

      const { txHash: hash, subDaoNftName: nftName } = await createSubDaoTally({
        parentGovNftName: parentNftName,
        nftUtxoTxHash: utxoTxHash,
        nftUtxoIndex: Number(utxoIndex),
        subDaoAddress: derivedAddress,
        durationMinutes,
        minQuorum: selectedParentDao.min_quorum,
        minWinningThresholdNum: parentThresholdNum,
        minWinningThresholdDen: parentThresholdDen,
        minProposalDuration: selectedParentDao.min_proposal_duration,
        title: title.trim(),
        description: description.trim(),
      })
      setTxHash(hash)
      setSubDaoNftName(nftName)
      onOpen()
    } catch {
      // Errors already toasted inside createSubDaoTally
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Flex flexDir="column" m="24px 16px" rowGap="1em" sx={{ textAlign: "start" }}>
      <Link to="/sub-daos">
        <Button
          leftIcon={<IoArrowBack />}
          bg={buttonBg}
          _hover={{ bg: buttonHoverBg }}
          color="white"
        >
          Sub-DAOs
        </Button>
      </Link>

      <Flex
        flexDir="column"
        bg={detailBg}
        p={8}
        borderRadius="lg"
        boxShadow="xl"
        rowGap="1em"
        as="form"
        onSubmit={handleSubmit}
      >
        <Box bg={bgColor} p={4} borderRadius="md">
          <b>How sub-DAO creation works</b>
          <ol style={{ marginLeft: "22px", marginTop: "5px" }}>
            <li>
              Submit this proposal to create a tally in the parent DAO. A UTxO
              from your wallet is pre-committed to derive the sub-DAO's unique
              NFT name — keep it unspent until the tally is executed.
            </li>
            <li>Governance token holders vote during the tally's open period.</li>
            <li>
              After the tally closes with quorum, execute it to mint the sub-DAO
              NFT and activate the new governance thread.
            </li>
          </ol>
        </Box>

        <Heading mb={2} color={textColor}>
          Propose New Sub-DAO
        </Heading>

        {/* Parent DAO */}
        <FormControl isInvalid={!!errors.parentNftName} isRequired>
          <FormLabel>Parent DAO</FormLabel>
          {daosLoading ? (
            <Spinner size="sm" />
          ) : (
            <Select
              value={parentNftName}
              onChange={(e) => setParentNftName(e.target.value)}
            >
              <option value="">— select parent DAO —</option>
              {parentDaos.map((d) => {
                const label = d.is_root_dao ? "Root DAO" : "Sub-DAO"
                const nft = `…${d.gov_nft.asset_name.slice(-12)}`
                const quorum = d.min_quorum.toLocaleString()
                const threshold = d.min_winning_threshold
                return (
                  <option key={d.gov_nft.asset_name} value={d.gov_nft.asset_name}>
                    {label} | NFT: {nft} | Quorum: {quorum} | Threshold: {threshold}
                  </option>
                )
              })}
            </Select>
          )}
          <FormErrorMessage>{errors.parentNftName}</FormErrorMessage>
        </FormControl>

        {/* UTxO selection */}
        <FormControl isInvalid={!!errors.selectedUtxo} isRequired>
          <FormLabel>Pre-commit UTxO</FormLabel>
          <FormHelperText mb={2}>
            Pick any UTxO from your wallet. The sub-DAO's NFT name is derived
            from it — do <b>not</b> spend this UTxO until after executing the
            sub-DAO tally.
          </FormHelperText>
          {!isConnected ? (
            <Alert status="warning" borderRadius="md">
              <AlertIcon />
              Connect your wallet to see available UTxOs.
            </Alert>
          ) : utxosLoading ? (
            <Spinner size="sm" />
          ) : utxos.length === 0 ? (
            <Alert status="warning" borderRadius="md">
              <AlertIcon />
              No UTxOs found in your wallet.
            </Alert>
          ) : (
            <Select
              value={selectedUtxo}
              onChange={(e) => setSelectedUtxo(e.target.value)}
              placeholder="— select UTxO —"
            >
              {utxos.map((u) => (
                <option
                  key={`${u.txHash}:${u.outputIndex}`}
                  value={`${u.txHash}:${u.outputIndex}`}
                >
                  {u.txHash.slice(0, 16)}…#{u.outputIndex} ({lovelaceToAda(u.lovelace)} ADA)
                </option>
              ))}
            </Select>
          )}
          <FormErrorMessage>{errors.selectedUtxo}</FormErrorMessage>
        </FormControl>

        {/* Sub-DAO address derivation */}
        <FormControl isInvalid={!!errors.subDaoAddress} isRequired>
          <FormLabel>Sub-DAO Governance Address</FormLabel>
          <FormHelperText mb={2}>
            The new sub-DAO reuses the same on-chain script (payment credential)
            as the parent but gets a distinct address via a different staking
            credential. By default your wallet's stake key is used.
          </FormHelperText>

          <VStack align="stretch" spacing={3}>
            <FormControl>
              <FormLabel fontWeight="normal" fontSize="sm">
                Stake key —{" "}
                <Text as="span" color="gray.500">
                  auto-filled from your wallet. You can replace it with any
                  bech32 stake address (stake_test1… / stake1…) or 56-char hex
                  key hash.
                </Text>
              </FormLabel>
              <Input
                value={stakeKeyInput}
                onChange={(e) => setStakeKeyInput(e.target.value)}
                placeholder={isConnected ? "Loading from wallet…" : "Connect wallet or enter manually"}
                fontFamily="mono"
                fontSize="sm"
              />
            </FormControl>

            {/* Derived address preview */}
            <Box
              p={3}
              bg={previewBg}
              borderRadius="md"
              border="1px solid"
              borderColor={
                derivedAddress
                  ? "green.300"
                  : deriveError
                  ? "red.300"
                  : "gray.300"
              }
            >
              <HStack mb={1} spacing={2}>
                <Text fontSize="xs" fontWeight="semibold" color="gray.500">
                  DERIVED ADDRESS
                </Text>
                {isDerivingAddress && <Spinner size="xs" />}
                {derivedAddress && !isDerivingAddress && (
                  <Tag size="sm" colorScheme="green">
                    <TagLabel>ready</TagLabel>
                  </Tag>
                )}
                {deriveError && !isDerivingAddress && (
                  <Tag size="sm" colorScheme="red">
                    <TagLabel>
                      <WarningIcon mr={1} />
                      error
                    </TagLabel>
                  </Tag>
                )}
              </HStack>

              {!isConnected ? (
                <Text fontSize="sm" color="gray.400">
                  Connect your wallet to derive the address.
                </Text>
              ) : isDerivingAddress ? (
                <Text fontSize="sm" color="gray.400">
                  Deriving…
                </Text>
              ) : deriveError ? (
                <Text fontSize="sm" color="red.400">
                  {deriveError}
                </Text>
              ) : derivedAddress ? (
                <Code
                  fontSize="xs"
                  wordBreak="break-all"
                  bg="transparent"
                  color="green.500"
                >
                  {derivedAddress}
                </Code>
              ) : (
                <Text fontSize="sm" color="gray.400">
                  {stakeKeyInput.trim()
                    ? "Deriving…"
                    : "Enter a stake key above to preview."}
                </Text>
              )}
            </Box>
          </VStack>

          <FormErrorMessage>{errors.subDaoAddress}</FormErrorMessage>
        </FormControl>

        {/* Title */}
        <FormControl isInvalid={!!errors.title} isRequired>
          <FormLabel>Proposal Title</FormLabel>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Create Sub-DAO for …"
            maxLength={100}
          />
          <FormErrorMessage>{errors.title}</FormErrorMessage>
        </FormControl>

        {/* Description */}
        <FormControl isInvalid={!!errors.description} isRequired>
          <FormLabel>Description</FormLabel>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explain the purpose of this sub-DAO..."
            rows={5}
          />
          <FormErrorMessage>{errors.description}</FormErrorMessage>
        </FormControl>


        {/* Governance params (inherited from parent DAO) */}
        <Box>
          <Text fontWeight="semibold" mb={2} color={textColor}>
            Sub-DAO Governance Parameters{" "}
            <Text as="span" fontWeight="normal" color="gray.500">
              (inherited from parent DAO)
            </Text>
          </Text>
          <VStack align="stretch" spacing={2} fontSize="sm" color="gray.500">
            <Text>
              Min Quorum:{" "}
              <Text as="span" color={textColor} fontWeight="semibold">
                {selectedParentDao?.min_quorum.toLocaleString() ?? "—"}
              </Text>
            </Text>
            <Text>
              Min Winning Threshold:{" "}
              <Text as="span" color={textColor} fontWeight="semibold">
                {selectedParentDao?.min_winning_threshold ?? "—"}
              </Text>
            </Text>
            <Text>
              Min Proposal Duration (ms):{" "}
              <Text as="span" color={textColor} fontWeight="semibold">
                {selectedParentDao?.min_proposal_duration ?? "—"}
              </Text>
            </Text>
          </VStack>
        </Box>

        {/* Submit */}
        <Flex mt={2} justify="flex-end">
          {!isConnected ? (
            <ConnectButton longName />
          ) : (
            <Button
              type="submit"
              bgGradient="linear(to-r, teal.500, green.500)"
              color="white"
              _hover={{ bgGradient: "linear(to-r, teal.600, green.600)" }}
              isLoading={isSubmitting}
              isDisabled={isSubmitting || !isConnected || !derivedAddress}
            >
              Submit Sub-DAO Proposal
            </Button>
          )}
        </Flex>
      </Flex>

      {/* Success modal */}
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>
            <Flex align="center">
              <CheckCircleIcon color="green.500" boxSize={6} mr={2} />
              Sub-DAO Proposal Created
            </Flex>
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            <Text mb={3}>
              The proposal to create a new sub-DAO has been submitted and is
              awaiting on-chain confirmation.
            </Text>
            <Text fontWeight="semibold" mb={1}>
              Sub-DAO NFT Name (save this for execution):
            </Text>
            <Code fontSize="xs" wordBreak="break-all" mb={4}>
              {subDaoNftName}
            </Code>
            <Text color="gray.500" fontSize="sm" mb={4}>
              Keep the pre-committed UTxO unspent until you execute the winning
              tally.
            </Text>
            <Flex gap={3} wrap="wrap">
              <Button
                colorScheme="blue"
                onClick={() =>
                  window.open(
                    `https://preprod.cardanoscan.io/transaction/${txHash}`,
                    "_blank",
                  )
                }
              >
                View on Cardanoscan
              </Button>
              <Button variant="outline" onClick={() => navigate("/sub-daos")}>
                Go to Sub-DAOs
              </Button>
            </Flex>
          </ModalBody>
        </ModalContent>
      </Modal>
    </Flex>
  )
}

export default CreateSubDaoProposalPage
