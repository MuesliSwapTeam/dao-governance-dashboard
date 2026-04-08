import { Flex, Button } from "@chakra-ui/react"
import { IoArrowBack } from "react-icons/io5"
import { Link, useSearchParams } from "react-router-dom"
import ProposalForm from "../components/CreateProposal/ProposalForm"
import { useColorModeValue } from "@chakra-ui/react"

const CreateProposalPage = () => {
  const [searchParams] = useSearchParams()
  const daoNftAssetName = searchParams.get("dao") ?? ""
  const backLink = daoNftAssetName
    ? `/proposals?dao=${daoNftAssetName}`
    : `/proposals`

  const buttonBg = useColorModeValue("accent.light", "accent.dark")
  const buttonHoverBg = useColorModeValue(
    "accentPressed.light",
    "accentPressed.dark",
  )
  return (
    <Flex
      flexDir="column"
      m="24px 16px"
      sx={{ textAlign: "start" }}
      rowGap={"1em"}
    >
      <Link to={backLink}>
        <Button
          leftIcon={<IoArrowBack />}
          bg={buttonBg}
          _hover={{ bg: buttonHoverBg }}
          color="white"
        >
          Proposals
        </Button>
      </Link>
      <ProposalForm daoNftAssetName={daoNftAssetName} />
    </Flex>
  )
}

export default CreateProposalPage
