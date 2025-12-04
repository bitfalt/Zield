# Real Integration Plan for Zield

This document outlines the changes needed to make the demo fully functional with real on-chain interactions.

## Overview of Changes

| Component | Current | Needed | Complexity |
|-----------|---------|--------|------------|
| **Aztec Service** | Mock setTimeout | Real @aztec/aztec.js PXE client | Medium |
| **Ztarknet Service** | Mock setTimeout | Real starknet.js RpcProvider | Medium |
| **Zcash Service** | Random addresses | Real lightwalletd/RPC | High |
| **Frontend Hooks** | Local state simulation | Real API calls + WebSocket | Low |
| **Contract Deployment** | None | Deployment scripts | Medium |
| **Wallet Connection** | Mock address | Real get-starknet integration | Low |

---

## 1. Aztec Integration (Relayer)

### Required Packages
```json
{
  "@aztec/aztec.js": "^2.0.3",
  "@aztec/accounts": "^2.0.3",
  "@aztec/stdlib": "^2.0.3"
}
```

### Key Changes

**`apps/relayer/src/services/aztec.ts`**
- Create PXE client connection
- Deploy or connect to wZEC contract
- Implement real `mint_private()` calls with partial notes
- Implement real `burn_private()` for bridging
- Subscribe to events for burn detection

### Flow
1. Connect to Aztec sandbox/testnet PXE
2. Register test accounts or use external wallet
3. Call contract methods directly
4. Use `encode_and_encrypt_note` for privacy

---

## 2. Ztarknet Integration (Relayer)

### Required Packages
```json
{
  "starknet": "^6.9.0",
  "get-starknet": "^3.3.3"
}
```

### Key Changes

**`apps/relayer/src/services/ztarknet.ts`**
- Create RpcProvider for Ztarknet Madara
- Deploy or connect to wZEC + Vault contracts
- Implement real `mint()` with bridge nonce tracking
- Implement real `burn()` for reverse bridge
- Track vault deposits/withdrawals

### Flow
1. Connect to Ztarknet RPC (https://ztarknet-madara.d.karnot.xyz)
2. Create Account with relayer private key
3. Call contract methods using Contract class
4. Listen for events using provider subscriptions

---

## 3. Zcash Integration (Relayer)

### Options

**Option A: Lightwalletd (Recommended for hackathon)**
- REST API for wallet operations
- Requires running lightwalletd node
- Endpoints: `/balance`, `/send`, `/gettransaction`

**Option B: zcashd RPC**
- Full node with JSON-RPC
- More complex setup
- Endpoints: `z_getnewaddress`, `z_sendmany`, `z_getbalance`

**Option C: Mock with Real Structure (Fallback)**
- Keep mock but structure matches real API
- Use "would work with real node" approach
- Document what would be connected

### Key Changes

**`apps/relayer/src/services/zcash.ts`**
- Connect to zcashd or lightwalletd
- Generate real shielded addresses using `z_getnewaddress`
- Create real transactions with `z_sendmany`
- Parse memo field for partial note data
- Watch for incoming transactions

---

## 4. Frontend Wallet Connection

### Required Packages
```json
{
  "get-starknet": "^3.3.3",
  "@starknet-react/core": "^2.0.0"
}
```

### Key Changes

**`apps/web/hooks/useWallet.ts`**
- Use `connect()` from get-starknet
- Support ArgentX, Braavos wallets
- Get real account address
- Sign transactions when needed

**`apps/web/providers/StarknetProvider.tsx`**
- Wrap app with Starknet context
- Configure network to Ztarknet

---

## 5. Contract Deployment

### Aztec (Noir)
```bash
cd packages/aztec-contracts/wzec
nargo compile
aztec deploy WZEC --args <admin_address>
```

### Ztarknet (Cairo)
```bash
cd packages/ztarknet-contracts
scarb build
starkli declare target/dev/wzec.contract_class.json
starkli deploy <class_hash> <admin_address>
```

---

## 6. Listener Updates

### Remove Mock Timers, Add Real Event Subscriptions

**Aztec Listener:**
```typescript
// Before: setTimeout simulation
// After: Real event subscription
const contract = await WZECContract.at(address, wallet);
contract.events.BurnPrivate.subscribe((event) => {
  // Process burn, trigger Ztarknet mint
});
```

**Ztarknet Listener:**
```typescript
// Before: setTimeout simulation  
// After: Real event polling
const provider = new RpcProvider({ nodeUrl: ZTARKNET_RPC });
const events = await provider.getEvents({
  address: WZEC_ADDRESS,
  keys: [BURN_EVENT_KEY],
  from_block: lastBlock,
});
```

---

## 7. Environment Variables Needed

```env
# Aztec
AZTEC_PXE_URL=http://localhost:8080
AZTEC_PRIVATE_KEY=0x...

# Ztarknet
ZTARKNET_RPC_URL=https://ztarknet-madara.d.karnot.xyz
ZTARKNET_PRIVATE_KEY=0x...

# Zcash (if using real node)
ZCASH_RPC_URL=http://localhost:8232
ZCASH_RPC_USER=user
ZCASH_RPC_PASSWORD=password

# Contract Addresses (after deployment)
WZEC_AZTEC_ADDRESS=0x...
WZEC_ZTARKNET_ADDRESS=0x...
VAULT_ADDRESS=0x...
```

---

## Implementation Priority

1. **Phase 1: Ztarknet (Easiest)**
   - Real starknet.js integration
   - Deploy wZEC + Vault to Ztarknet testnet
   - Real wallet connection with get-starknet
   - Works independently, can demo vault operations

2. **Phase 2: Aztec**
   - Real @aztec/aztec.js integration
   - Deploy wZEC to Aztec sandbox
   - Real partial note implementation
   - Bridge Aztec ↔ Ztarknet works

3. **Phase 3: Zcash (If time permits)**
   - Connect to testnet lightwalletd
   - Real shielded address generation
   - Full end-to-end flow

---

## Fallback Demo Strategy

If full Zcash integration isn't feasible in hackathon time:

1. **Focus on Aztec ↔ Ztarknet bridge**
   - This is the novel part
   - Demonstrate partial notes + bridge
   - Real transactions, real privacy

2. **Simulate Zcash deposit trigger**
   - Admin endpoint to "simulate" Zcash deposit
   - `POST /api/admin/simulate-deposit { amount, depositId }`
   - Triggers real Aztec minting

3. **Document what Zcash integration would require**
   - Clear README explaining the full vision
   - Architecture diagram showing all pieces

