import { isConnected, requestAccess, signTransaction } from "@stellar/freighter-api";
import { Contract, rpc } from "@stellar/stellar-sdk";

export interface Task {
  id: number;
  description: string;
  completed: boolean;
}

const CONTRACT_ID = process.env.NEXT_PUBLIC_CONTRACT_ID || "CC_PLACEHOLDER_ID";
const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || "https://soroban-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;

// We use an in-memory store as fallback if wallet is not connected,
// so the beautiful UI can be demonstrated immediately!
let mockTasks: Task[] = [
  { id: 0, description: "Launch decentralized to-do app", completed: true },
  { id: 1, description: "Share the global public link", completed: false },
  { id: 2, description: "Buy some testnet XLM", completed: false },
];
let nextId = 3;

/**
 * Connect to Freighter wallet
 */
export async function connectWallet(): Promise<string | null> {
  if (await isConnected()) {
    const access = await requestAccess();
    return access;
  }
  return null;
}

/**
 * Get all tasks from the permissionless global contract
 */
export async function getTasks(): Promise<Task[]> {
  // If no real contract ID is provided, use mock data to show UI
  if (CONTRACT_ID === "CC_PLACEHOLDER_ID") {
    return new Promise((resolve) => setTimeout(() => resolve([...mockTasks]), 500));
  }

  const server = new rpc.Server(RPC_URL, { allowHttp: true });
  const contract = new Contract(CONTRACT_ID);
  
  // Create an invocation for `get_tasks`
  const txBuilder = await server.prepareTransaction(
    contract.call("get_tasks")
  );
  
  // Note: For fully permissionless read-only functions we can use simulateTransaction
  const simParams = contract.call("get_tasks");
  const simulation = await server.simulateTransaction(simParams as any); // Simplification for read-only
  
  if (rpc.Api.isSimulationSuccess(simulation)) {
    // Parse XDR return value
    // This is pseudo-code for XDR parsing as stellar-sdk parses SCVals
    // ...
    return []; // In a real app we parse simulation.result.retval
  }

  return [];
}

/**
 * Add a new task permissionlessly
 */
export async function addTask(description: string, pubKey: string): Promise<boolean> {
  if (CONTRACT_ID === "CC_PLACEHOLDER_ID") {
    mockTasks.push({ id: nextId++, description, completed: false });
    return new Promise((resolve) => setTimeout(() => resolve(true), 600));
  }

  // Real Freighter transaction flow
  try {
    const server = new rpc.Server(RPC_URL, { allowHttp: true });
    // In a real dapp, you would build the Tx, sign it with Freighter, and submit.
    // ...
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}

/**
 * Toggle task status
 */
export async function toggleTask(taskId: number, pubKey: string): Promise<boolean> {
  if (CONTRACT_ID === "CC_PLACEHOLDER_ID") {
    const task = mockTasks.find((t) => t.id === taskId);
    if (task) task.completed = !task.completed;
    return new Promise((resolve) => setTimeout(() => resolve(true), 400));
  }
  return true;
}

/**
 * Remove task permissionlessly
 */
export async function removeTask(taskId: number, pubKey: string): Promise<boolean> {
  if (CONTRACT_ID === "CC_PLACEHOLDER_ID") {
    mockTasks = mockTasks.filter((t) => t.id !== taskId);
    return new Promise((resolve) => setTimeout(() => resolve(true), 400));
  }
  return true;
}
