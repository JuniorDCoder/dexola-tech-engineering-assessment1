const {
  EthMainnet, PolygonMainnet, BscMainnet, ArbitrumMainnet,
  Avalanche, Fantom, Harmony, Heco, Klay, Matic,
  Moonbeam, Optimism, Ronin, xDai
} = require('./constant');

const RPC_URLS = {
  ethereum: EthMainnet,
  polygon:  PolygonMainnet,
  bsc:      BscMainnet,
  arbitrum: ArbitrumMainnet,
  avalanche: Avalanche,
  fantom:   Fantom,
  harmony:  Harmony,
  heco:     Heco,
  klaytn:   Klay,
  matic:    Matic,
  moonbeam: Moonbeam,
  optimism: Optimism,
  ronin:    Ronin,
  xdai:     xDai,
};

const callRpc = async (chain, method, params = []) => {
  const url = RPC_URLS[chain];
  if (!url) throw new Error(`Unknown chain: ${chain}`);

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', method, params, id: 1 }),
  });

  const data = await response.json();

  if (data.error) {
    throw new Error(`RPC error: ${data.error.message}`);
  }

  return data.result;
};

module.exports = { callRpc, RPC_URLS };
