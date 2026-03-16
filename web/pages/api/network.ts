import type { NextApiRequest, NextApiResponse } from "next";

const CHAIN_ID = 9000;
const CHAIN_ID_HEX = "0x2328";
const CHAIN_NAME = "Northbridge Chain";
const NATIVE_SYMBOL = "NBCX";
const NATIVE_NAME = "Northbridge Coin";
const DECIMALS = 18;
const RPC_URL = "https://rpc.northbridgechain.com";
const EXPLORER_URL = "https://explorer.northbridgechain.com";
const WEBSITE_URL = "https://northbridgechain.com";
const FACTORY = "0x5b1211A7880C0B8a49A2495c133e4592EA6f8937";
const ROUTER = "0x55d7E0a93faC96183B71C7e45621cD63bbD4bE7D";
const WRAPPED_NATIVE = "0xb4E91c043F1166aB33653ADbE316C7a6423Cb723";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  res.status(200).json({
    chainId: CHAIN_ID,
    chainIdHex: CHAIN_ID_HEX,
    name: CHAIN_NAME,
    nativeCurrency: {
      name: NATIVE_NAME,
      symbol: NATIVE_SYMBOL,
      decimals: DECIMALS
    },
    rpcUrls: [RPC_URL],
    blockExplorerUrls: [EXPLORER_URL],
    website: WEBSITE_URL,
    contracts: {
      factory: FACTORY,
      router: ROUTER,
      wrappedNative: WRAPPED_NATIVE
    }
  });
}
