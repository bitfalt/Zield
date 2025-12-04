# Zield - Privacy-Preserving Yield Vault for Zcash

A cross-chain privacy system enabling Zcash holders to access DeFi yield while maintaining transaction privacy.

## Architecture

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Zcash     │───▶│   Aztec     │───▶│  Ztarknet   │
│ (Shielded)  │    │ (Private)   │    │  (Vault)    │
└─────────────┘    └─────────────┘    └─────────────┘
                          │
                   ┌──────┴──────┐
                   │   Relayer   │
                   │   Service   │
                   └─────────────┘
```

## Flow

1. **Deposit (Zcash → Aztec)**
   - User generates partial note data client-side
   - Sends ZEC to relayer's shielded address with memo containing commitment
   - Relayer watches for Zcash tx, then mints wZEC privately on Aztec

2. **Bridge (Aztec → Ztarknet)**
   - User burns wZEC on Aztec (private)
   - Relayer mints wZEC on Ztarknet

3. **Vault Deposit**
   - User deposits wZEC into yield vault
   - Receives vault shares, accumulates yield

4. **Withdrawal (Ztarknet → Zcash)**
   - Reverse of above: Redeem → Bridge → Burn → Send ZEC

## Quick Start

### Prerequisites

- Node.js 18+
- pnpm
- Aztec Sandbox (for local development)
- Starknet account on Ztarknet Madara

### Installation

```bash
# Clone and install
cd zec-private-vault
pnpm install

# Generate Prisma client
cd apps/relayer
pnpm db:generate
pnpm db:push

# Start development
pnpm dev
```

### Environment Setup

Create `.env` files:

**apps/relayer/.env:**
```env
PORT=3001
DATABASE_URL="file:./dev.db"

# Ztarknet (required for write operations)
ZTARKNET_RPC_URL=https://ztarknet-madara.d.karnot.xyz
ZTARKNET_PRIVATE_KEY=0x...
ZTARKNET_ACCOUNT_ADDRESS=0x...

# Aztec (optional - will use mock if not available)
AZTEC_PXE_URL=http://localhost:8080

# Zcash (optional - will simulate if not available)
# ZCASH_RPC_URL=http://localhost:8232
# ZCASH_RPC_USER=user
# ZCASH_RPC_PASSWORD=password
```

**apps/web/.env:**
```env
NEXT_PUBLIC_RELAYER_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=ws://localhost:3001
NEXT_PUBLIC_ZTARKNET_RPC_URL=https://ztarknet-madara.d.karnot.xyz
```

## Real vs Simulated Components

| Component | Real Mode | Simulation Mode |
|-----------|-----------|-----------------|
| **Ztarknet** | ✅ Full starknet.js integration | Always real |
| **Aztec** | ✅ @aztec/aztec.js with PXE | Mock tx hashes if no sandbox |
| **Zcash** | ✅ zcashd RPC integration | Generates valid-looking addresses |
| **Wallet** | ✅ get-starknet (ArgentX, Braavos) | Demo wallet for development |

### Making Everything Real

1. **Ztarknet (Works out of box)**
   - Connect to https://ztarknet-madara.d.karnot.xyz
   - Set ZTARKNET_PRIVATE_KEY and ZTARKNET_ACCOUNT_ADDRESS
   - Deploy contracts with `pnpm deploy:ztarknet`

2. **Aztec**
   - Start sandbox: `aztec start --sandbox`
   - Compile contracts: `cd packages/aztec-contracts/wzec && nargo compile`
   - Deploy: `pnpm deploy:aztec`

3. **Zcash**
   - Run zcashd with RPC enabled
   - Set ZCASH_RPC_URL, ZCASH_RPC_USER, ZCASH_RPC_PASSWORD
   - Relayer will automatically use real mode

## Contract Deployment

### Ztarknet

```bash
cd packages/ztarknet-contracts
scarb build
npx ts-node scripts/deploy.ts
```

### Aztec

```bash
cd packages/aztec-contracts/wzec
nargo compile
npx ts-node scripts/deploy.ts
```

## Project Structure

```
zec-private-vault/
├── apps/
│   ├── web/                    # Next.js frontend
│   │   ├── app/               # Pages (deposit, bridge, vault, withdraw)
│   │   ├── components/        # UI components
│   │   ├── hooks/             # React hooks (useDeposit, useBridge, etc.)
│   │   └── lib/               # API client, Ztarknet client
│   │
│   └── relayer/               # Express backend
│       ├── src/
│       │   ├── routes/        # API endpoints
│       │   ├── services/      # Blockchain services (Zcash, Aztec, Ztarknet)
│       │   └── listeners/     # Event listeners
│       └── prisma/            # Database schema
│
└── packages/
    ├── shared/                # Shared TypeScript types
    ├── aztec-contracts/       # Noir contracts (wZEC)
    └── ztarknet-contracts/    # Cairo contracts (wZEC, Vault)
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Service health check |
| `/api/deposit/initiate` | POST | Start deposit flow |
| `/api/deposit/:id/status` | GET | Check deposit status |
| `/api/bridge/aztec-to-ztarknet/initiate` | POST | Bridge Aztec→Ztarknet |
| `/api/bridge/ztarknet-to-aztec/initiate` | POST | Bridge Ztarknet→Aztec |
| `/api/bridge/:id/status` | GET | Check bridge status |
| `/api/withdraw/initiate` | POST | Start withdrawal |
| `/api/withdraw/:id/status` | GET | Check withdrawal status |
| `/api/vault/info` | GET | Vault statistics |
| `/api/positions` | GET | User positions |
| `/api/transactions` | GET | Transaction history |

## WebSocket Events

```typescript
// Subscribe to updates
ws.send(JSON.stringify({
  type: 'subscribe',
  payload: {
    deposits: ['deposit-id-1'],
    bridges: ['bridge-id-1'],
  }
}));

// Receive updates
// { type: 'deposit:update', payload: { depositId: '...', status: 'confirming' } }
// { type: 'bridge:update', payload: { bridgeId: '...', status: 'minting' } }
```

## Privacy Guarantees

- **Zcash**: Shielded transactions hide sender, receiver, and amount
- **Aztec**: Partial notes allow private receiving without revealing recipient
- **Bridge**: Relayer sees amounts but cannot link source/destination addresses
- **Vault**: Standard ERC4626 - amounts are public on Ztarknet

## Development

```bash
# Run all services
pnpm dev

# Run specific service
cd apps/web && pnpm dev
cd apps/relayer && pnpm dev

# Build for production
pnpm build
```

## License

MIT
