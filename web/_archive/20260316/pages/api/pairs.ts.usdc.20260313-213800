import { ethers } from "ethers"
import tokens from "../../data/tokens.json"

const RPC = process.env.NEXT_PUBLIC_RPC || "https://rpc.northbridgechain.com"
const FACTORY = "0x5b1211A7880C0B8a49A2495c133e4592EA6f8937"

const factoryABI = [
  "function allPairsLength() view returns(uint)",
  "function allPairs(uint) view returns(address)"
]

const pairABI = [
  "function token0() view returns(address)",
  "function token1() view returns(address)",
  "function getReserves() view returns(uint112,uint112,uint32)",
  "event Swap(address indexed sender,uint amount0In,uint amount1In,uint amount0Out,uint amount1Out,address indexed to)"
]

const erc20ABI = [
  "function symbol() view returns(string)"
]

const MAX_LOG_RANGE = 10000

async function querySwapLogsChunked(pair: any, fromBlock: number, toBlock: number) {
  const out: any[] = []
  const filter = pair.filters.Swap()

  for (let start = fromBlock; start <= toBlock; start += MAX_LOG_RANGE) {
    const end = Math.min(start + MAX_LOG_RANGE - 1, toBlock)
    try {
      const part = await pair.queryFilter(filter, start, end)
      out.push(...part)
    } catch {}
  }

  return out
}

export default async function handler(req: any, res: any) {
  try {
    const provider = new ethers.JsonRpcProvider(RPC)
    const factory = new ethers.Contract(FACTORY, factoryABI, provider)

    const length = Number(await factory.allPairsLength())
    const currentBlock = await provider.getBlockNumber()
    const fromBlock = Math.max(currentBlock - 6500, 0)

    const markets = await Promise.all(
      Array.from({ length }, async (_, i) => {
        const pairAddress = await factory.allPairs(i)
        const pair = new ethers.Contract(pairAddress, pairABI, provider)

        const [token0, token1, reserves] = await Promise.all([
          pair.token0(),
          pair.token1(),
          pair.getReserves()
        ])

        const t0 = new ethers.Contract(token0, erc20ABI, provider)
        const t1 = new ethers.Contract(token1, erc20ABI, provider)

        let symbol0 = "TOKEN0"
        let symbol1 = "TOKEN1"

        try { symbol0 = await t0.symbol() } catch {}
        try { symbol1 = await t1.symbol() } catch {}

        const r0 = Number(ethers.formatUnits(reserves[0], 18))
        const r1 = Number(ethers.formatUnits(reserves[1], 18))

        const logs = await querySwapLogsChunked(pair, fromBlock, currentBlock)

        let volume = 0
        for (const log of logs as any[]) {
          const a0in = Number(ethers.formatUnits(log.args.amount0In ?? 0n, 18))
          const a1in = Number(ethers.formatUnits(log.args.amount1In ?? 0n, 18))
          const a0out = Number(ethers.formatUnits(log.args.amount0Out ?? 0n, 18))
          const a1out = Number(ethers.formatUnits(log.args.amount1Out ?? 0n, 18))
          volume += a0in + a1in + a0out + a1out
        }

        const price = r0 > 0 && r1 > 0 ? r1 / r0 : 0
        const tvl = r0 + r1

        return {
          name: `${symbol0} / ${symbol1}`,
          pair: String(pairAddress),
          token0: {
            address: String(token0),
            symbol: String(symbol0),
            logo: (tokens as any)?.[String(token0)]?.logo || null,
            reserve: r0
          },
          token1: {
            address: String(token1),
            symbol: String(symbol1),
            logo: (tokens as any)?.[String(token1)]?.logo || null,
            reserve: r1
          },
          price,
          tvl,
          volume,
          trades: logs.length
        }
      })
    )

    res.status(200).json(markets)
  } catch (e: any) {
    res.status(500).json({ error: e?.message || "failed to load pairs" })
  }
}
