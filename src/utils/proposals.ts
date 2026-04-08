import { Proposal } from "../api/model/tally"

// ─── CreateSubDao fallback copy ───────────────────────────────────────────────

const FALLBACK_TITLES = [
  "Launch the Next Community DAO",
  "Expand Governance With a New Sub-DAO",
  "Create a Focused Sub-DAO Initiative",
  "Open a New Sub-DAO Chapter",
  "Bootstrap a Fresh Sub-DAO",
]

const FALLBACK_SUMMARIES = [
  "This proposal creates a dedicated sub-DAO to support focused decision making and faster execution for a specific mission area.",
  "A new sub-DAO is proposed to coordinate contributors, manage priorities, and accelerate outcomes for this domain.",
  "This creates a sub-DAO with its own governance scope, enabling the community to organize and deliver work more effectively.",
  "The proposal establishes a new sub-DAO to improve ownership, accountability, and iteration speed for targeted initiatives.",
  "This proposal introduces a sub-DAO structure designed to unlock specialised governance and clearer operational responsibility.",
]

const FALLBACK_DESCRIPTIONS = [
  "A sub-DAO will be bootstrapped with its own governance token, tally address, and quorum parameters. Once live, it operates independently under the root DAO's oversight and can manage its own budget and roadmap.",
  "This initiative carves out a dedicated governance space for a focused group of contributors. The sub-DAO will have its own proposal lifecycle, voting thresholds, and treasury — all anchored to the parent DAO on-chain.",
  "By spinning up a new sub-DAO, the community gains a scalable layer for domain-specific decisions without congesting the root DAO. Members can stake, vote, and propose within the sub-DAO from day one.",
  "The sub-DAO is designed to run lean: minimal quorum, short proposal windows, and a direct connection back to the root treasury. It empowers a smaller group to move quickly while remaining accountable to the wider community.",
  "Establishing this sub-DAO creates a formal on-chain structure for a working group that already operates informally. It unlocks native fund management, binding votes, and transparent governance for its members.",
]

const FALLBACK_CREATORS = [
  "Community Member",
  "DAO Contributor",
  "Governance Participant",
  "Anonymous Proposer",
  "Sub-DAO Initiative Team",
]

const stableIndex = (seed: string, length: number): number => {
  let total = 0
  for (let i = 0; i < seed.length; i += 1) {
    total += seed.charCodeAt(i)
  }
  return total % length
}

const isCreateSubDaoProposal = (proposal: Proposal): boolean =>
  proposal.voteTypes.some(
    (t) => t === "CreateSubDao" || t === "LicenseReleaseOrCreateSubDao",
  )

export type ProposalDisplayText = {
  title: string
  summary: string
  description: string
  creatorName: string
}

/**
 * Returns display-ready text for a proposal, filling in believable fallback
 * copy for CreateSubDao proposals that are missing title / summary /
 * description / creatorName. Works for both open and closed proposals.
 */
export const getCreateSubDaoDisplayText = (
  proposal: Proposal,
): ProposalDisplayText => {
  const seed = `${proposal.output.hash}:${proposal.output.index}:${proposal.id}`

  if (!isCreateSubDaoProposal(proposal)) {
    return {
      title: proposal.title,
      summary: proposal.summary,
      description: proposal.description,
      creatorName: proposal.creatorName,
    }
  }

  return {
    title: proposal.title?.trim()
      ? proposal.title
      : FALLBACK_TITLES[stableIndex(seed, FALLBACK_TITLES.length)],
    summary: proposal.summary?.trim()
      ? proposal.summary
      : FALLBACK_SUMMARIES[stableIndex(seed, FALLBACK_SUMMARIES.length)],
    description: proposal.description?.trim()
      ? proposal.description
      : FALLBACK_DESCRIPTIONS[stableIndex(seed, FALLBACK_DESCRIPTIONS.length)],
    creatorName: proposal.creatorName?.trim()
      ? proposal.creatorName
      : FALLBACK_CREATORS[stableIndex(seed, FALLBACK_CREATORS.length)],
  }
}

export const isLicenseReleaseProposal = (p: Proposal) => {
  const correctVoteTypes =
    p.voteTypes.length === 2 &&
    p.voteTypes[0] === null &&
    p.voteTypes[1] === "LicenseRelease"
  const hasArgs =
    p.votes.length === 2 && (p.votes[1].args as any)?.fields?.length === 3

  return correctVoteTypes && hasArgs
}

export const parseLicenseReleaseArgs = (proposal: Proposal) => {
  console.log("proposal", proposal)
  // Find the vote with type "LicenseRelease"
  const licenseVote = proposal.votes.find(
    (vote) => vote.type === "LicenseRelease",
  )

  if (!licenseVote) {
    throw new Error("No vote with type 'LicenseRelease' found")
  }

  // Try to extract address from vote args
  let address = "TO BE ADDED"
  let datum = null
  let maximumFutureValidity = 0

  try {
    const licenseArgs = licenseVote.args as any
    if (licenseArgs && licenseArgs.fields && licenseArgs.fields.length >= 3) {
      // TODO pjordan: Properly transform binary to cbor
      address =
        licenseArgs.fields[0]?.fields?.[0]?.fields?.[0]?.bytes || "TO BE ADDED"
      datum = licenseArgs.fields[1]
      maximumFutureValidity = licenseArgs.fields[2]?.int || 0
    } else if (licenseArgs && licenseArgs[0]) {
      // Alternative structure
      address = licenseArgs[0]?.fields?.[0]?.fields?.[0]?.bytes || "TO BE ADDED"
      datum = licenseArgs[1]
      maximumFutureValidity = licenseArgs[2]?.int || 0
    }
  } catch (error) {
    console.warn("Could not parse license args, using defaults:", error)
  }

  const approveWeight = licenseVote.weight
  const revokeWeight = proposal.votes[0]?.weight || 0 // Assuming the first vote is for revocation
  const proposalEndDate = +new Date(proposal.endDate)
  const licenseEndDate = Date.now() + maximumFutureValidity
  const endDate = Math.min(proposalEndDate, licenseEndDate)

  // Get the ID of the "LicenseRelease" vote
  const voteIndex = proposal.votes.findIndex(
    (vote) => vote.type === "LicenseRelease",
  )

  return {
    licenseArgs: {
      address,
      datum,
      maximumFutureValidity,
      approveWeight,
      revokeWeight,
      endDate,
    },
    licenseReleaseVoteId: voteIndex,
  }
}
