# LandTrust

A blockchain-powered platform for secure land registry and community-driven urban planning, enabling transparent property ownership, fraud-proof transfers, and democratic decision-making in urban development — all on-chain.

---

## Overview

LandTrust addresses real-world issues in urban planning and land registry, such as fraudulent titles, disputed ownership, inefficient permitting processes, and lack of community input. By leveraging blockchain, it provides immutable property records, automated transfers, and DAO-based governance for zoning and development proposals. This empowers landowners, communities, and governments to collaborate transparently, reducing disputes (which affect 30% of global land titles) and streamlining urban growth in regions with weak centralized systems.

LandTrust consists of four main smart contracts that together form a decentralized, transparent, and efficient ecosystem for land management and urban planning:

1. **Land Title NFT Contract** – Issues and manages property titles as non-fungible tokens (NFTs).
2. **Property Transfer Contract** – Automates secure transfers of property ownership with built-in verifications.
3. **Governance DAO Contract** – Enables community voting on urban planning proposals and zoning changes.
4. **Zoning Permit Contract** – Handles automated issuance and enforcement of zoning permits based on predefined rules.

---

## Features

- **Immutable land titles** tokenized as NFTs for fraud prevention  
- **Automated property transfers** with smart contract escrow and compliance checks  
- **DAO governance** for community-driven urban planning decisions  
- **Rule-based zoning permits** that integrate with on-chain data for quick approvals  
- **Transparent audit trails** for all transactions and votes  
- **Integration hooks** for off-chain data (e.g., surveys or government APIs) via oracles  
- **Fractional ownership support** for shared properties or developments  
- **Dispute resolution mechanisms** tied to DAO votes  

---

## Smart Contracts

### Land Title NFT Contract
- Mint property titles as NFTs with metadata including location, boundaries, and ownership history
- Update NFT metadata for improvements or subdivisions (with owner consent)
- Enforce uniqueness and prevent double-issuance through on-chain verification

### Property Transfer Contract
- Automate transfers via escrow: Lock NFTs during sale, release upon payment and compliance
- Integrate checks for liens, taxes, or zoning compliance before finalizing
- Handle royalties or fees (e.g., transfer taxes) automatically distributed to stakeholders

### Governance DAO Contract
- Token-weighted voting for proposals on zoning changes, infrastructure projects, or land use policies
- On-chain proposal submission, quorum requirements, and automated execution of approved decisions
- Community token staking for governance power and rewards

### Zoning Permit Contract
- Issue permits as soulbound tokens or temporary NFTs based on smart contract rules (e.g., land type, proposal compliance)
- Automate renewals or revocations tied to DAO votes or external data
- Track permit history and enforce restrictions on property actions

---

## Installation

1. Install [Clarinet CLI](https://docs.hiro.so/clarinet/getting-started)
2. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/landtrust.git
   ```
3. Run tests:
    ```bash
    npm test
    ```
4. Deploy contracts:
    ```bash
    clarinet deploy
    ```

## Usage

Each smart contract operates independently but integrates with others for a complete urban planning and land registry experience. For example, a property transfer might query the Zoning Permit Contract for compliance before executing. Refer to individual contract documentation for function calls, parameters, and usage examples.

## License

MIT License

