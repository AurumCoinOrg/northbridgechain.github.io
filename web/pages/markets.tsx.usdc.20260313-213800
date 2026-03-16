import Head from "next/head"
import { useEffect,useState } from "react"

export default function Markets(){

const [pairs,setPairs]=useState<any[]>([])
const [sortBy,setSortBy]=useState("volume")
const [query,setQuery]=useState("")

const [trades,setTrades]=useState<any[]>([])
const [trades24hVolume,setTrades24hVolume]=useState("0")
const [liveStatus,setLiveStatus]=useState("Refreshing")
const [lastUpdated,setLastUpdated]=useState(0)
const [refreshError,setRefreshError]=useState("")
const [isMobile,setIsMobile]=useState(false)

async function loadTrades(){
try{
setLiveStatus("Refreshing")
const r = await fetch("/api/trades")
const data = await r.json()
const next = Array.isArray(data) ? data : []
setTrades(next)

const now = Math.floor(Date.now() / 1000)
const cutoff = now - 86400
const vol = next.reduce((sum:number, t:any) => {
  const ts = Number(t?.timestamp || 0)
  const amt = Number(t?.amountNum || 0)
  return ts >= cutoff && Number.isFinite(amt) ? sum + amt : sum
}, 0)

setTrades24hVolume(vol.toLocaleString(undefined,{maximumFractionDigits:2}))
setLastUpdated(Date.now())
setRefreshError("")
setLiveStatus("Live")
}catch(e:any){
setRefreshError(e?.message || "Refresh failed")
setLiveStatus("Error")
}
}

async function loadPairs(){
try{
const r = await fetch("/api/pairs")
const data = await r.json()
setPairs(Array.isArray(data) ? data : [])
}catch(e){}
}


useEffect(()=>{
function onResize(){
  setIsMobile(window.innerWidth <= 700)
}
onResize()
window.addEventListener("resize", onResize)
return () => window.removeEventListener("resize", onResize)
},[])

useEffect(()=>{
function refreshAll(){
  loadPairs()
  loadTrades()
}

refreshAll()

const t = setInterval(refreshAll, 15000)

function onVisible(){
  if(document.visibilityState === "visible"){
    refreshAll()
  }
}

document.addEventListener("visibilitychange", onVisible)

return () => {
  clearInterval(t)
  document.removeEventListener("visibilitychange", onVisible)
}

},[])



const totalDexTVL = pairs.reduce((sum,p)=>sum + pairTVLNum(p),0)

const totalVolume24h = pairs.reduce((sum,p)=>{
  return sum + pairVolume24hNum(trades,p.name)
},0)

const latestActivity = trades.length
  ? relativeTradeTime(trades[0]?.timestamp)
  : "No activity"


const filteredPairs = pairs.filter((p) => {
const q = query.trim().toLowerCase()
if(!q) return true

const name = String(p?.name || "").toLowerCase()
const pair = String(p?.pair || "").toLowerCase()
const s0 = String(p?.token0?.symbol || "").toLowerCase()
const s1 = String(p?.token1?.symbol || "").toLowerCase()

return name.includes(q) || pair.includes(q) || s0.includes(q) || s1.includes(q)
})

const sortedPairs = [...filteredPairs].sort((a,b) => {
if(sortBy === "alphabetical"){
  return String(a?.name || "").localeCompare(String(b?.name || ""))
}

if(sortBy === "tvl"){
  return pairTVLNum(b) - pairTVLNum(a)
}

if(sortBy === "activity"){
  return latestTradeTimestamp(trades, b.name) - latestTradeTimestamp(trades, a.name)
}

return pairVolume24hNum(trades, b.name) - pairVolume24hNum(trades, a.name)
})

const liquidityLeaders = [...pairs]
.sort((a,b) => pairTVLNum(b) - pairTVLNum(a))
.slice(0,5)

const activeLeaders = [...pairs]
.sort((a,b) => latestTradeTimestamp(trades, b.name) - latestTradeTimestamp(trades, a.name))
.slice(0,5)

const gainers = [...pairs]
.filter((p) => hasPriceChange(trades, p.name))
.sort((a,b) => pairPriceChangeNum(trades, b.name) - pairPriceChangeNum(trades, a.name))
.slice(0,5)

const losers = [...pairs]
.filter((p) => hasPriceChange(trades, p.name))
.sort((a,b) => pairPriceChangeNum(trades, a.name) - pairPriceChangeNum(trades, b.name))
.slice(0,5)

const totalTrades = trades.length

const activePairs24h = pairs.filter((p) => pairVolume24hNum(trades, p.name) > 0).length

const biggestMover = [...pairs]
.filter((p) => hasPriceChange(trades, p.name))
.sort((a,b) => Math.abs(pairPriceChangeNum(trades, b.name)) - Math.abs(pairPriceChangeNum(trades, a.name)))
[0] || null

const mostActivePair = [...pairs]
.sort((a,b) => pairVolume24hNum(trades, b.name) - pairVolume24hNum(trades, a.name))
[0] || null

const avgPoolTVL = pairs.length
  ? totalDexTVL / pairs.length
  : 0

return(
<>
<Head>
<title>Northbridge Markets</title>
</Head>

<main style={{maxWidth:1100,margin:isMobile ? "20px auto" : "40px auto",padding:isMobile ? 14 : 20}}>

<div style={{display:"flex",alignItems:isMobile ? "flex-start" : "center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
<h1 style={{margin:0,fontSize:isMobile ? 28 : 36,lineHeight:1.05}}>Northbridge Markets</h1>
<div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",width:isMobile ? "100%" : "auto"}}>
  <span style={statusBadge(liveStatus === "Live" ? "live" : liveStatus === "Refreshing" ? "refreshing" : "error")}>
    {liveStatus}
  </span>
  <span style={{fontSize:12,opacity:0.72}}>
    {lastUpdated ? `Updated ${relativeMs(lastUpdated)}` : "Waiting for data"}
  </span>
</div>
</div>

<div style={{
display:"grid",
gridTemplateColumns:isMobile ? "1fr" : "repeat(auto-fit,minmax(220px,1fr))",
gap:isMobile ? 12 : 16,
marginTop:18,
marginBottom:28
}}>
  <div style={widgetCard()}>
    <div style={{fontSize:13,opacity:0.7}}>Total DEX TVL</div>
    <div style={{fontSize:26,fontWeight:800}}>
      ${totalDexTVL.toLocaleString(undefined,{maximumFractionDigits:2})}
    </div>
  </div>

  <div style={widgetCard()}>
    <div style={{fontSize:13,opacity:0.7}}>24h Volume</div>
    <div style={{fontSize:26,fontWeight:800}}>
      ${totalVolume24h.toLocaleString(undefined,{maximumFractionDigits:2})}
    </div>
  </div>

  <div style={widgetCard()}>
    <div style={{fontSize:13,opacity:0.7}}>Tracked Pools</div>
    <div style={{fontSize:26,fontWeight:800}}>
      {pairs.length}
    </div>
  </div>

  <div style={widgetCard()}>
    <div style={{fontSize:13,opacity:0.7}}>Latest Activity</div>
    <div style={{fontSize:26,fontWeight:800}}>
      {latestActivity}
    </div>
  </div>
</div>


<div style={{opacity:0.7,marginBottom:20}}>
Live trading markets on Northbridge Chain
</div>

<div style={{
display:"grid",
gridTemplateColumns:isMobile ? "1fr" : "repeat(auto-fit,minmax(200px,1fr))",
gap:isMobile ? 12 : 14,
marginBottom:22
}}>
  <div style={overviewCard()}>
    <div style={overviewLabel()}>Total Trades</div>
    <div style={overviewValue()}>{totalTrades}</div>
  </div>

  <div style={overviewCard()}>
    <div style={overviewLabel()}>Active Pairs (24h)</div>
    <div style={overviewValue()}>{activePairs24h}</div>
  </div>

  <div style={overviewCard()}>
    <div style={overviewLabel()}>Biggest Mover</div>
    <div style={overviewValueSmall()}>
      {biggestMover ? biggestMover.name : "—"}
    </div>
    <div style={{marginTop:6}}>
      {biggestMover ? (
        <span style={changePill(pairPriceChangeNum(trades, biggestMover.name) >= 0)}>
          {pairPriceChange(trades, biggestMover.name)}
        </span>
      ) : (
        <span style={{opacity:0.68}}>Not enough trades</span>
      )}
    </div>
  </div>

  <div style={overviewCard()}>
    <div style={overviewLabel()}>Most Active Pair</div>
    <div style={overviewValueSmall()}>
      {mostActivePair ? mostActivePair.name : "—"}
    </div>
    <div style={{marginTop:6,opacity:0.72}}>
      {mostActivePair ? pairVolume24h(trades, mostActivePair.name) : "0"}
    </div>
  </div>

  <div style={overviewCard()}>
    <div style={overviewLabel()}>Average Pool TVL</div>
    <div style={overviewValue()}>
      ${avgPoolTVL.toLocaleString(undefined,{maximumFractionDigits:2})}
    </div>
  </div>
</div>

<div style={{
display:"grid",
gridTemplateColumns:isMobile ? "1fr 1fr" : "repeat(auto-fit,minmax(220px,1fr))",
gap:isMobile ? 10 : 16,
marginBottom:30
}}>
<Card title="Total Pools" value={pairs.length}/>
<Card title="Markets" value="Live"/>
<Card title="DEX Status" value="Active"/>
<Card title="Approx TVL" value={`$${totalDexTVL.toLocaleString(undefined,{maximumFractionDigits:2})}`}/>
<Card title="24h Volume" value={trades24hVolume}/>
</div>

<div style={{display:"flex",alignItems:isMobile ? "stretch" : "center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
<h2 style={{margin:0}}>Available Pools</h2>

<div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
  <input
    value={query}
    onChange={(e)=>setQuery(e.target.value)}
    placeholder="Search pair, symbol, or address"
    style={{
      minWidth:isMobile ? "100%" : 260,
      width:isMobile ? "100%" : "auto",
      padding:"10px 12px",
      borderRadius:12,
      border:"1px solid var(--border-color)",
      background:"var(--surface-2)",
      color:"var(--text-main)",
      outline:"none"
    }}
  />

  <div style={{fontSize:13,opacity:0.72}}>Sort by</div>

  <select
    value={sortBy}
    onChange={(e)=>setSortBy(e.target.value)}
    style={{
      padding:"10px 12px",
      borderRadius:12,
      border:"1px solid var(--border-color)",
      background:"var(--surface-2)",
      color:"var(--text-main)"
    }}
  >
    <option value="volume">24h Volume</option>
    <option value="tvl">TVL</option>
    <option value="activity">Latest Activity</option>
    <option value="alphabetical">Alphabetical</option>
  </select>
</div>
</div>

<div style={{
display:"grid",
gridTemplateColumns:isMobile ? "1fr" : "repeat(auto-fit,minmax(320px,1fr))",
gap:isMobile ? 12 : 16,
marginTop:20,
marginBottom:28
}}>
  <div style={widgetCard()}>
    <div style={widgetTitle()}>Top Gainers (24h)</div>
    <div style={{display:"grid",gap:10}}>
      {gainers.length ? gainers.map((p,i)=>(
        <a
          key={p.pair}
          href={`/pool/${p.pair}`}
          style={leaderRow()}
        >
          <div style={{display:"flex",alignItems:"center",gap:10,minWidth:0,flex:"1 1 auto"}}>
            <div style={rankBadge()}>{i+1}</div>
            <div style={{minWidth:0}}>
              <div style={mobileCardTitle(isMobile)}>{p.name}</div>
              <div style={{fontSize:12,opacity:0.68}}>{shortAddr(p.pair)}</div>
            </div>
          </div>
          <div style={changePill(pairPriceChangeNum(trades, p.name) >= 0)}>
            {pairPriceChange(trades, p.name)}
          </div>
        </a>
      )) : (
        <div style={{opacity:0.7}}>Not enough trades yet.</div>
      )}
    </div>
  </div>

  <div style={widgetCard()}>
    <div style={widgetTitle()}>Top Losers (24h)</div>
    <div style={{display:"grid",gap:10}}>
      {losers.length ? losers.map((p,i)=>(
        <a
          key={p.pair}
          href={`/pool/${p.pair}`}
          style={leaderRow()}
        >
          <div style={{display:"flex",alignItems:"center",gap:10,minWidth:0,flex:"1 1 auto"}}>
            <div style={rankBadge()}>{i+1}</div>
            <div style={{minWidth:0}}>
              <div style={mobileCardTitle(isMobile)}>{p.name}</div>
              <div style={{fontSize:12,opacity:0.68}}>{shortAddr(p.pair)}</div>
            </div>
          </div>
          <div style={changePill(pairPriceChangeNum(trades, p.name) >= 0)}>
            {pairPriceChange(trades, p.name)}
          </div>
        </a>
      )) : (
        <div style={{opacity:0.7}}>Not enough trades yet.</div>
      )}
    </div>
  </div>
</div>

<div style={{
display:"grid",
gridTemplateColumns:isMobile ? "1fr" : "repeat(auto-fit,minmax(320px,1fr))",
gap:isMobile ? 12 : 16,
marginTop:20,
marginBottom:28
}}>
  <div style={widgetCard()}>
    <div style={widgetTitle()}>Liquidity Leaderboard</div>
    <div style={{display:"grid",gap:10}}>
      {liquidityLeaders.length ? liquidityLeaders.map((p,i)=>(
        <a
          key={p.pair}
          href={`/pool/${p.pair}`}
          style={leaderRow()}
        >
          <div style={{display:"flex",alignItems:"center",gap:10,minWidth:0,flex:"1 1 auto"}}>
            <div style={rankBadge()}>{i+1}</div>
            <div style={{minWidth:0}}>
              <div style={mobileCardTitle(isMobile)}>{p.name}</div>
              <div style={{fontSize:12,opacity:0.68}}>{shortAddr(p.pair)}</div>
            </div>
          </div>
          <div style={{fontWeight:800}}>${pairTVL(p)}</div>
        </a>
      )) : (
        <div style={{opacity:0.7}}>No pools yet.</div>
      )}
    </div>
  </div>

  <div style={widgetCard()}>
    <div style={widgetTitle()}>Top Active Pools</div>
    <div style={{display:"grid",gap:10}}>
      {activeLeaders.length ? activeLeaders.map((p,i)=>(
        <a
          key={p.pair}
          href={`/pool/${p.pair}`}
          style={leaderRow()}
        >
          <div style={{display:"flex",alignItems:"center",gap:10,minWidth:0,flex:"1 1 auto"}}>
            <div style={rankBadge()}>{i+1}</div>
            <div style={{minWidth:0}}>
              <div style={mobileCardTitle(isMobile)}>{p.name}</div>
              <div style={{fontSize:12,opacity:0.68}}>
                {latestTradeTimestamp(trades, p.name) ? relativeTradeTime(latestTradeTimestamp(trades, p.name)) : "No recent trades"}
              </div>
            </div>
          </div>
          <div style={{fontWeight:800}}>{pairVolume24h(trades, p.name)}</div>
        </a>
      )) : (
        <div style={{opacity:0.7}}>No activity yet.</div>
      )}
    </div>
  </div>
</div>

<div style={{marginTop:14,marginBottom:4,fontSize:13,opacity:0.72}}>
Showing {sortedPairs.length} of {pairs.length} pools
</div>

<div style={{
display:"grid",
gridTemplateColumns:isMobile ? "1fr" : "repeat(auto-fit,minmax(320px,1fr))",
gap:isMobile ? 12 : 16,
marginTop:20
}}>
{sortedPairs.map((p,i)=>(
<a
key={i}
href={`/pool/${p.pair}`}
style={{textDecoration:"none",color:"inherit"}}
>
<div style={poolCard()}>

<div style={{display:"flex",alignItems:isMobile ? "flex-start" : "center",justifyContent:"space-between",gap:16,flexWrap:"wrap"}}>
  <div style={{display:"flex",alignItems:"center",gap:14,minWidth:0}}>
    <div style={{display:"flex",alignItems:"center",paddingLeft:10}}>
      <TokenLogo symbol={p.token0?.symbol} src={p.token0?.logo}/>
      <TokenLogo symbol={p.token1?.symbol} src={p.token1?.logo} overlap/>
    </div>

    <div style={{minWidth:0}}>
      <div style={{fontWeight:800,fontSize:20,lineHeight:1.1}}>
        {p.token0?.symbol || "TOKEN0"} / {p.token1?.symbol || "TOKEN1"}
      </div>
      <div style={{opacity:0.68,fontSize:13,marginTop:6,wordBreak:"break-word"}}>
        {shortAddr(p.pair)}
      </div>
    </div>
  </div>

  <a href={`/contract/${p.pair}`} style={{...ghostBtn(), width:isMobile ? "100%" : "auto", justifyContent:"center"}}>
    View Contract
  </a>
</div>

<div style={{
marginTop:18,
display:"grid",
gridTemplateColumns:isMobile ? "1fr 1fr" : "repeat(auto-fit,minmax(180px,1fr))",
gap:12
}}>
  <Metric label="Price" value={`${calcPrice(p)} ${p.token1?.symbol || ""}`} />
  <Metric label="24h Change" value={pairPriceChange(trades, p.name)} />
  <Metric label="Inverse Price" value={`${calcInversePrice(p)} ${p.token0?.symbol || ""}`} />
  <Metric label="TVL (approx)" value={`$${calcTVL(p)}`} />
  <Metric label="24h Volume" value={pairVolume24h(trades, p.name)} />
</div>

<div style={{
marginTop:18,
padding:"14px 16px",
borderRadius:16,
border:"1px solid var(--border-color)",
background:"var(--surface-3)"
}}>
  {latestTradeForPair(trades, p.name) ? (
    <div style={{display:"grid",gap:6}}>
      <div style={{fontSize:12,opacity:0.68}}>Latest Trade</div>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center",flexDirection:isMobile ? "column" : "row"}}>
        <span style={tradeBadge((latestTradeForPair(trades, p.name)?.side || "").toLowerCase() === "buy")}>
          {latestTradeForPair(trades, p.name)?.side || "-"}
        </span>
        <span style={{fontWeight:700}}>
          {latestTradeForPair(trades, p.name)?.amount || "0"}
        </span>
        <span style={{opacity:0.78}}>
          @ {latestTradeForPair(trades, p.name)?.price || "0"}
        </span>
        <span style={{opacity:0.62}}>
          {relativeTradeTime(latestTradeForPair(trades, p.name)?.timestamp)}
        </span>
      </div>
    </div>
  ) : (
    <div style={{fontSize:14,opacity:0.7}}>No recent trade yet.</div>
  )}
</div>

<div style={{marginTop:18,display:"grid",gridTemplateColumns:isMobile ? "1fr" : "repeat(3,max-content)",gap:10,alignItems:"start"}}>
<a href={`/swap?pair=${p.pair}`} style={primaryBtn()}>Trade</a>
<a href="/chart" style={ghostBtn()}>Chart</a>
<a href={`/contract/${p.pair}`} style={ghostBtn()}>Contract</a>
</div>

</div>
</a>
))}

{!sortedPairs.length ? (
  <div style={{
    padding:20,
    borderRadius:16,
    border:"1px solid var(--border-color)",
    background:"var(--surface-2)",
    color:"var(--text-main)"
  }}>
    No pools match your search.
  </div>
) : null}
</div>



<h2 style={{marginTop:40}}>Recent Trades</h2>

<div style={{
border:"1px solid var(--border-color)",
borderRadius:16,
overflow:"hidden",
background:"var(--surface-2)",
marginTop:16
}}>

<table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile ? 640 : "100%"}}>

<thead style={{background:"var(--surface-3)"}}>
<tr>
<th style={th()}>Pair</th>
<th style={th()}>Side</th>
<th style={th()}>Amount</th>
<th style={th()}>Price</th>
<th style={th()}>Tx</th>
</tr>
</thead>

<tbody>
{trades.length ? trades.slice(0,10).map((t,i)=>(
<tr key={t.tx + ":" + i} style={{borderTop:"1px solid var(--border-color)"}}>

<td style={td()}>
{t.pairName || "Pair"}
</td>

<td style={td()}>
{t.side}
</td>

<td style={td()}>
{t.amount}
</td>

<td style={td()}>
{t.price}
</td>

<td style={td()}>
<a href={t.href || "#"} style={{color:"var(--text-main)",textDecoration:"none"}}>
{t.shortTx || "View"}
</a>
</td>

</tr>
)) : (
<tr>
<td colSpan={5} style={{padding:"14px",opacity:0.7}}>
No recent trades found yet.
</td>
</tr>
)}
</tbody>

</table>

</div>


</main>
</>
)

}

function Card({title,value}:{title:string,value:any}){
return(
<div style={card()}>
<div style={{opacity:0.7,fontSize:13}}>{title}</div>
<div style={{fontSize:22,fontWeight:700,marginTop:4}}>{value}</div>
</div>
)
}

function Metric({label,value}:{label:string,value:any}){
return(
<div style={metricCard()}>
<div style={{fontSize:12,opacity:0.68,marginBottom:6}}>{label}</div>
<div style={{fontSize:18,fontWeight:800}}>{value}</div>
</div>
)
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

function fmt(v:any){
const n = Number(v || 0)
if(!Number.isFinite(n)) return "0"
return n.toLocaleString(undefined,{maximumFractionDigits:6})
}

function card(){
return{
padding:18,
borderRadius:16,
border:"1px solid var(--border-color)",
background:"var(--surface-2)"
}
}

function poolCard(){
return{
padding:26,
borderRadius:22,
border:"1px solid var(--border-color)",
background:"var(--surface-2)",
boxShadow:"0 12px 34px rgba(0,0,0,0.10)"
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

function calcPrice(p:any){
const a = Number(p?.token0?.reserve || 0)
const b = Number(p?.token1?.reserve || 0)
if(!a || !b) return "0"
return (b / a).toFixed(6)
}

function calcInversePrice(p:any){
const a = Number(p?.token0?.reserve || 0)
const b = Number(p?.token1?.reserve || 0)
if(!a || !b) return "0"
return (a / b).toFixed(6)
}

function calcTVL(p:any){
const a = Number(p?.token0?.reserve || 0)
const b = Number(p?.token1?.reserve || 0)
const tvl = a + b
return tvl.toLocaleString(undefined,{maximumFractionDigits:2})
}


function th(): React.CSSProperties {
return{
textAlign:"left",
padding:"12px 14px",
fontSize:13,
opacity:0.75
}
}

function td(): React.CSSProperties {
return{
padding:"12px 14px",
fontSize:14
}
}


function totalTVL(pairs:any[]){
const total = pairs.reduce((sum,p)=>{
  const a = Number(p?.token0?.reserve || 0)
  const b = Number(p?.token1?.reserve || 0)
  return sum + a + b
},0)

if(!Number.isFinite(total)) return "0"
return total.toLocaleString(undefined,{maximumFractionDigits:2})
}


function pairVolume24h(trades:any[], pairName:string){
const now = Math.floor(Date.now() / 1000)
const cutoff = now - 86400

const total = trades.reduce((sum:number, t:any) => {
  if((t?.pairName || "") !== pairName) return sum
  const ts = Number(t?.timestamp || 0)
  const amt = Number(t?.amountNum || 0)
  if(ts < cutoff) return sum
  if(!Number.isFinite(amt)) return sum
  return sum + amt
}, 0)

return total.toLocaleString(undefined,{maximumFractionDigits:2})
}


function latestTradeForPair(trades:any[], pairName:string){
for(const t of trades){
  if((t?.pairName || "") === pairName) return t
}
return null
}

function relativeTradeTime(ts:any){
const n = Number(ts || 0)
if(!n) return "-"
const now = Math.floor(Date.now() / 1000)
const diff = Math.max(0, now - n)

if(diff < 60) return `${diff}s ago`
if(diff < 3600) return `${Math.floor(diff/60)}m ago`
if(diff < 86400) return `${Math.floor(diff/3600)}h ago`
return `${Math.floor(diff/86400)}d ago`
}


function tradeBadge(isBuy:boolean){
return{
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
}
}


function pairVolume24hNum(trades:any[], pairName:string){
const now = Math.floor(Date.now() / 1000)
const cutoff = now - 86400

return trades.reduce((sum:number, t:any) => {
  if((t?.pairName || "") !== pairName) return sum
  const ts = Number(t?.timestamp || 0)
  const amt = Number(t?.amountNum || 0)
  if(ts < cutoff) return sum
  if(!Number.isFinite(amt)) return sum
  return sum + amt
}, 0)
}


function pairTVLNum(p:any){
const a = Number(p?.token0?.reserve || 0)
const b = Number(p?.token1?.reserve || 0)
const total = a + b
return Number.isFinite(total) ? total : 0
}


function latestTradeTimestamp(trades:any[], pairName:string){
for(const t of trades){
  if((t?.pairName || "") === pairName){
    return Number(t?.timestamp || 0)
  }
}
return 0
}


function pairTVL(p:any){
return pairTVLNum(p).toLocaleString(undefined,{maximumFractionDigits:2})
}

function widgetCard(){
return{
padding:20,
borderRadius:20,
border:"1px solid var(--border-color)",
background:"var(--surface-2)",
boxShadow:"0 10px 24px rgba(0,0,0,0.08)"
}
}

function widgetTitle(){
return{
fontSize:18,
fontWeight:800,
marginBottom:14
}
}

function leaderRow(){
return{
display:"flex",
alignItems:"center",
justifyContent:"space-between",
gap:12,
padding:"12px 14px",
borderRadius:14,
border:"1px solid var(--border-color)",
background:"var(--surface-3)",
textDecoration:"none",
color:"var(--text-main)"
}
}

function rankBadge(){
return{
width:28,
height:28,
borderRadius:999,
display:"inline-flex",
alignItems:"center",
justifyContent:"center",
fontSize:12,
fontWeight:800,
border:"1px solid var(--border-color)",
background:"var(--surface-2)"
}
}


function pairTrades24h(trades:any[], pairName:string){
const now = Math.floor(Date.now() / 1000)
const cutoff = now - 86400
return trades
  .filter((t:any) => (t?.pairName || "") === pairName && Number(t?.timestamp || 0) >= cutoff)
  .sort((a:any,b:any) => Number(a?.timestamp || 0) - Number(b?.timestamp || 0))
}

function pairPriceChangeNum(trades:any[], pairName:string){
const xs = pairTrades24h(trades, pairName)
if(xs.length < 2) return 0

const first = Number(xs[0]?.price || 0)
const last = Number(xs[xs.length - 1]?.price || 0)

if(!Number.isFinite(first) || !Number.isFinite(last) || first <= 0) return 0
return ((last - first) / first) * 100
}

function hasPriceChange(trades:any[], pairName:string){
return pairTrades24h(trades, pairName).length >= 2
}

function pairPriceChange(trades:any[], pairName:string){
const n = pairPriceChangeNum(trades, pairName)
const sign = n > 0 ? "+" : ""
return `${sign}${n.toFixed(2)}%`
}

function changePill(isUp:boolean){
return{
display:"inline-flex",
alignItems:"center",
justifyContent:"center",
padding:"6px 10px",
borderRadius:999,
fontSize:12,
fontWeight:800,
border:isUp ? "1px solid rgba(34,197,94,0.30)" : "1px solid rgba(239,68,68,0.30)",
background:isUp ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)",
color:isUp ? "#16a34a" : "#dc2626"
}
}


function overviewCard(){
return{
padding:18,
borderRadius:18,
border:"1px solid var(--border-color)",
background:"var(--surface-2)",
boxShadow:"0 10px 24px rgba(0,0,0,0.06)"
}
}

function overviewLabel(){
return{
fontSize:12,
opacity:0.68,
marginBottom:8,
textTransform:"uppercase",
letterSpacing:0.6
}
}

function overviewValue(){
return{
fontSize:26,
fontWeight:800,
lineHeight:1.1
}
}

function overviewValueSmall(){
return{
fontSize:18,
fontWeight:800,
lineHeight:1.2
}
}


function relativeMs(ts:number){
const diff = Math.max(0, Date.now() - Number(ts || 0))
const sec = Math.floor(diff / 1000)
if(sec < 60) return `${sec}s ago`
const min = Math.floor(sec / 60)
if(min < 60) return `${min}m ago`
const hr = Math.floor(min / 60)
return `${hr}h ago`
}

function statusBadge(kind:"live"|"refreshing"|"error"): React.CSSProperties {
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
  }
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
  }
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
}
}


function mobileCardTitle(isMobile:boolean): React.CSSProperties {
return {
  fontSize:isMobile ? 16 : 18,
  fontWeight:800,
  lineHeight:1.15
}
}
