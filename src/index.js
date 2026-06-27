const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const path = require('path');
const killPort = require('kill-port');

require('dotenv').config();

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3001;

const checkPort = async (port, maxPort = 65535) => {

    if (port > maxPort) {
        throw new Error("No available ports found");
    }

    try {
        await killPort(port, "tcp");
        await killPort(port, "udp");
        return port;
    } catch (err) {
        return checkPort(port + 1, maxPort);
    }
};

(async () => {
    const safePort = await checkPort(PORT);
    const getPort = (await import('get-port')).default; // dynamic import
    const final_port = await getPort({ port: safePort });

    console.log(`Port ${final_port} is free. Ready to start server.`);

    // Middleware
    app.use(cors({ origin: `http://localhost:${final_port}` }));
    app.use(express.json());
    app.use(morgan('dev'));

    // Routes
    app.use('/api/items', require('./routes/items'));
    app.use('/api/stats', require('./routes/stats'));

    require('./config/dbHandler.js').connect();

    /**
     * @route    GET /api/JuniorDCoderApiTest
     * @desc     Reads on-chain data from the USDT (BEP-20) smart contract on BSC
     * @author   JuniorDCoder
     * @access   public
     * @param    {Request}  req  - Express request object. No params required.
     * @param    {Response} res  - Express response object.
     * @returns  {JSON}          { chain, latestBlock, contract: { address, name, symbol, decimals, totalSupply }, contractBnbBalance, timestamp }
     * @throws   500 on RPC call failure or ABI decoding error
     *
     * @example
     * // Example request
     * curl http://localhost:3001/api/JuniorDCoderApiTest
     *
     * // Example response
     * {
     *   "chain": "BNB Smart Chain (BSC)",
     *   "latestBlock": 106727517,
     *   "contract": { "address": "0x55d39...", "name": "Tether USD", "symbol": "USDT", "decimals": 18, "totalSupply": "9,184,992,229.794" },
     *   "contractBnbBalance": "0.000000 BNB",
     *   "timestamp": "2026-06-27T18:46:03.760Z"
     * }
     */

    app.get('/api/JuniorDCoderApiTest', async (req, res) => {
      try {
        const { callRpc } = require('./config/getContract');

        const USDT_BSC = '0x55d398326f99059fF775485246999027B3197955';

        const blockHex = await callRpc('bsc', 'eth_blockNumber', []);
        const latestBlock = parseInt(blockHex, 16);

        const balanceHex = await callRpc('bsc', 'eth_getBalance', [USDT_BSC, 'latest']);

        const totalSupplyHex = await callRpc('bsc', 'eth_call', [
          { to: USDT_BSC, data: '0x18160ddd' }, 'latest',
        ]);

        const decimalsHex = await callRpc('bsc', 'eth_call', [
          { to: USDT_BSC, data: '0x313ce567' }, 'latest',
        ]);

        const nameHex = await callRpc('bsc', 'eth_call', [
          { to: USDT_BSC, data: '0x06fdde03' }, 'latest',
        ]);

        const symbolHex = await callRpc('bsc', 'eth_call', [
          { to: USDT_BSC, data: '0x95d89b41' }, 'latest',
        ]);

        const decodeString = (hex) => {
          const stripped = hex.slice(2);
          const offset = parseInt(stripped.slice(0, 64), 16) * 2;
          const len = parseInt(stripped.slice(offset, offset + 64), 16);
          return Buffer.from(stripped.slice(offset + 64, offset + 64 + len * 2), 'hex').toString('utf8');
        };

        const decimals = parseInt(decimalsHex, 16);
        const totalSupplyRaw = BigInt(totalSupplyHex);

        const result = {
          chain: 'BNB Smart Chain (BSC)',
          latestBlock,
          contract: {
            address: USDT_BSC,
            name: decodeString(nameHex),
            symbol: decodeString(symbolHex),
            decimals,
            totalSupply: (Number(totalSupplyRaw) / 10 ** decimals).toLocaleString('en-US'),
          },
          contractBnbBalance: (Number(BigInt(balanceHex)) / 1e18).toFixed(6) + ' BNB',
          timestamp: new Date().toISOString(),
        };

        console.log('\n=== /api/JuniorDCoderApiTest ===');
        console.log(JSON.stringify(result, null, 2));

        res.json(result);
      } catch (error) {
        console.error('JuniorDCoderApiTest error:', error.message);
        res.status(500).json({ error: error.message });
      }
    });

    // Serve static files in production
    if (process.env.NODE_ENV === 'production') {
        app.use(express.static('client/build'));
        app.get('*', (req, res) => {
            res.sendFile(path.resolve(__dirname, 'client', 'build', 'index.html'));
        });
    }

    // Start server
    app.listen(final_port, () => {
        console.log(`Backend running on http://localhost:${final_port}`);
    });
})();