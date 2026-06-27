# Engineering Assessment — JuniorDCoder

## What I did

I added a `GET /api/JuniorDCoderApiTest` endpoint that queries the **USDT (BEP-20) token contract** on BSC (BNB Smart Chain) using raw JSON-RPC calls via the provided `callRpc` helper.

### Data fetched from the blockchain

- Latest block number (`eth_blockNumber`)
- Token name, symbol, decimals, and total supply — read directly from the contract using `eth_call` with the appropriate function selectors
- Contract's native BNB balance (`eth_getBalance`)

Everything is returned as JSON and also printed to the console.

### Why BSC instead of Ethereum

I initially tried Ethereum but the Cloudflare RPC endpoint (`cloudflare-eth.com`) was timing out consistently. BSC is listed as a supported chain in the project and its public RPC works without issues, so I went with that instead. The USDT contract on BSC exposes the same ERC-20 interface so the logic is identical.

### Small fix in `getContract.js`

The original `callRpc` used `axios` which was causing connection timeouts on the second RPC call due to HTTP keep-alive reuse against these public nodes. I swapped it to Node's built-in `fetch` which handles connections more cleanly — same functionality, fewer issues.

---

## How to run

```bash
npm install
npm run dev
```

The server will pick an available port and print it in the terminal (usually 3001).

Then hit the endpoint:

```
curl http://localhost:3001/api/JuniorDCoderApiTest
```

or just open that URL in your browser.

### Example response

```json
{
  "chain": "BNB Smart Chain (BSC)",
  "latestBlock": 106727517,
  "contract": {
    "address": "0x55d398326f99059fF775485246999027B3197955",
    "name": "Tether USD",
    "symbol": "USDT",
    "decimals": 18,
    "totalSupply": "9,184,992,229.794"
  },
  "contractBnbBalance": "0.000000 BNB",
  "timestamp": "2026-06-27T18:46:03.760Z"
}
```

The same output gets logged in the terminal.

---

## Files changed

- `src/index.js` — added the `/api/JuniorDCoderApiTest` route
- `src/config/getContract.js` — replaced `axios` with `fetch` in `callRpc`
