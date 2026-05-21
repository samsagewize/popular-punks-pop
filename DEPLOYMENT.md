# Deploying Popular Punks $POP

## 1. Confirm NFT Contract

Before deploying, confirm the official Popular Punks ERC-721 contract address from a trusted source such as OpenSea and Etherscan.

Put it in `.env`:

```env
POPULAR_PUNKS_CONTRACT=0x...
```

## 2. Configure Secrets

Copy `.env.example` to `.env` and fill:

```env
DEPLOYER_PRIVATE_KEY=
ETHEREUM_RPC_URL=
POPULAR_PUNKS_CONTRACT=
POP_REWARD_RATE_PER_SECOND=1157407407407
```

Never commit `.env`.

## 3. Test

```bash
pnpm install
pnpm compile
pnpm test
```

## 4. Deploy Contracts

```bash
pnpm deploy
```

Save:

- `PopularToken`
- `PopularPunksStaking`

## 5. Verify Contracts

Verify both contracts on Etherscan before enabling wallet interactions on the website.

## 6. Deploy Website

```bash
pnpm deploy:web
```

The initial website is informational and does not ask users to connect wallets.
