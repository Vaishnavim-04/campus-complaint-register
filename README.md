# Blockchain-Based Tamper-Proof Complaint Register for College Campuses

A simple Distributed Ledger Technology (DLT) mini project that stores college campus complaints permanently on the Ethereum **Sepolia** test network. Because records live on a blockchain smart contract with no delete or edit functions, complaints cannot be silently altered or removed—and only the student who filed a complaint can confirm and close it.

No backend server or database is required.

---

## Features

- **Role-based access control:**
  - **Admin** (the wallet that deploys the contract): approves student wallet addresses and marks complaints as **Resolved**. The admin can **never** close a complaint.
  - **Approved Student:** files complaints, and can **Confirm & Close** or **Reopen** their own resolved complaints.
  - **Not Approved:** can view public complaints, but cannot file or change anything.
- **Tamper-proof design:** No delete or edit functions exist in the smart contract. Core complaint details and filing timestamps are permanent once submitted.
- **Privacy-conscious:** No names, roll numbers, phone numbers, or room numbers are collected—only the student's wallet address, category, hostel/college block, and issue description.
- **Full audit trail:** Every state-changing action emits a Solidity event, and each complaint stores `filedAt` and `closedAt` timestamps.
- **Simple web interface:** Plain HTML, CSS, JavaScript, and **ethers.js v6** (from CDN). Displays roles, Sepolia network checks, loading indicators, plain-word error messages, and days pending.

---

## Complaint Status Lifecycle

```mermaid
flowchart LR
    Open["0: Open"] -->|"Admin: markResolved"| Resolved["1: Resolved"]
    Resolved -->|"Filing Student: closeComplaint"| Closed["2: Closed"]
    Resolved -->|"Filing Student: reopenComplaint"| Reopened["3: Reopened"]
    Reopened -->|"Admin: markResolved"| Resolved
```

| Value | Status     | Who can transition next                     |
| :---: | :--------- | :------------------------------------------ |
| `0`   | `Open`     | Admin can mark it `Resolved`                |
| `1`   | `Resolved` | Filing student can `Close` or `Reopen` it   |
| `2`   | `Closed`   | Final state (no further changes allowed)    |
| `3`   | `Reopened` | Admin can mark it `Resolved` again          |

---

## Tech Stack

- **Smart Contract:** Solidity `^0.8.20` (no external libraries)
- **IDE & Deployment:** Remix IDE + MetaMask
- **Blockchain Network:** Ethereum Sepolia Testnet
- **Frontend:** HTML, CSS, Vanilla JavaScript, ethers.js v6 (jsDelivr CDN)
- **Backend / Database:** None (100% on-chain)

---

## Project Structure

```text
DLT/
├── contracts/
│   └── ComplaintRegister.sol   # Tamper-proof Solidity smart contract
├── web/
│   ├── index.html              # Web page layout
│   ├── style.css               # Styling and responsive layout
│   ├── config.js               # Sepolia chain ID, contract address, and ABI
│   └── app.js                  # MetaMask & ethers.js v6 frontend logic
└── README.md                   # Project documentation
```

---

## Prerequisites

1. A browser with the **[MetaMask](https://metamask.io/)** extension installed.
2. Two MetaMask accounts for testing/demo:
   - **Account 1 (Admin):** deploys the contract.
   - **Account 2 (Student):** approved by the admin to file complaints.
3. A small amount of free **Sepolia test ETH** in both accounts (for gas fees).
4. One of the following to run a local web server:
   - **Python 3**, or
   - **VS Code** with the **Live Server** extension, or
   - **Node.js**

---

## How to Run

### 1. Deploy the Smart Contract (Remix IDE)

1. Open [Remix IDE](https://remix.ethereum.org/).
2. Create `contracts/ComplaintRegister.sol` and paste the contents of [ComplaintRegister.sol](contracts/ComplaintRegister.sol).
3. Go to **Solidity Compiler**, choose version **`0.8.20`** (or newer `0.8.x`), and click **Compile ComplaintRegister.sol**.
4. Go to **Deploy & Run Transactions**:
   - Set **Environment** to **Injected Provider - MetaMask**.
   - Make sure MetaMask is on **Sepolia** and **Account 1 (Admin)** is selected.
   - Click **Deploy** and confirm the transaction in MetaMask.
5. Copy the deployed contract address from the **Deployed Contracts** section in Remix.

### 2. Configure the Web App

1. Open [config.js](web/config.js).
2. Paste your deployed contract address into `CONTRACT_ADDRESS` (replacing the placeholder text).
3. `CONTRACT_ABI` already matches `ComplaintRegister.sol`. Only replace it if you modify and recompile the contract.

### 3. Start a Local Web Server

> **Important:** Do **not** double-click `web/index.html` directly. MetaMask often does not inject into `file://` URLs. Serve the `web/` folder over `http://localhost` instead.

- **Option A — Python:**
  ```powershell
  cd web
  python -m http.server 5500
  ```
  Open `http://localhost:5500` in your browser.

- **Option B — VS Code Live Server:**
  Right-click `web/index.html` and click **Open with Live Server**.

- **Option C — Node.js:**
  ```powershell
  cd web
  npx serve .
  ```
  Open the `http://localhost:...` URL shown in the terminal.

### 4. Use & Demo the App

1. Click **Connect MetaMask** (if not on Sepolia, click **Switch to Sepolia**).
2. **As Admin (Account 1):**
   - Paste Account 2's address into **Admin Panel → Approve Student** and confirm in MetaMask.
3. **As Approved Student (Account 2):**
   - Switch accounts in MetaMask (the page reloads automatically).
   - Fill out **File a Complaint** (without personal details) and submit.
4. **Resolve the Complaint (Account 1):**
   - Switch back to Account 1 and click **Mark Resolved** on the complaint card.
5. **Reopen or Confirm & Close (Account 2):**
   - Switch back to Account 2 and click **Reopen** (sends it back to Admin) or **Confirm & Close** (permanently closes it and records `closedAt`).

---

## Smart Contract Reference

### Functions

| Function | Access | Description |
| :--- | :--- | :--- |
| `admin()` | Public (view) | Returns the admin wallet address |
| `approvedStudents(address)` | Public (view) | Returns `true` if a wallet is approved |
| `approveStudent(_student)` | Admin only | Approves a student wallet address |
| `fileComplaint(_category, _blockName, _description)` | Approved student | Records a new complaint and returns its ID |
| `markResolved(_id)` | Admin only | Moves an `Open` or `Reopened` complaint to `Resolved` |
| `closeComplaint(_id)` | Filing student only | Moves a `Resolved` complaint to `Closed` and saves `closedAt` |
| `reopenComplaint(_id)` | Filing student only | Moves a `Resolved` complaint to `Reopened` |
| `getTotalComplaints()` | Public (view) | Returns total number of complaints filed |
| `getComplaint(_id)` | Public (view) | Returns all details of complaint `#_id` |

### Events

- `StudentApproved(address indexed student)`
- `ComplaintFiled(uint256 indexed id, address indexed student, string category, string blockName, uint256 filedAt)`
- `ComplaintResolved(uint256 indexed id, uint256 timestamp)`
- `ComplaintClosed(uint256 indexed id, uint256 closedAt)`
- `ComplaintReopened(uint256 indexed id, uint256 timestamp)`

---

## Privacy & Security Notes

- **Public blockchain:** Everything submitted to the smart contract is permanently visible to anyone on Sepolia. **Do not enter names, phone numbers, email addresses, roll numbers, or room numbers.**
- **XSS safety:** The frontend renders all contract and user-entered text using `textContent` (never `innerHTML`).
- **Immutability:** There is no way to delete or edit a filed complaint.
- **Educational use:** This mini project is designed for demonstration on the Sepolia **test network**, not with real funds or production personal data.

---

## Troubleshooting

- **MetaMask not detected:** Install the MetaMask extension and open the app via `http://localhost` (not `file://`).
- **"Contract address not set" banner:** Update `CONTRACT_ADDRESS` in `web/config.js` with your deployed `0x...` address from Remix.
- **"Wrong network" banner:** Click **Switch to Sepolia** in the warning banner (or switch manually inside MetaMask).
- **Insufficient funds error:** Request free Sepolia test ETH from a Sepolia faucet for the wallet sending the transaction.
