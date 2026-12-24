// Exact enum mapping from contracts/ComplaintRegister.sol:
// 0 = Open, 1 = Resolved, 2 = Closed, 3 = Reopened
const STATUS = {
  OPEN: 0,
  RESOLVED: 1,
  CLOSED: 2,
  REOPENED: 3
};

const STATUS_LABELS = {
  [STATUS.OPEN]: "Open",
  [STATUS.RESOLVED]: "Resolved",
  [STATUS.CLOSED]: "Closed",
  [STATUS.REOPENED]: "Reopened"
};

const STATUS_CLASSES = {
  [STATUS.OPEN]: "status-open",
  [STATUS.RESOLVED]: "status-resolved",
  [STATUS.CLOSED]: "status-closed",
  [STATUS.REOPENED]: "status-reopened"
};

// App state
let provider = null;
let signer = null;
let contract = null;
let currentAccount = null;
let adminAddress = null;
let currentRole = null; // "admin" | "student" | "unapproved"
let isBusy = false;

// DOM references
const connectBtn = document.getElementById("connectBtn");
const walletInfo = document.getElementById("walletInfo");
const accountAddressEl = document.getElementById("accountAddress");
const roleBadge = document.getElementById("roleBadge");

const noMetaMaskBanner = document.getElementById("noMetaMaskBanner");
const networkBanner = document.getElementById("networkBanner");
const networkMessage = document.getElementById("networkMessage");
const switchNetworkBtn = document.getElementById("switchNetworkBtn");
const configBanner = document.getElementById("configBanner");

const statusBanner = document.getElementById("statusBanner");
const statusSpinner = document.getElementById("statusSpinner");
const statusText = document.getElementById("statusText");
const dismissStatusBtn = document.getElementById("dismissStatusBtn");

const connectPrompt = document.getElementById("connectPrompt");
const adminSection = document.getElementById("adminSection");
const studentSection = document.getElementById("studentSection");
const notApprovedSection = document.getElementById("notApprovedSection");
const complaintsSection = document.getElementById("complaintsSection");

const approveForm = document.getElementById("approveForm");
const studentAddressInput = document.getElementById("studentAddressInput");
const approveBtn = document.getElementById("approveBtn");

const complaintForm = document.getElementById("complaintForm");
const categoryInput = document.getElementById("categoryInput");
const blockNameInput = document.getElementById("blockNameInput");
const descriptionInput = document.getElementById("descriptionInput");
const fileComplaintBtn = document.getElementById("fileComplaintBtn");

const refreshBtn = document.getElementById("refreshBtn");
const totalCountEl = document.getElementById("totalCount");
const complaintsListEl = document.getElementById("complaintsList");

// ---------- UI Helpers ----------

function showStatus(message, type = "info", loading = false) {
  statusBanner.className = `banner banner-${type}`;
  statusText.textContent = message;
  statusSpinner.classList.toggle("hidden", !loading);
  dismissStatusBtn.classList.toggle("hidden", loading);
}

function hideStatus() {
  statusBanner.classList.add("hidden");
  statusSpinner.classList.add("hidden");
  statusText.textContent = "";
}

function setBusy(busy) {
  isBusy = busy;
  const buttons = document.querySelectorAll("button");
  buttons.forEach((btn) => {
    if (btn !== dismissStatusBtn) {
      btn.disabled = busy;
    }
  });
}

function shortAddress(addr) {
  if (!addr || addr.length < 10) return addr || "";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function formatDate(unixSeconds) {
  const num = Number(unixSeconds);
  if (!num) return "—";
  return new Date(num * 1000).toLocaleString();
}

function formatDaysPending(filedAt, closedAt, statusNum) {
  const startMs = Number(filedAt) * 1000;
  const endMs = statusNum === STATUS.CLOSED && Number(closedAt) > 0
    ? Number(closedAt) * 1000
    : Date.now();
  const days = Math.max(0, Math.floor((endMs - startMs) / (1000 * 60 * 60 * 24)));
  const unit = days === 1 ? "day" : "days";

  if (statusNum === STATUS.CLOSED) {
    return `Closed in ${days} ${unit}`;
  }
  return `${days} ${unit} pending`;
}

// Convert technical ethers / MetaMask / Solidity errors into plain words
function formatError(err) {
  if (!err) return "Something went wrong. Please try again.";

  if (err.code === "ACTION_REJECTED" || err.code === 4001) {
    return "You cancelled the request in MetaMask.";
  }

  if (err.code === "INSUFFICIENT_FUNDS") {
    return "Your wallet does not have enough Sepolia ETH to pay for transaction fees.";
  }

  if (err.code === "INVALID_ARGUMENT") {
    return "Please check your input. Make sure wallet addresses are valid.";
  }

  const rawReason =
    err.reason ||
    err.revert?.args?.[0] ||
    err.info?.error?.message ||
    err.shortMessage ||
    err.message ||
    "";

  const knownMessages = {
    "Only admin can perform this action":
      "Only the admin wallet can perform this action.",
    "Not an approved student":
      "Your wallet is not approved by the admin to file complaints.",
    "Complaint does not exist":
      "That complaint ID does not exist on the contract.",
    "Invalid address":
      "Please enter a valid student wallet address (not the zero address).",
    "Admin cannot be approved as a student":
      "The admin wallet cannot be approved as a student.",
    "Student already approved":
      "This student wallet is already approved.",
    "Category is required":
      "Please select a category.",
    "Block name is required":
      "Please enter a hostel or college block.",
    "Description is required":
      "Please enter a description of the issue.",
    "Only Open or Reopened complaints can be resolved":
      "Only Open or Reopened complaints can be marked as Resolved.",
    "Admin cannot close a complaint":
      "The admin can never close a complaint. Only the student who filed it can.",
    "Only the filing student can close this complaint":
      "Only the student who filed this complaint can close it.",
    "Complaint must be Resolved before closing":
      "A complaint must be marked Resolved by the admin before it can be closed.",
    "Only the filing student can reopen this complaint":
      "Only the student who filed this complaint can reopen it.",
    "Complaint must be Resolved before reopening":
      "Only a Resolved complaint can be reopened."
  };

  for (const [key, friendly] of Object.entries(knownMessages)) {
    if (rawReason.includes(key)) {
      return friendly;
    }
  }

  if (rawReason.toLowerCase().includes("user rejected")) {
    return "You cancelled the request in MetaMask.";
  }

  if (rawReason.toLowerCase().includes("missing revert data") || rawReason.toLowerCase().includes("could not decode")) {
    return "Could not read the contract. Double-check that CONTRACT_ADDRESS in web/config.js is deployed on Sepolia.";
  }

  return "The transaction or request failed. Please check MetaMask and try again.";
}

function isContractConfigured() {
  return (
    typeof CONTRACT_ADDRESS === "string" &&
    CONTRACT_ADDRESS.startsWith("0x") &&
    !CONTRACT_ADDRESS.includes("PASTE_") &&
    ethers.isAddress(CONTRACT_ADDRESS)
  );
}

// ---------- Wallet & Network ----------

async function ensureSepolia() {
  const network = await provider.getNetwork();
  const chainId = Number(network.chainId);

  if (chainId === SEPOLIA_CHAIN_ID_DEC) {
    networkBanner.classList.add("hidden");
    return true;
  }

  networkMessage.textContent =
    `You are connected to network ID ${chainId}. Please switch MetaMask to Sepolia (${SEPOLIA_CHAIN_ID_DEC}).`;
  networkBanner.classList.remove("hidden");
  return false;
}

async function switchToSepolia() {
  if (!window.ethereum) return;
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }]
    });
  } catch (err) {
    // Error 4902 means Sepolia is not yet added to MetaMask
    if (err.code === 4902) {
      try {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: SEPOLIA_CHAIN_ID_HEX,
              chainName: "Sepolia test network",
              nativeCurrency: { name: "SepoliaETH", symbol: "ETH", decimals: 18 },
              rpcUrls: ["https://rpc.sepolia.org"],
              blockExplorerUrls: ["https://sepolia.etherscan.io"]
            }
          ]
        });
      } catch (addErr) {
        showStatus(formatError(addErr), "error");
      }
    } else {
      showStatus(formatError(err), "error");
    }
  }
}

async function connectWallet(requestAccess = true) {
  if (!window.ethereum) {
    noMetaMaskBanner.classList.remove("hidden");
    connectBtn.disabled = true;
    return;
  }

  try {
    provider = new ethers.BrowserProvider(window.ethereum);
    const method = requestAccess ? "eth_requestAccounts" : "eth_accounts";
    const accounts = await window.ethereum.request({ method });

    if (!accounts || accounts.length === 0) {
      return;
    }

    currentAccount = ethers.getAddress(accounts[0]);
    connectPrompt.classList.add("hidden");
    connectBtn.classList.add("hidden");
    walletInfo.classList.remove("hidden");
    accountAddressEl.textContent = shortAddress(currentAccount);
    accountAddressEl.title = currentAccount;

    const onSepolia = await ensureSepolia();
    if (!onSepolia) {
      roleBadge.textContent = "Wrong Network";
      roleBadge.className = "badge badge-unapproved";
      return;
    }

    if (!isContractConfigured()) {
      configBanner.classList.remove("hidden");
      roleBadge.textContent = "Setup Needed";
      roleBadge.className = "badge badge-unapproved";
      return;
    }
    configBanner.classList.add("hidden");

    signer = await provider.getSigner();
    contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

    await loadRoleAndComplaints();
  } catch (err) {
    showStatus(formatError(err), "error");
  }
}

async function loadRoleAndComplaints() {
  try {
    adminAddress = ethers.getAddress(await contract.admin());
    const isAdmin = currentAccount.toLowerCase() === adminAddress.toLowerCase();
    const isApproved = isAdmin
      ? false
      : await contract.approvedStudents(currentAccount);

    if (isAdmin) {
      currentRole = "admin";
      roleBadge.textContent = "Admin";
      roleBadge.className = "badge badge-admin";
      adminSection.classList.remove("hidden");
      studentSection.classList.add("hidden");
      notApprovedSection.classList.add("hidden");
    } else if (isApproved) {
      currentRole = "student";
      roleBadge.textContent = "Approved Student";
      roleBadge.className = "badge badge-student";
      adminSection.classList.add("hidden");
      studentSection.classList.remove("hidden");
      notApprovedSection.classList.add("hidden");
    } else {
      currentRole = "unapproved";
      roleBadge.textContent = "Not Approved";
      roleBadge.className = "badge badge-unapproved";
      adminSection.classList.add("hidden");
      studentSection.classList.add("hidden");
      notApprovedSection.classList.remove("hidden");
    }

    complaintsSection.classList.remove("hidden");
    await loadComplaints();
  } catch (err) {
    showStatus(formatError(err), "error");
  }
}

// ---------- Complaints Rendering (textContent only, no innerHTML) ----------

async function loadComplaints() {
  try {
    const total = Number(await contract.getTotalComplaints());
    totalCountEl.textContent = String(total);

    complaintsListEl.textContent = "";

    if (total === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-list";
      empty.textContent = "No complaints have been filed yet.";
      complaintsListEl.appendChild(empty);
      return true;
    }

    // Fetch newest first so newly filed complaints appear at the top
    const ids = [];
    for (let i = total; i >= 1; i--) {
      ids.push(i);
    }

    const results = await Promise.all(ids.map((id) => contract.getComplaint(id)));
    results.forEach((item) => {
      complaintsListEl.appendChild(buildComplaintCard(item));
    });
    return true;
  } catch (err) {
    showStatus(formatError(err), "error");
    return false;
  }
}

function buildComplaintCard(item) {
  const id = Number(item.id);
  const studentAddr = item.student;
  const category = item.category;
  const blockName = item.blockName;
  const description = item.description;
  const statusNum = Number(item.status);
  const filedAt = item.filedAt;
  const closedAt = item.closedAt;

  const card = document.createElement("article");
  card.className = "complaint-item";

  // Top row: ID, category, block, status pill
  const top = document.createElement("div");
  top.className = "complaint-top";

  const idGroup = document.createElement("div");
  idGroup.className = "complaint-id-group";

  const idEl = document.createElement("span");
  idEl.className = "complaint-id";
  idEl.textContent = `Complaint #${id}`;
  idGroup.appendChild(idEl);

  const catEl = document.createElement("span");
  catEl.className = "complaint-tag";
  catEl.textContent = category;
  idGroup.appendChild(catEl);

  const blockEl = document.createElement("span");
  blockEl.className = "complaint-tag";
  blockEl.textContent = blockName;
  idGroup.appendChild(blockEl);

  const statusPill = document.createElement("span");
  statusPill.className = `status-pill ${STATUS_CLASSES[statusNum] || ""}`;
  statusPill.textContent = STATUS_LABELS[statusNum] || "Unknown";

  top.appendChild(idGroup);
  top.appendChild(statusPill);
  card.appendChild(top);

  // Description (user text safely inserted via textContent)
  const descEl = document.createElement("p");
  descEl.className = "complaint-description";
  descEl.textContent = description;
  card.appendChild(descEl);

  // Metadata row
  const meta = document.createElement("div");
  meta.className = "complaint-meta";

  const filedEl = document.createElement("span");
  filedEl.textContent = `Filed: ${formatDate(filedAt)}`;
  meta.appendChild(filedEl);

  const pendingEl = document.createElement("span");
  pendingEl.textContent = formatDaysPending(filedAt, closedAt, statusNum);
  meta.appendChild(pendingEl);

  if (statusNum === STATUS.CLOSED && Number(closedAt) > 0) {
    const closedEl = document.createElement("span");
    closedEl.textContent = `Closed: ${formatDate(closedAt)}`;
    meta.appendChild(closedEl);
  }

  const studentEl = document.createElement("span");
  studentEl.className = "mono";
  studentEl.textContent = `By: ${shortAddress(studentAddr)}`;
  studentEl.title = studentAddr;
  meta.appendChild(studentEl);

  card.appendChild(meta);

  // Action buttons — rendered ONLY when the contract allows the action
  const isOwner = currentAccount.toLowerCase() === studentAddr.toLowerCase();
  const canAdminResolve =
    currentRole === "admin" &&
    (statusNum === STATUS.OPEN || statusNum === STATUS.REOPENED);
  const canStudentConfirmOrReopen =
    currentRole === "student" && isOwner && statusNum === STATUS.RESOLVED;

  if (canAdminResolve || canStudentConfirmOrReopen) {
    const actions = document.createElement("div");
    actions.className = "complaint-actions";

    if (canAdminResolve) {
      const resolveBtn = document.createElement("button");
      resolveBtn.type = "button";
      resolveBtn.className = "btn btn-primary btn-sm";
      resolveBtn.textContent = "Mark Resolved";
      resolveBtn.disabled = isBusy;
      resolveBtn.addEventListener("click", () => handleMarkResolved(id));
      actions.appendChild(resolveBtn);
    }

    if (canStudentConfirmOrReopen) {
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "btn btn-success btn-sm";
      closeBtn.textContent = "Confirm & Close";
      closeBtn.disabled = isBusy;
      closeBtn.addEventListener("click", () => handleCloseComplaint(id));
      actions.appendChild(closeBtn);

      const reopenBtn = document.createElement("button");
      reopenBtn.type = "button";
      reopenBtn.className = "btn btn-danger btn-sm";
      reopenBtn.textContent = "Reopen";
      reopenBtn.disabled = isBusy;
      reopenBtn.addEventListener("click", () => handleReopenComplaint(id));
      actions.appendChild(reopenBtn);
    }

    card.appendChild(actions);
  }

  return card;
}

// ---------- Transaction Wrapper ----------

async function runTransaction(pendingMsg, successMsg, txPromiseFn) {
  if (isBusy || !contract) return false;
  setBusy(true);
  showStatus("Please confirm the transaction in MetaMask...", "info", true);

  try {
    const tx = await txPromiseFn();
    showStatus(pendingMsg, "info", true);
    await tx.wait();
    showStatus(successMsg, "success", false);
    await loadComplaints();
    return true;
  } catch (err) {
    showStatus(formatError(err), "error", false);
    return false;
  } finally {
    setBusy(false);
  }
}

// ---------- Action Handlers ----------

async function handleApproveStudent(event) {
  event.preventDefault();
  const rawAddr = studentAddressInput.value.trim();

  if (!ethers.isAddress(rawAddr)) {
    showStatus("Please enter a valid Ethereum wallet address.", "error");
    return;
  }

  const ok = await runTransaction(
    "Approving student on Sepolia... Please wait for confirmation.",
    `Student wallet ${shortAddress(rawAddr)} approved successfully.`,
    () => contract.approveStudent(rawAddr)
  );

  if (ok) {
    studentAddressInput.value = "";
  }
}

async function handleFileComplaint(event) {
  event.preventDefault();
  const category = categoryInput.value.trim();
  const blockName = blockNameInput.value.trim();
  const description = descriptionInput.value.trim();

  if (!category || !blockName || !description) {
    showStatus("Please fill in category, hostel/college block, and description.", "error");
    return;
  }

  const ok = await runTransaction(
    "Submitting complaint to Sepolia... Please wait for confirmation.",
    "Complaint recorded permanently on the blockchain.",
    () => contract.fileComplaint(category, blockName, description)
  );

  if (ok) {
    complaintForm.reset();
  }
}

async function handleMarkResolved(id) {
  await runTransaction(
    `Marking Complaint #${id} as Resolved... Please wait for confirmation.`,
    `Complaint #${id} has been marked as Resolved.`,
    () => contract.markResolved(id)
  );
}

async function handleCloseComplaint(id) {
  await runTransaction(
    `Closing Complaint #${id}... Please wait for confirmation.`,
    `Complaint #${id} confirmed and closed.`,
    () => contract.closeComplaint(id)
  );
}

async function handleReopenComplaint(id) {
  await runTransaction(
    `Reopening Complaint #${id}... Please wait for confirmation.`,
    `Complaint #${id} has been reopened.`,
    () => contract.reopenComplaint(id)
  );
}

// ---------- Event Listeners & Init ----------

connectBtn.addEventListener("click", () => connectWallet(true));
switchNetworkBtn.addEventListener("click", switchToSepolia);
dismissStatusBtn.addEventListener("click", hideStatus);
approveForm.addEventListener("submit", handleApproveStudent);
complaintForm.addEventListener("submit", handleFileComplaint);
refreshBtn.addEventListener("click", async () => {
  showStatus("Refreshing complaints from Sepolia...", "info", true);
  const ok = await loadComplaints();
  if (ok) hideStatus();
});

if (window.ethereum) {
  // Reload page automatically when user switches MetaMask account or network
  window.ethereum.on("accountsChanged", () => window.location.reload());
  window.ethereum.on("chainChanged", () => window.location.reload());

  // Reconnect silently if the site was already connected before reload
  connectWallet(false);
} else {
  noMetaMaskBanner.classList.remove("hidden");
  connectBtn.disabled = true;
}
