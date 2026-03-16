import type { NextApiRequest, NextApiResponse } from "next";
import { ethers } from "ethers";

const RPC_URL =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_SITE_URL
    ? process.env.NEXT_PUBLIC_SITE_URL
    : "https://northbridgechain.com") + "/api/rpc";

const FACTORY = "0x5b1211A7880C0B8a49A2495c133e4592EA6f8937";

const FACTORY_ABI = [
  "function allPairsLength() view returns(uint)",
  "function allPairs(uint) view returns(address)"
];

const PAIR_ABI = [
  "event Swap(address indexed sender,uint amount0In,uint amount1In,uint amount0Out,uint amount1Out,address indexed to)",
  "function token0() view returns(address)",
  "function token1() view returns(address)"
];

const ERC20_ABI = [
  "function symbol() view returns(string)"
];

const CACHE_TTL_MS = 10_000;
const MAX_TRADES = 50;
const LOOKBACK_BLOCKS = 20_000;
const MAX_LOG_RANGE = 10_000;

type TradeRow = {
  pair: string;
  pairName: string;
  token0Symbol: string;
  token1Symbol: string;
  side: string;
  amount: string;
  amountNum: number;
  price: string;
  tx: string;
  shortTx: string;
  href: string;
  blockNumber: number;
  timestamp: number;
};

let cache: {
  expiresAt: number;
  data: TradeRow[];
  pending: Promise<TradeRow[]> | null;
} = {
  expiresAt: 0,
  data: [],
  pending: null,
};

function fmt(n: bigint, d = 18, maxFrac = 6) {
  const s = ethers.formatUnits(n, d);
  const [w, f = ""] = s.split(".");
  const cut = f.slice(0, maxFrac).replace(/0+$/, "");
  return cut ? `${w}.${cut}` : w;
}

function shortTx(v: string) {
  return `${v.slice(0, 10)}...${v.slice(-8)}`;
}

async function getLogsChunked(pair: any, filter: any, fromBlock: number, toBlock: number) {
  const out: any[] = [];

  for (let start = fromBlock; start <= toBlock; start += MAX_LOG_RANGE) {
    const end = Math.min(start + MAX_LOG_RANGE - 1, toBlock);
    try {
      const part = await pair.queryFilter(filter, start, end);
      out.push(...part);
    } catch {}
  }

  return out;
}

async function safeSymbol(provider: ethers.JsonRpcProvider, token: string, fallback: string) {
  try {
    const c = new ethers.Contract(token, ERC20_ABI, provider);
    const symbol = await c.symbol();
    return String(symbol || fallback);
  } catch {
    return fallback;
  }
}

async function fetchTrades(): Promise<TradeRow[]> {
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const latest = await provider.getBlockNumber();
  const fromBlock = Math.max(latest - LOOKBACK_BLOCKS, 0);

  const factory = new ethers.Contract(FACTORY, FACTORY_ABI, provider);
  const pairCount = Number(await factory.allPairsLength());

  const pairAddresses = await Promise.all(
    Array.from({ length: pairCount }, async (_, i) => String(await factory.allPairs(i)))
  );

  const rows = await Promise.all(
    pairAddresses.map(async (pairAddress) => {
      const pair = new ethers.Contract(pairAddress, PAIR_ABI, provider);

      const [token0, token1] = await Promise.all([
        pair.token0(),
        pair.token1()
      ]);

      const [token0Symbol, token1Symbol] = await Promise.all([
        safeSymbol(provider, String(token0), "TOKEN0"),
        safeSymbol(provider, String(token1), "TOKEN1")
      ]);

      const filter = pair.filters.Swap();
      const logs = await getLogsChunked(pair, filter, fromBlock, latest);
      const sliced = logs.slice(-50).reverse() as any[];

      const blockNumbers = Array.from(
        new Set(sliced.map((log: any) => Number(log.blockNumber || 0)))
      );

      const blocks = await Promise.all(
        blockNumbers.map(async (bn) => {
          const block = await provider.getBlock(bn);
          return [bn, Number(block?.timestamp || 0)] as const;
        })
      );

      const tsByBlock = new Map<number, number>(blocks);

      return sliced.map((log: any) => {
        const a0in = BigInt(log.args.amount0In ?? 0n);
        const a1in = BigInt(log.args.amount1In ?? 0n);
        const a0out = BigInt(log.args.amount0Out ?? 0n);
        const a1out = BigInt(log.args.amount1Out ?? 0n);

        const sold0 = a0in > 0n;
        const amountIn = sold0 ? a0in : a1in;
        const amountOut = sold0 ? a1out : a0out;

        const nIn = Number(ethers.formatUnits(amountIn, 18));
        const nOut = Number(ethers.formatUnits(amountOut, 18));
        const price = nIn > 0 ? (nOut / nIn).toFixed(6) : "0";

        const blockNumber = Number(log.blockNumber || 0);
        const ts = tsByBlock.get(blockNumber) || 0;

        return {
          pair: pairAddress,
          pairName: `${token0Symbol} / ${token1Symbol}`,
          token0Symbol,
          token1Symbol,
          side: sold0 ? "Sell" : "Buy",
          amount: fmt(amountIn, 18, 6),
          amountNum: nIn,
          price,
          tx: log.transactionHash,
          shortTx: shortTx(log.transactionHash),
          href: `/tx/${log.transactionHash}`,
          blockNumber,
          timestamp: ts,
        } satisfies TradeRow;
      });
    })
  );

  return rows
    .flat()
    .sort((a, b) => {
      if (b.blockNumber !== a.blockNumber) return b.blockNumber - a.blockNumber;
      return b.timestamp - a.timestamp;
    })
    .slice(0, MAX_TRADES);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "public, s-maxage=10, stale-while-revalidate=30");

  try {
    const now = Date.now();

    if (cache.data.length && cache.expiresAt > now) {
      res.status(200).json(cache.data);
      return;
    }

    if (!cache.pending) {
      cache.pending = fetchTrades()
        .then((data) => {
          cache.data = data;
          cache.expiresAt = Date.now() + CACHE_TTL_MS;
          return data;
        })
        .finally(() => {
          cache.pending = null;
        });
    }

    const data = await cache.pending;
    res.status(200).json(data);
  } catch (e: any) {
    if (cache.data.length) {
      res.status(200).json(cache.data);
      return;
    }

    res.status(500).json({ error: e?.message || "failed to load trades" });
  }
}
