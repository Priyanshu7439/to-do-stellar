// Soroban Dapp Architecture - Vanilla JS

const CONTRACT_ID = "CC_PLACEHOLDER_ID";
const RPC_URL = "https://soroban-testnet.stellar.org";

// --- Mock Fallback for Local UI Demonstration ---
// To show the beautiful UI before deploying the real contract on testnet
let mockTasks = [
  { id: 1, description: "Share the global public link", completed: false },
  { id: 2, description: "Add a task to the ledger", completed: false },
];
let nextId = 3;
// ------------------------------------------------

// DOM Elements
const connectWalletBtn = document.getElementById('connectWalletBtn');
const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const taskList = document.getElementById('taskList');
const spinner = document.getElementById('spinner');
const emptyState = document.getElementById('emptyState');
const submitBtn = document.getElementById('submitBtn');

let walletAddress = null;

// Initialization (called immediately because module scripts are deferred)
fetchAndRenderTasks();

// Wallet Connection
connectWalletBtn.addEventListener('click', async () => {
    try {
        if (window.freighterApi && await window.freighterApi.isConnected()) {
            const access = await window.freighterApi.requestAccess();
            walletAddress = access;
            updateWalletButton();
        } else {
            // Fallback for demonstration if extension isn't detected
            const manualAddress = prompt("Freighter not detected. Please enter your Stellar Public Key to connect manually:");
            if (manualAddress && manualAddress.length > 20) {
                walletAddress = manualAddress;
                updateWalletButton();
            } else if (manualAddress) {
                alert("Invalid address.");
            }
        }
    } catch (err) {
        console.error("Wallet connection failed:", err);
        alert('Failed to connect to Freighter.');
    }
});

function updateWalletButton() {
    if (walletAddress) {
        connectWalletBtn.textContent = `${walletAddress.substring(0, 5)}...${walletAddress.slice(-4)}`;
        connectWalletBtn.classList.add('connected');
    }
}

// Add Task
taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const description = taskInput.value.trim();
    if (!description) return;

    if (!walletAddress) {
        alert("Please connect Freighter wallet first to interact with the ledger!");
        return;
    }

    submitBtn.textContent = "Adding...";
    submitBtn.disabled = true;

    try {
        const success = await addTask(description, walletAddress);
        if (success) {
            taskInput.value = "";
            await fetchAndRenderTasks();
        } else {
            alert("Failed to add task to the ledger.");
        }
    } catch (err) {
        console.error("Unhandled error submitting task:", err);
        alert(`Transaction failed: ${err.message || err}`);
    } finally {
        submitBtn.textContent = "Add Task";
        submitBtn.disabled = false;
    }
});

// Render List
async function fetchAndRenderTasks() {
    showSpinner();
    const tasks = await getTasks();
    hideSpinner();

    clearTasks();

    if (tasks.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
        tasks.forEach(task => renderTaskItem(task));
    }
}

function renderTaskItem(task) {
    const taskDiv = document.createElement('div');
    taskDiv.className = `task-item glass-card slide-in ${task.completed ? 'completed' : ''}`;
    
    // Checkbox Area
    const checkboxDiv = document.createElement('div');
    checkboxDiv.className = `checkbox ${task.completed ? 'checked' : ''}`;
    if (task.completed) {
        checkboxDiv.innerHTML = `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" /></svg>`;
    }

    // Toggle logic
    checkboxDiv.addEventListener('click', async () => {
        if (!walletAddress) {
            alert("Please connect Freighter wallet first!");
            return;
        }
        
        // Optimistic UI update
        taskDiv.classList.toggle('completed');
        checkboxDiv.classList.toggle('checked');
        if (checkboxDiv.classList.contains('checked')) {
             checkboxDiv.innerHTML = `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" /></svg>`;
        } else {
             checkboxDiv.innerHTML = '';
        }

        try {
            const success = await toggleTask(task.id, walletAddress);
            if (!success) {
                throw new Error("Ledger rejected toggle status.");
            }
        } catch (err) {
            console.error(err);
            // Revert changes on failure
            await fetchAndRenderTasks();
            alert("Failed to update status on the ledger.");
        }
    });

    // Text Area
    const textSpan = document.createElement('span');
    textSpan.className = 'task-text';
    textSpan.textContent = task.description;

    // Delete Button Area
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.innerHTML = `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>`;
    
    deleteBtn.addEventListener('click', async () => {
        if (!walletAddress) {
            alert("Please connect Freighter wallet first!");
            return;
        }
        
        try {
            taskDiv.style.opacity = '0.5';
            const success = await removeTask(task.id, walletAddress);
            if (success) {
                taskDiv.remove();
                if (document.querySelectorAll('.task-item').length === 0) {
                    emptyState.classList.remove('hidden');
                }
            } else {
                throw new Error("Ledger rejected removal.");
            }
        } catch (err) {
            console.error(err);
            taskDiv.style.opacity = '1';
            alert("Failed to remove task from the ledger.");
        }
    });

    taskDiv.appendChild(checkboxDiv);
    taskDiv.appendChild(textSpan);
    taskDiv.appendChild(deleteBtn);
    
    taskList.appendChild(taskDiv);
}

// Helpers
function showSpinner() {
    spinner.classList.remove('hidden');
    emptyState.classList.add('hidden');
    clearTasks();
}

function hideSpinner() {
    spinner.classList.add('hidden');
}

function clearTasks() {
    const items = document.querySelectorAll('.task-item');
    items.forEach(item => item.remove());
}

// ----------------------------------------------------
// SOROBAN SDK INTERACTION LAYER (Permissionless Calls)
// ----------------------------------------------------

async function getTasks() {
    if (CONTRACT_ID === "CC_PLACEHOLDER_ID") {
        console.warn("Please replace CC_PLACEHOLDER_ID in app.js with your deployed Contract ID");
        return [...mockTasks];
    }

    try {
        const server = new window.StellarSdk.rpc.Server(RPC_URL, { allowHttp: true });
        const contract = new window.StellarSdk.Contract(CONTRACT_ID);
        
        const simParams = contract.call("get_tasks");
        const simulation = await server.simulateTransaction(simParams);
        
        if (window.StellarSdk.rpc.Api.isSimulationSuccess(simulation)) {
            const rawResult = simulation.result.retval;
            // Native conversion parses the returned ScVal into a JS array of objects
            const tasksNative = window.StellarSdk.scValToNative(rawResult);
            
            // Map the parsed data exactly how our Vanilla JS DOM expects it
            return tasksNative.map(t => ({
                id: (typeof t.id === 'bigint' || typeof t.id === 'number') ? Number(t.id) : t.id,
                description: t.description,
                completed: t.is_completed === true // Aligning with Rust contract definition
            }));
        }
        return [];
    } catch (e) {
        console.error("Read Tasks Error:", e);
        return [];
    }
}

async function submitSorobanWrite(methodName, args, pubKey) {
    if (CONTRACT_ID === "CC_PLACEHOLDER_ID") {
        console.warn("Please replace CC_PLACEHOLDER_ID to execute write operations");
        return new Promise(resolve => setTimeout(() => resolve(true), 600));
    }
    
    try {
        const server = new window.StellarSdk.rpc.Server(RPC_URL, { allowHttp: true });
        const contract = new window.StellarSdk.Contract(CONTRACT_ID);
        const NETWORK_PASSPHRASE = window.StellarSdk.Networks.TESTNET;
        
        // 1. Fetch sequence number
        const sourceAccount = await server.getAccount(pubKey);
        
        // 2. Build Transaction
        const txBuilder = new window.StellarSdk.TransactionBuilder(sourceAccount, {
            fee: "10000",
            networkPassphrase: NETWORK_PASSPHRASE,
        });
        
        const contractCall = contract.call(methodName, ...args);
        txBuilder.addOperation(contractCall);
        txBuilder.setTimeout(30);
        const tx = txBuilder.build();

        // 3. Simulate for auth/fee resolution
        const simulation = await server.simulateTransaction(tx);
        if (window.StellarSdk.rpc.Api.isSimulationError(simulation)) {
            throw new Error(`Simulation failed: ${simulation.error}`);
        }

        // 4. Assemble
        const assembledTx = window.StellarSdk.rpc.assembleTransaction(tx, simulation);

        // 5. Sign with Freighter
        const signedXdr = await window.freighterApi.signTransaction(assembledTx.toXDR(), {
            networkPassphrase: NETWORK_PASSPHRASE,
        });
        const signedTx = window.StellarSdk.TransactionBuilder.fromXDR(signedXdr, NETWORK_PASSPHRASE);

        // 6. Submit
        const submitResponse = await server.submitTransaction(signedTx);
        if (submitResponse.status === "ERROR") {
            throw new Error("Submission failed on ledger.");
        }

        // 7. Poll until PENDING becomes SUCCESS or FAILED
        let status = "PENDING";
        let getTxResponse = null;
        
        while (status === "PENDING") {
            await new Promise(resolve => setTimeout(resolve, 2000));
            getTxResponse = await server.getTransaction(submitResponse.hash);
            status = getTxResponse.status;
        }

        return status === "SUCCESS";
    } catch (e) {
        console.error(`Transaction Error (${methodName}):`, e);
        return false;
    }
}

async function addTask(description, pubKey) {
    if (CONTRACT_ID === "CC_PLACEHOLDER_ID") {
        mockTasks.push({ id: nextId++, description, completed: false });
        // Simulating artificial wait
        return new Promise(resolve => setTimeout(() => resolve(true), 600));
    }
    
    try {
        const args = [window.StellarSdk.nativeToScVal(description, { type: "string" })];
        return await submitSorobanWrite("add_task", args, pubKey);
    } catch (e) {
        console.error("Formatting Error:", e);
        throw e;
    }
}

async function toggleTask(taskId, pubKey) {
    if (CONTRACT_ID === "CC_PLACEHOLDER_ID") {
        const task = mockTasks.find((t) => t.id === taskId);
        if (task) task.completed = !task.completed;
        return new Promise(resolve => setTimeout(() => resolve(true), 400));
    }
    
    try {
        const args = [window.StellarSdk.nativeToScVal(taskId, { type: "u32" })];
        return await submitSorobanWrite("toggle_task", args, pubKey);
    } catch (e) {
        console.error("Formatting Error:", e);
        throw e;
    }
}

async function removeTask(taskId, pubKey) {
    if (CONTRACT_ID === "CC_PLACEHOLDER_ID") {
        mockTasks = mockTasks.filter((t) => t.id !== taskId);
        return new Promise(resolve => setTimeout(() => resolve(true), 400));
    }
    
    try {
        const args = [window.StellarSdk.nativeToScVal(taskId, { type: "u32" })];
        return await submitSorobanWrite("remove_task", args, pubKey);
    } catch (e) {
        console.error("Formatting Error:", e);
        throw e;
    }
}
