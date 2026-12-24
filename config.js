// ============================================================
// CONFIGURATION — UPDATE CONTRACT_ADDRESS AFTER SEPOLIA DEPLOY
// ============================================================
// 1. Deploy contracts/ComplaintRegister.sol to Sepolia using Remix + MetaMask.
// 2. Copy the deployed contract address from Remix ("Deployed Contracts").
// 3. Paste it below between the quotes, replacing the placeholder.
// 4. The ABI below already matches ComplaintRegister.sol. If you ever recompile
//    a modified contract, replace CONTRACT_ABI with the new ABI from Remix.

const SEPOLIA_CHAIN_ID_HEX = "0xaa36a7"; // 11155111 in hexadecimal
const SEPOLIA_CHAIN_ID_DEC = 11155111;

const CONTRACT_ADDRESS = "0xa3A2675e7B73AD4650AFbbC162b1a32b7DE64978";

const CONTRACT_ABI = [
  {
    inputs: [],
    stateMutability: "nonpayable",
    type: "constructor"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "uint256", name: "id", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "closedAt", type: "uint256" }
    ],
    name: "ComplaintClosed",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "uint256", name: "id", type: "uint256" },
      { indexed: true, internalType: "address", name: "student", type: "address" },
      { indexed: false, internalType: "string", name: "category", type: "string" },
      { indexed: false, internalType: "string", name: "blockName", type: "string" },
      { indexed: false, internalType: "uint256", name: "filedAt", type: "uint256" }
    ],
    name: "ComplaintFiled",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "uint256", name: "id", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "timestamp", type: "uint256" }
    ],
    name: "ComplaintReopened",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "uint256", name: "id", type: "uint256" },
      { indexed: false, internalType: "uint256", name: "timestamp", type: "uint256" }
    ],
    name: "ComplaintResolved",
    type: "event"
  },
  {
    anonymous: false,
    inputs: [
      { indexed: true, internalType: "address", name: "student", type: "address" }
    ],
    name: "StudentApproved",
    type: "event"
  },
  {
    inputs: [],
    name: "admin",
    outputs: [{ internalType: "address", name: "", type: "address" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ internalType: "address", name: "_student", type: "address" }],
    name: "approveStudent",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ internalType: "address", name: "", type: "address" }],
    name: "approvedStudents",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ internalType: "uint256", name: "_id", type: "uint256" }],
    name: "closeComplaint",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      { internalType: "string", name: "_category", type: "string" },
      { internalType: "string", name: "_blockName", type: "string" },
      { internalType: "string", name: "_description", type: "string" }
    ],
    name: "fileComplaint",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ internalType: "uint256", name: "_id", type: "uint256" }],
    name: "getComplaint",
    outputs: [
      { internalType: "uint256", name: "id", type: "uint256" },
      { internalType: "address", name: "student", type: "address" },
      { internalType: "string", name: "category", type: "string" },
      { internalType: "string", name: "blockName", type: "string" },
      { internalType: "string", name: "description", type: "string" },
      { internalType: "enum ComplaintRegister.Status", name: "status", type: "uint8" },
      { internalType: "uint256", name: "filedAt", type: "uint256" },
      { internalType: "uint256", name: "closedAt", type: "uint256" }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "getTotalComplaints",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ internalType: "uint256", name: "_id", type: "uint256" }],
    name: "markResolved",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ internalType: "uint256", name: "_id", type: "uint256" }],
    name: "reopenComplaint",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  }
];
