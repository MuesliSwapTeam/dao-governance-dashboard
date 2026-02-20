# **Cardano DAO Governance Dashboard**  

## **Overview**  

The **Cardano DAO Governance Dashboard** provides a seamless and intuitive interface for decentralized autonomous organizations (DAOs) on Cardano to efficiently manage their governance processes. Built as an **open-source** solution, this dashboard integrates with the **MuesliSwap smart contract framework** to enable a fully decentralized and transparent governance experience.  

This repository extends the base DAO governance dashboard with new features funded by the **"Next-Gen DAOs: On-Chain Delegation, Hierarchies & Reputation"** Catalyst project. The base functionality (staking, proposals, treasury, vault) comes from earlier milestones; this branch adds **on-chain delegation** as the first milestone of the new Catalyst initiative.  

## **Problem Statement**  

Many DAOs on Cardano currently operate with **fragmented and inefficient governance mechanisms** that hinder participation and transparency. Moreover, many existing systems are **not fully on-chain**, leading to decreased engagement and effectiveness.  

This project solves these challenges by providing a **user-friendly, open-source dashboard** that facilitates **on-chain governance** with key functionalities such as:  
- **Cardano wallet connection**  
- **Proposal creation & viewing**  
- **Voting mechanisms**  
- **Basic treasury management**  
- **On-chain delegation** (new)  

## **Key Features**  

### ✅ **Milestone 2: Core Feature Implementation** *(base dashboard)*  
This milestone focuses on implementing the essential governance functionalities:  

- **🔗 Cardano Wallet Connection** – Connect to a Cardano wallet (e.g., Nami, Eternl) to interact with governance features.  
- **📜 Proposal Creation** – Users can create and submit proposals for community governance.  
- **👀 Proposal Viewing** – See a list of active proposals along with details such as descriptions and statuses.  
- **🏦 Treasury Management (Basic)** – View DAO treasury balance and create treasury transactions


### ✅ **Milestone 3: Transaction Builder Implementation** *(base dashboard)*  
This milestone focuses on implementing the constructions of the transaction necessary to interact with the DAO Smart Contracts:

- **👀 Staking** – Stake(Lock) und Unstake (Unlock) Governance Tokens and view current staking positions
- **📜 Proposal Voting** – Users can create on-chain proposals and vote for community proposals through on-chain voting
- **👀 Proposal Viewing** – View detailed information on proposals including voting results
- **🏦 Treasury Overview** – View DAO treasury history and value development

### ✅ **Next-Gen DAOs: On-Chain Delegation** *(new Catalyst milestone)*  

This milestone adds **on-chain delegation** of voting power, funded by the Catalyst project **"Next-Gen DAOs: On-Chain Delegation, Hierarchies & Reputation"**:

- **🗳️ Delegate Voting Power** – Delegate governance tokens to a representative who votes on your behalf in DAO proposals
- **📋 Active Delegations** – View and manage all active delegation positions (representative, amount, expiry)
- **✏️ Update Delegation** – Extend or modify existing delegations (amount, representative, duration) after expiry
- **🚫 Revoke Delegation** – Revoke delegations to reclaim voting power
- **📜 Delegation History** – View past delegation actions (create, update, revoke)
- **⏱️ Configurable Duration** – Set delegation periods in minutes, hours, days, or weeks (min 4 minutes, max 52 weeks)

**Delegation Architecture (code):**
- **API**: `delegationApi` (RTK Query) – positions, history, delegate, update, revoke endpoints
- **Models**: `DelegationPosition`, `DelegationHistoryEntry` in `src/api/model/delegation.ts`
- **Cardano logic**: `src/cardano/delegation/base.ts` – create, update, revoke transaction flows
- **Components**: `DelegateModal`, `UpdateDelegationModal`, `RevokeDelegationModal`, `DelegationTable`, `DelegationHistoryTable`
- **Utils**: `addressValidation.ts` (representative address validation), `delegationDuration.ts` (duration units and conversion)
- **Route**: `/delegate` → `DelegationPage`

## **🎯 Catalyst Project: Decentralised Batcher Framework**

The **matchmaker licensing and monitoring functionality** in this dashboard is part of a separate Catalyst-funded project:

### **Project Details**
- **🏷️ Project Name**: [Decentralised Batcher Framework with DAO governance](https://projectcatalyst.io/funds/12/cardano-open-developers/decentralised-batcher-framework-with-dao-governance)
- **🔢 Project ID**: #1200092
- **💰 Total Funding**: ₳145,000
- **📊 Status**: In Progress (Milestone 1/4 Complete)

### **Matchmaker Features**
This Catalyst project enables:
- **🎫 Matchmaker License Management** – DAO-governed licensing system for Cardano batchers
- **📊 Batcher Monitoring** – Real-time performance tracking and compliance monitoring
- **🗳️ License Voting** – Community-driven voting for batcher license approval/revocation
- **📈 Analytics Dashboard** – Comprehensive statistics on batcher performance and profitability

The framework allows DAOs to issue and govern licenses for Cardano batchers, enhancing transparency and community control through smart contracts and automated monitoring systems.

**Learn more**: [Project Catalyst - Decentralised Batcher Framework](https://projectcatalyst.io/funds/12/cardano-open-developers/decentralised-batcher-framework-with-dao-governance)

## **🎯 Catalyst Project: Next-Gen DAOs: On-Chain Delegation, Hierarchies & Reputation**

The **delegation functionality** in this dashboard is part of a separate Catalyst-funded project:

### **Project Details**
- **🏷️ Project Name**: [Next-Gen DAOs: On-Chain Delegation, Hierarchies & Reputation](https://projectcatalyst.io/)
- **📊 Status**: In Progress (Delegation milestone)

### **What This Branch Adds**
This release extends the existing DAO governance dashboard with **on-chain delegation**:

| Area | Added / Changed |
|------|------------------|
| **New Route** | `/delegate` – Delegation page |
| **New API** | `delegationApi` – positions, history, delegate, update, revoke |
| **New Models** | `DelegationPosition`, `DelegationHistoryEntry`, `AttachedAsset` |
| **New Cardano Logic** | `src/cardano/delegation/base.ts` – transaction building for create/update/revoke |
| **New Components** | `DelegateModal`, `UpdateDelegationModal`, `RevokeDelegationModal`, `DelegationTable`, `DelegationHistoryTable` |
| **New Utils** | `addressValidation.ts`, `delegationDuration.ts` |
| **NavBar** | Delegation button added |
| **Store** | `delegationApi` reducer and middleware |

The base dashboard (staking, proposals, treasury, vault, matchmakers) remains unchanged and is built on prior Catalyst work. This branch layers delegation on top of that foundation.

## **Tech Stack**  

The project is built using modern web technologies and Cardano-specific tooling:  

- **Frontend**: React + TypeScript + Vite  
- **Blockchain Integration**: `@emurgo/cardano-serialization-lib`  
- **Backend**: Smart contract-based data retrieval for governance proposals, transaction history, and voting results.  

## **Installation & Setup**  

To run the project locally:  

1. **Clone the repository:**  

2. **Install dependencies:**  
   ```sh
   npm install
   ```

3. **Start the development server:**  
   ```sh
   npm run dev
   ```

4. **Testnet Setup:**  
   - Ensure you have a Cardano-compatible wallet installed (e.g., [Nami](https://namiwallet.io/) or [Eternl](https://eternl.io/)).  
   - Switch your wallet to **Preprod Network** to interact with the testnet version of the DAO governance dashboard.  

## **Demo Website**  

The project is currently deployed on **Cardano Preprod Testnet** and can be accessed at:  

🔗 **[DAO Governance Dashboard (Testnet)](http://preprod.dao.muesliswap.com)**  


## **Contribution & Open Source**  

This project is **open-source**, allowing other DAOs and developers in the **Cardano ecosystem** to adopt and extend the governance dashboard. Contributions are welcome!  

### **How to Contribute**  
- Fork the repository  
- Create a feature branch  
- Submit a pull request  
