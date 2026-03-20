# Global Permissionless To-Do List (Soroban + Stellar)

A completely decentralized, permissionless To-Do List dApp built on the **Stellar Testnet** using **Soroban** Smart Contracts and a lightweight **Vanilla JS** frontend.

This project was intentionally designed without restrictive user authentication. It follows the philosophy that *"any vote can be casted by anyone"*, meaning any connected user globally can add, complete, or remove tasks from a single shared ledger state.

## 🚀 Tech Stack

- **Smart Contract:** Rust (Soroban SDK)
- **Frontend Architecture:** Pure Vanilla HTML / CSS / JS (Zero Node.js dependency)
- **Styling:** Custom Glassmorphism CSS variables (No Tailwind)
- **Wallet Integration:** Freighter Wallet Adapter via CDN
- **Blockchain Interface:** Stellar SDK (`window.StellarSdk`)

---

## 📂 Project Structure

```text
├── contract/                   # Soroban Smart Contract (Rust)
│   ├── contracts/contract/src/
│   │   ├── lib.rs              # The permissionless contract logic
│   │   └── test.rs             # Full test suite covering all global actions
│   └── Cargo.toml
├── index.html                  # DOM Structure & CDN Imports
├── style.css                   # Modern CSS animations and styling
└── app.js                      # Transaction lifecycle & Wallet integration
```

---

## 🛠 Features

1. **Permissionless Architecture:** 
   - No `require_auth()` barriers. Every task interacts with a globally shared `DataKey::Tasks` vector on the ledger.
2. **Native SDK Ledger Integration:**
   - Real-time Soroban RPC interaction.
   - Converts standard JavaScript strings and UI inputs into secure `nativeToScVal` XDR structs natively on the client.
3. **Rigorous Smart Contract Testing:**
   - 100% test coverage for the Rust smart contract ensuring state safety during permissionless interactions.
4. **Resilient Transaction Polling:**
   - Simulates writes, parses dynamic fees, requests signature via Freighter, submits the Tx, and polls the network dynamically to prevent UI locking.

---

## 💻 How to Run Locally

Because the frontend is entirely Vanilla JavaScript and CDNs, you **do not need `npm` or Node.js**.

1. **Clone the Repository:**
   ```bash
   git clone <your-repo-link>
   cd <your-repo-name>
   ```

2. **Open the DApp:**
   - Simply double-click `index.html` in your file explorer to open it in your browser.
   - *(Optional but recommended)*: Use a local server like VS Code's "Live Server" extension or Python's HTTP Server:
     ```bash
     python -m http.server 3000
     ```

3. **Interact:**
   - Ensure your **Freighter Wallet Browser Extension** is active.
   - Switch your Freighter network to **Testnet**.
   - Make sure your wallet is funded with Testnet XLM.
   - Add, complete, and delete global tasks!

---

## 🚢 Smart Contract Deployment

If you want to deploy the contract yourself to the Stellar Testnet:

1. **Build the WASM:**
   ```bash
   cd contract
   cargo build --target wasm32-unknown-unknown --release
   ```
2. **Deploy via Soroban CLI:**
   ```bash
   soroban contract deploy \
     --wasm target/wasm32-unknown-unknown/release/contract.wasm \
     --source <your-funded-identity> \
     --network testnet
   ```
3. **Update Frontend:**
   Take the returned Contract ID (e.g., `C...`) and replace the `CONTRACT_ID` variable at the top of `app.js`.

---

## 🐛 Common Debugging Tips

- **Transaction Fails / Spinner Freezes:** Make sure your Freighter wallet is funded with Testnet XLM. Unfunded accounts cannot pay the gas fees necessary to submit a transaction.
- **Contract Read Errors:** Verify that your `CONTRACT_ID` in `app.js` is correct and matches your Testnet deployment exactly.
