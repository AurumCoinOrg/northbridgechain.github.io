import Head from "next/head"
import { useRouter } from "next/router"
import { useEffect,useMemo,useState } from "react"
import { ethers } from "ethers"

const RPC_URL =
  (typeof window !== "undefined" ? window.location.origin : "https://northbridgechain.com") + "/api/rpc"

const PAIR_ABI = [
  "function getReserves() view returns (uint112 reserve0,uint112 reserve1,uint32 blockTimestampLast)",
  "function token0() view returns (address)",
  "function token1() view returns (address)",
  "function totalSupply() view returns (uint256)"
]

function fmt(v:any, maxFrac=6){
  const n = Number(v || 0)
  if(!Number.isFinite(n)) return "0"
  return n.toLocaleString(undefined,{maximumFractionDigits:maxFrac})
}

function shortAddr(v?:string|null){
  const s = String(v || "")
  if(!s) return ""
  if(s.length <= 18) return s
  return s.slice(0,10) + "..." + s.slice(-8)
}

function getLocalTokenLogo(symbol?:string|null){
  const s = String(symbol || "").toUpperCase()
  if(s === "NBCX") return "/tokens/nbcx.svg"
  if(s === "WNBCX") return "/tokens/wnbcx.svg"
  return ""
}

function TokenLogo({symbol,src,overlap}:{symbol?:string|null,src?:string|null,overlap?:boolean}){
  const resolved = getLocalTokenLogo(symbol) || src || ""

  if(!resolved){
    return(
      <div style={{
        width:40,
        height:40,
        borderRadius:999,
        background:"var(--surface-3)",
        border:"1px solid var(--border-color)",
        marginLeft: overlap ? -12 : 0,
        boxShadow:"0 4px 12px rgba(0,0,0,0.10)"
      }} />
    )
  }

  return(
    <img
      src={resolved}
      alt={symbol || ""}
      style={{
        width:40,
        height:40,
        borderRadius:999,
        objectFit:"cover",
        border:"2px solid var(--surface-2)",
        background:"var(--surface-2)",
        marginLeft: overlap ? -12 : 0,
        boxShadow:"0 4px 12px rgba(0,0,0,0.10)"
      }}
    />
  )
}

function card(){
  return{
    padding:18,
    borderRadius:18,
    border:"1px solid var(--border-color)",
    background:"var(--surface-2)",
    boxShadow:"0 10px 24px rgba(0,0,0,0.08)"
  }
}

function metricCard(){
  return{
    padding:"14px 16px",
    borderRadius:16,
    border:"1px solid var(--border-color)",
    background:"var(--surface-3)"
  }
}

function primaryBtn(){
  return{
    display:"inline-flex",
    alignItems:"center",
    justifyContent:"center",
    padding:"10px 16px",
    borderRadius:12,
    border:"1px solid rgba(122,162,255,0.45)",
    background:"linear-gradient(90deg, rgba(86,91,255,0.9) 0%, rgba(87,166,255,0.9) 100%)",
    color:"white",
    textDecoration:"none",
    fontWeight:700,
    boxShadow:"0 10px 24px rgba(53,112,255,0.18)"
  }
}

function ghostBtn(){
  return{
    display:"inline-flex",
    alignItems:"center",
    justifyContent:"center",
    padding:"10px 16px",
    borderRadius:12,
    border:"1px solid var(--border-color)",
    background:"var(--surface-3)",
    color:"var(--text-main)",
    textDecoration:"none",
    fontWeight:700
  }
}

function th(): React.CSSProperties {
  return {
    textAlign:"left",
    padding:"12px 14px",
    fontSize:13,
    opacity:0.75
  }
}

function td(): React.CSSProperties {
  return {
    padding:"12px 14px",
    fontSize:14
  }
}

function calcPrice(a:any,b:any){
  const nA = Number(a || 0)
  const nB = Number(b || 0)
  if(!nA || !nB) return "0"
  return (nB / nA).toFixed(6)
}

function calcInversePrice(a:any,b:any){
  const nA = Number(a || 0)
  const nB = Number(b || 0)
  if(!nA || !nB) return "0"
  return (nA / nB).toFixed(6)
}

function calcTVL(a:any,b:any){
  const nA = Number(a || 0)
  const nB = Number(b || 0)
  return (nA + nB).toLocaleString(undefined,{maximumFractionDigits:2})
}

function latestTradeSummary(trades:any[]){
  if(!trades.length) return "-"
  const t = trades[0]
  const side = String(t?.side || "")
  const amount = String(t?.amount || "0")
  const price = String(t?.price || "0")
  return `${side} ${amount} @ ${price}`
}

function tradeBadge(isBuy:boolean){
  return {
    display:"inline-flex",
    alignItems:"center",
    justifyContent:"center",
    padding:"6px 10px",
    borderRadius:999,
    fontSize:12,
    fontWeight:800,
    border:isBuy ? "1px solid rgba(34,197,94,0.30)" : "1px solid rgba(239,68,68,0.30)",
    background:isBuy ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
    color:isBuy ? "#16a34a" : "#dc2626"
  } as React.CSSProperties
}



function tradePrices(trades:any[]){
  return trades
    .map((t:any) => Number(t?.price || 0))
    .filter((n:number) => Number.isFinite(n) && n > 0)
}

function recentTradeLastPrice(trades:any[]){
  const xs = tradePrices(trades)
  if(!xs.length) return "-"
  return xs[0].toFixed(6)
}

function recentTradeHigh(trades:any[]){
  const xs = tradePrices(trades)
  if(!xs.length) return "-"
  return Math.max(...xs).toFixed(6)
}

function recentTradeLow(trades:any[]){
  const xs = tradePrices(trades)
  if(!xs.length) return "-"
  return Math.min(...xs).toFixed(6)
}

function recentTradeAvg(trades:any[]){
  const xs = tradePrices(trades)
  if(!xs.length) return "-"
  const avg = xs.reduce((a:number,b:number)=>a+b,0) / xs.length
  return avg.toFixed(6)
}

function recentTradeRangeWidth(trades:any[]){
  const xs = tradePrices(trades)
  if(xs.length < 2) return 100
  const hi = Math.max(...xs)
  const lo = Math.min(...xs)
  if(hi <= 0) return 100
  return Math.max(8, Math.min(100, ((hi - lo) / hi) * 100))
}

export default function PoolDetailPage(){
  const router = useRouter()
  const pairParam = String(router.query.pair || "").toLowerCase()
  const provider = useMemo(() => new ethers.JsonRpcProvider(RPC_URL), [])

  const [meta,setMeta] = useState<any>(null)

  const [loading,setLoading] = useState(true)
  const [err,setErr] = useState("")
  const [data,setData] = useState<any>(null)
  const [trades,setTrades] = useState<any[]>([])
  const [pool24hVolume,setPool24hVolume] = useState("0")
  const [buyCount,setBuyCount] = useState(0)
  const [sellCount,setSellCount] = useState(0)
  const [liveStatus,setLiveStatus] = useState("Refreshing")
  const [lastUpdated,setLastUpdated] = useState(0)
  const [isMobile,setIsMobile] = useState(false)
  const [metaLoading,setMetaLoading] = useState(true)

  async function loadPoolData(){
    if(!meta) return
    try{
      setLoading(true)
      setErr("")
      setLiveStatus("Refreshing")

      const pair = new ethers.Contract(meta.pair, PAIR_ABI, provider)

      const [token0, token1, reserves, totalSupply] = await Promise.all([
        pair.token0(),
        pair.token1(),
        pair.getReserves(),
        pair.totalSupply()
      ])

      let reserveA = 0n
      let reserveB = 0n

      if(String(token0).toLowerCase() === String(meta.tokenA.address).toLowerCase()){
        reserveA = BigInt(reserves[0])
        reserveB = BigInt(reserves[1])
      }else if(String(token1).toLowerCase() === String(meta.tokenA.address).toLowerCase()){
        reserveA = BigInt(reserves[1])
        reserveB = BigInt(reserves[0])
      }else{
        reserveA = BigInt(reserves[0])
        reserveB = BigInt(reserves[1])
      }

      const reserveANum = Number(ethers.formatUnits(reserveA,18))
      const reserveBNum = Number(ethers.formatUnits(reserveB,18))

      setData({
        reserveA: reserveANum,
        reserveB: reserveBNum,
        lpSupply: Number(ethers.formatUnits(BigInt(totalSupply),18))
      })

      const r = await fetch("/api/trades")
      const allTrades = await r.json()
      const nextTrades = Array.isArray(allTrades)
        ? allTrades.filter((t:any) => String(t.pair || "").toLowerCase() === String(meta.pair).toLowerCase()).slice(0,15)
        : []

      setTrades(nextTrades)

      const now = Math.floor(Date.now() / 1000)
      const cutoff = now - 86400

      let vol = 0
      let buys = 0
      let sells = 0

      for(const t of nextTrades){
        const ts = Number(t?.timestamp || 0)
        const amt = Number(t?.amountNum || 0)
        if(ts >= cutoff && Number.isFinite(amt)) vol += amt
        if(String(t?.side || "").toLowerCase() === "buy") buys += 1
        if(String(t?.side || "").toLowerCase() === "sell") sells += 1
      }

      setPool24hVolume(vol.toLocaleString(undefined,{maximumFractionDigits:2}))
      setBuyCount(buys)
      setSellCount(sells)
      setLastUpdated(Date.now())
      setLiveStatus("Live")
    }catch(e:any){
      setErr(e?.message || "Failed to load pool")
      setLiveStatus("Error")
    }finally{
      setLoading(false)
    }
  }


  useEffect(() => {
    function onResize(){
      setIsMobile(window.innerWidth <= 700)
    }
    onResize()
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])

  useEffect(() => {
    async function loadMeta(){
      if(!pairParam){
        setMeta(null)
        setMetaLoading(false)
        return
      }

      try{
        setMetaLoading(true)
        const r = await fetch("/api/pairs")
        const data = await r.json()
        const found = Array.isArray(data)
          ? data.find((x:any) => String(x?.pair || "").toLowerCase() === pairParam)
          : null

        if(found){
          setMeta({
            name: String(found?.name || `${found?.token0?.symbol || "TOKEN0"} / ${found?.token1?.symbol || "TOKEN1"}`),
            pair: String(found?.pair || ""),
            tokenA: {
              symbol: String(found?.token0?.symbol || "TOKEN0"),
              address: String(found?.token0?.address || "")
            },
            tokenB: {
              symbol: String(found?.token1?.symbol || "TOKEN1"),
              address: String(found?.token1?.address || "")
            }
          })
        }else{
          setMeta(null)
        }
      }catch{
        setMeta(null)
      }finally{
        setMetaLoading(false)
      }
    }

    loadMeta()
  }, [pairParam])

  useEffect(() => {
    if(!meta) return

    loadPoolData()

    const t = setInterval(() => {
      loadPoolData()
    }, 10000)

    function onVisible(){
      if(document.visibilityState === "visible"){
        loadPoolData()
      }
    }

    document.addEventListener("visibilitychange", onVisible)

    return () => {
      clearInterval(t)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [meta,provider])

  if(metaLoading){
    return(
      <main style={{maxWidth:1100,margin:isMobile ? "20px auto" : "40px auto",padding:isMobile ? 14 : 20}}>
        <Head><title>Loading Pool</title></Head>
        <div style={card()}>
          <h1 style={{marginTop:0}}>Loading pool…</h1>
        </div>
      </main>
    )
  }

  if(!meta){
    return(
      <main style={{maxWidth:1100,margin:isMobile ? "20px auto" : "40px auto",padding:isMobile ? 14 : 20}}>
        <Head><title>Pool Not Found</title></Head>
        <div style={card()}>
          <h1 style={{marginTop:0}}>Pool not found</h1>
          <div style={{opacity:0.72}}>The selected pool is not in the DEX registry.</div>
          <div style={{marginTop:16}}>
            <a href="/markets" style={ghostBtn()}>Back to Markets</a>
          </div>
        </div>
      </main>
    )
  }

  return(
    <>
      <Head>
        <title>{meta.name} Pool</title>
      </Head>

      <main style={{maxWidth:1100,margin:isMobile ? "20px auto" : "40px auto",padding:isMobile ? 14 : 20}}>
        <div style={{display:"flex",alignItems:isMobile ? "flex-start" : "center",justifyContent:"space-between",gap:16,flexWrap:"wrap",marginBottom:24}}>
          <div style={{display:"flex",alignItems:"center",gap:14,minWidth:0,flex:"1 1 auto"}}>
            <div style={{display:"flex",alignItems:"center",paddingLeft:10}}>
              <TokenLogo symbol={meta.tokenA.symbol} src={undefined} />
              <TokenLogo symbol={meta.tokenB.symbol} src={undefined} overlap />
            </div>

            <div style={{minWidth:0,flex:"1 1 auto"}}>
              <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
                <h1 style={{margin:"0 0 6px",fontSize:isMobile ? 28 : 36,lineHeight:1.05}}>
                  {meta.name}
                </h1>
                <span style={poolStatusBadge(liveStatus === "Live" ? "live" : liveStatus === "Refreshing" ? "refreshing" : "error")}>
                  {liveStatus}
                </span>
              </div>
              <div style={{opacity:0.68,fontSize:13,wordBreak:"break-word"}}>
                {shortAddr(meta.pair)} {lastUpdated ? `• Updated ${relativePoolMs(lastUpdated)}` : ""}
              </div>
            </div>
          </div>

          <div style={{display:"grid",gridTemplateColumns:isMobile ? "1fr" : "repeat(4,max-content)",gap:10,alignItems:"start",width:isMobile ? "100%" : "auto"}}>
            <a href={`/swap?pair=${meta.pair}`} style={primaryBtn()}>Trade</a>
            <a href={`/chart?pair=${meta.pair}`} style={ghostBtn()}>Chart</a>
            <a href={`/contract/${meta.pair}`} style={ghostBtn()}>Contract</a>
            <a href="/markets" style={ghostBtn()}>Back</a>
          </div>
        </div>

        {err ? (
          <div style={{
            ...card(),
            marginBottom:18,
            background:"rgba(239,68,68,0.10)",
            border:"1px solid rgba(239,68,68,0.24)",
            color:"var(--text-main)"
          }}>
            {err}
          </div>
        ) : null}

        <div style={{
          display:"grid",
          gridTemplateColumns:isMobile ? "1fr 1fr" : "repeat(auto-fit,minmax(220px,1fr))",
          gap:isMobile ? 12 : 16,
          marginBottom:22
        }}>
          <div style={metricCard()}>
            <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Reserve {meta.tokenA.symbol}</div>
            <div style={{fontSize:22,fontWeight:800}}>{loading ? "Loading..." : fmt(data?.reserveA)}</div>
          </div>

          <div style={metricCard()}>
            <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Reserve {meta.tokenB.symbol}</div>
            <div style={{fontSize:22,fontWeight:800}}>{loading ? "Loading..." : fmt(data?.reserveB)}</div>
          </div>

          <div style={metricCard()}>
            <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Price</div>
            <div style={{fontSize:22,fontWeight:800}}>
              {loading ? "Loading..." : `${calcPrice(data?.reserveA, data?.reserveB)} ${meta.tokenB.symbol}`}
            </div>
          </div>

          <div style={metricCard()}>
            <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Inverse Price</div>
            <div style={{fontSize:22,fontWeight:800}}>
              {loading ? "Loading..." : `${calcInversePrice(data?.reserveA, data?.reserveB)} ${meta.tokenA.symbol}`}
            </div>
          </div>

          <div style={metricCard()}>
            <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>TVL (approx)</div>
            <div style={{fontSize:22,fontWeight:800}}>
              {loading ? "Loading..." : `$${calcTVL(data?.reserveA, data?.reserveB)}`}
            </div>
          </div>

          <div style={metricCard()}>
            <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>LP Supply</div>
            <div style={{fontSize:22,fontWeight:800}}>
              {loading ? "Loading..." : fmt(data?.lpSupply)}
            </div>
          </div>

          <div style={metricCard()}>
            <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>24h Volume</div>
            <div style={{fontSize:22,fontWeight:800}}>
              {loading ? "Loading..." : `$${pool24hVolume}`}
            </div>
          </div>

          <div style={metricCard()}>
            <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Buys / Sells</div>
            <div style={{fontSize:22,fontWeight:800}}>
              {loading ? "Loading..." : `${buyCount} / ${sellCount}`}
            </div>
          </div>

          <div style={metricCard()}>
            <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Latest Trade</div>
            <div style={{fontSize:18,fontWeight:800}}>
              {loading ? "Loading..." : latestTradeSummary(trades)}
            </div>
          </div>
        </div>

        <div style={card()}>
          <h2 style={{marginTop:0}}>Pool Details</h2>
          <div style={{
            display:"grid",
            gridTemplateColumns:isMobile ? "1fr" : "repeat(auto-fit,minmax(240px,1fr))",
            gap:14
          }}>
            <div>
              <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Pair Address</div>
              <div style={{fontFamily:'ui-monospace, SFMono-Regular, Menlo, monospace',wordBreak:"break-word"}}>{meta.pair}</div>
            </div>
            <div>
              <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Token A</div>
              <div style={mobilePoolTitle(isMobile)}>{meta.tokenA.symbol}</div>
              <div style={{opacity:0.72,fontSize:12,marginTop:4,wordBreak:"break-word"}}>{meta.tokenA.address}</div>
            </div>
            <div>
              <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Token B</div>
              <div style={mobilePoolTitle(isMobile)}>{meta.tokenB.symbol}</div>
              <div style={{opacity:0.72,fontSize:12,marginTop:4,wordBreak:"break-word"}}>{meta.tokenB.address}</div>
            </div>
          </div>
        </div>

        <div style={{marginTop:24,...card()}}>
          <h2 style={{marginTop:0}}>Recent Trade Summary</h2>

          <div style={{
            display:"grid",
            gridTemplateColumns:isMobile ? "1fr 1fr" : "repeat(auto-fit,minmax(180px,1fr))",
            gap:12,
            marginTop:16
          }}>
            <div style={metricCard()}>
              <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Last Price</div>
              <div style={{fontSize:22,fontWeight:800}}>
                {trades.length ? recentTradeLastPrice(trades) : "-"}
              </div>
            </div>

            <div style={metricCard()}>
              <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Recent High</div>
              <div style={{fontSize:22,fontWeight:800}}>
                {trades.length ? recentTradeHigh(trades) : "-"}
              </div>
            </div>

            <div style={metricCard()}>
              <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Recent Low</div>
              <div style={{fontSize:22,fontWeight:800}}>
                {trades.length ? recentTradeLow(trades) : "-"}
              </div>
            </div>

            <div style={metricCard()}>
              <div style={{fontSize:12,opacity:0.68,marginBottom:6}}>Average Price</div>
              <div style={{fontSize:22,fontWeight:800}}>
                {trades.length ? recentTradeAvg(trades) : "-"}
              </div>
            </div>
          </div>

          <div style={{
            marginTop:16,
            padding:"14px 16px",
            borderRadius:16,
            border:"1px solid var(--border-color)",
            background:"var(--surface-3)"
          }}>
            <div style={{fontSize:12,opacity:0.68,marginBottom:8}}>Recent Price Range</div>
            <div style={{
              position:"relative",
              height:12,
              borderRadius:999,
              background:"var(--surface-2)",
              overflow:"hidden",
              border:"1px solid var(--border-color)"
            }}>
              <div style={{
                position:"absolute",
                left:0,
                top:0,
                bottom:0,
                width:`${recentTradeRangeWidth(trades)}%`,
                background:"linear-gradient(90deg, rgba(86,91,255,0.9) 0%, rgba(87,166,255,0.9) 100%)"
              }} />
            </div>
            <div style={{display:"flex",justifyContent:"space-between",gap:12,marginTop:8,fontSize:12,opacity:0.72}}>
              <span>Low: {trades.length ? recentTradeLow(trades) : "-"}</span>
              <span>High: {trades.length ? recentTradeHigh(trades) : "-"}</span>
            </div>
          </div>
        </div>

        <div style={{marginTop:24,...card()}}>
          <h2 style={{marginTop:0}}>Recent Trades</h2>

          <div style={{
            border:"1px solid var(--border-color)",
            borderRadius:16,
            overflow:"hidden",
            background:"var(--surface-2)",
            marginTop:16
          }}>
            <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile ? 620 : "100%"}}>
              <thead style={{background:"var(--surface-3)"}}>
                <tr>
                  <th style={th()}>Side</th>
                  <th style={th()}>Amount</th>
                  <th style={th()}>Price</th>
                  <th style={th()}>Tx</th>
                </tr>
              </thead>
              <tbody>
                {trades.length ? trades.map((t:any,i:number)=>(
                  <tr key={t.tx + ":" + i} style={{borderTop:"1px solid var(--border-color)"}}>
                    <td style={td()}><span style={tradeBadge(String(t.side || "").toLowerCase() === "buy")}>{t.side}</span></td>
                    <td style={td()}>{t.amount}</td>
                    <td style={td()}>{t.price}</td>
                    <td style={td()}>
                      <a href={t.href || "#"} style={{color:"var(--text-main)",textDecoration:"none"}}>
                        {t.shortTx || shortAddr(t.tx)}
                      </a>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} style={{padding:"14px",opacity:0.7}}>
                      No recent trades found yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </>
  )
}


function relativePoolMs(ts:number){
const diff = Math.max(0, Date.now() - Number(ts || 0))
const sec = Math.floor(diff / 1000)
if(sec < 60) return `${sec}s ago`
const min = Math.floor(sec / 60)
if(min < 60) return `${min}m ago`
const hr = Math.floor(min / 60)
return `${hr}h ago`
}

function poolStatusBadge(kind:"live"|"refreshing"|"error"){
if(kind === "live"){
  return {
    display:"inline-flex",
    alignItems:"center",
    justifyContent:"center",
    padding:"6px 10px",
    borderRadius:999,
    fontSize:12,
    fontWeight:800,
    border:"1px solid rgba(34,197,94,0.30)",
    background:"rgba(34,197,94,0.12)",
    color:"#16a34a"
  } as React.CSSProperties
}
if(kind === "refreshing"){
  return {
    display:"inline-flex",
    alignItems:"center",
    justifyContent:"center",
    padding:"6px 10px",
    borderRadius:999,
    fontSize:12,
    fontWeight:800,
    border:"1px solid rgba(245,158,11,0.30)",
    background:"rgba(245,158,11,0.12)",
    color:"#d97706"
  } as React.CSSProperties
}
return {
  display:"inline-flex",
  alignItems:"center",
  justifyContent:"center",
  padding:"6px 10px",
  borderRadius:999,
  fontSize:12,
  fontWeight:800,
  border:"1px solid rgba(239,68,68,0.30)",
  background:"rgba(239,68,68,0.12)",
  color:"#dc2626"
} as React.CSSProperties
}


function mobilePoolTitle(isMobile:boolean): React.CSSProperties {
  return {
    fontSize:isMobile ? 16 : 18,
    fontWeight:800,
    lineHeight:1.15
  }
}
