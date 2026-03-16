import Head from "next/head"
import { useEffect,useState } from "react"

export default function Trades(){

const [trades,setTrades]=useState<any[]>([])

const topPair = Object.entries(trades.reduce((a:any,t:any)=>{
const k = t.pairName || "Unknown"
a[k]=(a[k]||0)+1
return a
},{})).sort((a:any,b:any)=>Number(b[1]) - Number(a[1]))[0]

const [liveStatus,setLiveStatus]=useState("Refreshing")
const [lastUpdated,setLastUpdated]=useState(0)
const [query,setQuery]=useState("")
const [pairFilter,setPairFilter]=useState("all")
const [isMobile,setIsMobile]=useState(false)
const [flashTx,setFlashTx]=useState("")

async function load(){
try{
setLiveStatus("Refreshing")

const r = await fetch("/api/trades")
const data = await r.json()
const next = Array.isArray(data) ? data : []

setTrades(next)

if(next.length){
const newest = String(next[0]?.tx || "")
setFlashTx(newest)
setTimeout(()=>setFlashTx(""),2500)
}
setLastUpdated(Date.now())
setLiveStatus("Live")
}catch(e){
setLiveStatus("Error")
}
}

useEffect(()=>{
function onResize(){
setIsMobile(window.innerWidth <= 700)
}
onResize()
window.addEventListener("resize",onResize)
return ()=>window.removeEventListener("resize",onResize)
},[])

useEffect(()=>{

load()

const timer = setInterval(load,5000)

function onVisible(){
if(document.visibilityState === "visible"){
load()
}
}

document.addEventListener("visibilitychange",onVisible)

return ()=>{
clearInterval(timer)
document.removeEventListener("visibilitychange",onVisible)
}

},[])

const pairOptions = Array.from(new Set(
trades
  .map((t:any) => String(t?.pairName || "").trim())
  .filter(Boolean)
)).slice(0,8)

const filtered = trades.filter((t:any)=>{
const q = query.trim().toLowerCase()
const pair = String(t?.pairName || "").toLowerCase()
const side = String(t?.side || "").toLowerCase()
const tx = String(t?.tx || "").toLowerCase()

const pairOk = pairFilter === "all"
  ? true
  : pair === String(pairFilter || "").toLowerCase()

const queryOk = !q || pair.includes(q) || side.includes(q) || tx.includes(q)

return pairOk && queryOk
})

const newestTx = filtered.length ? String(filtered[0]?.tx || "") : ""

const buyCount = filtered.filter((t:any) => String(t?.side || "").toLowerCase() === "buy").length
const sellCount = filtered.filter((t:any) => String(t?.side || "").toLowerCase() === "sell").length
const totalVolume = filtered.reduce((sum:number, t:any) => {
const n = Number(t?.size || t?.amount || 0)
return Number.isFinite(n) ? sum + n : sum
}, 0)

const topActivePair = (() => {
const counts: Record<string, number> = {}
for(const t of filtered){
  const name = String(t?.pairName || "").trim()
  if(!name) continue
  counts[name] = (counts[name] || 0) + 1
}
let best = ""
let bestCount = 0
for(const [k,v] of Object.entries(counts)){
  if(v > bestCount){
    best = k
    bestCount = v
  }
}
return best
})()

const volumeByPair = Object.entries(
filtered.reduce((acc: Record<string, number>, t:any) => {
  const name = String(t?.pairName || "").trim()
  const n = Number(t?.size || t?.amount || 0)
  if(!name || !Number.isFinite(n)) return acc
  acc[name] = (acc[name] || 0) + n
  return acc
}, {})
)
.sort((a,b) => Number(b[1] || 0) - Number(a[1] || 0))
.slice(0,5)

const maxPairVolume = volumeByPair.length ? Number(volumeByPair[0][1] || 0) : 0

return(
<>
<Head>
<title>Recent Trades</title>
</Head>

<main style={{maxWidth:980,margin:isMobile ? "20px auto" : "40px auto",padding:isMobile ? 14 : 20}}>

<div style={{display:"flex",alignItems:isMobile ? "flex-start" : "center",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
<h1 style={{margin:0,fontSize:isMobile ? 28 : 40,lineHeight:1.05}}>Recent Trades</h1>

{topPair && (
<div style={{marginTop:10,marginBottom:20}}>
<span style={{
display:"inline-block",
padding:"6px 12px",
borderRadius:999,
background:"rgba(122,162,255,0.15)",
border:"1px solid rgba(122,162,255,0.35)",
fontSize:12,
fontWeight:700
}}>
🔥 Most Active: {String(topPair[0])} ({Number(topPair[1] || 0)} trades)
</span>
</div>
)}


<div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
  <span style={statusBadge(liveStatus === "Live" ? "live" : liveStatus === "Refreshing" ? "refreshing" : "error")}>
    {liveStatus}
  </span>
  <span style={{fontSize:12,opacity:0.72}}>
    {lastUpdated ? `Updated ${relativeMs(lastUpdated)}` : "Waiting for data"}
  </span>
</div>
</div>

<div style={{opacity:0.7,marginTop:10,marginBottom:20}}>
Live swaps across Northbridge DEX pools
</div>

<div style={{
display:"grid",
gridTemplateColumns:isMobile ? "1fr 1fr" : "repeat(4,minmax(0,1fr))",
gap:12,
marginBottom:18
}}>
  <div style={statCard()}>
    <div style={statLabel()}>Trades Loaded</div>
    <div style={statValue()}>{trades.length}</div>
  </div>

  <div style={statCard()}>
    <div style={statLabel()}>Visible Trades</div>
    <div style={statValue()}>{filtered.length}</div>
  </div>

  <div style={statCard()}>
    <div style={statLabel()}>Latest Pair</div>
    <div style={statValueSmall()}>{trades[0]?.pairName || "—"}</div>
  </div>

  <div style={statCard()}>
    <div style={statLabel()}>Latest Side</div>
    <div style={statValueSmall()}>
      {trades[0]?.side ? (
        <span style={tradeBadge(String(trades[0]?.side || "").toLowerCase() === "buy")}>
          {trades[0]?.side}
        </span>
      ) : "—"}
    </div>
  </div>
</div>

<div style={{display:"grid",gridTemplateColumns:isMobile ? "1fr" : "1fr auto",gap:12,marginBottom:14}}>
  <input
    value={query}
    onChange={(e)=>setQuery(e.target.value)}
    placeholder="Search pair, side, or tx hash"
    style={{
      minWidth:isMobile ? "100%" : 280,
      width:isMobile ? "100%" : "auto",
      padding:"10px 12px",
      borderRadius:12,
      border:"1px solid var(--border-color)",
      background:"var(--surface-2)",
      color:"var(--text-main)",
      outline:"none"
    }}
  />

  <div style={{display:"flex",alignItems:"center",justifyContent:isMobile ? "flex-start" : "flex-end",gap:10,flexWrap:"wrap"}}>
    <div style={{fontSize:13,opacity:0.72}}>
      Showing {filtered.length} of {trades.length}
    </div>
  </div>
</div>

<div style={{
display:"grid",
gridTemplateColumns:isMobile ? "1fr 1fr" : "repeat(4,minmax(0,1fr))",
gap:12,
marginBottom:14
}}>
  <div style={statCard()}>
    <div style={statLabel()}>Buys</div>
    <div style={statValue()}>{buyCount}</div>
  </div>

  <div style={statCard()}>
    <div style={statLabel()}>Sells</div>
    <div style={statValue()}>{sellCount}</div>
  </div>

  <div style={statCard()}>
    <div style={statLabel()}>Visible Volume</div>
    <div style={statValueSmall()}>
      {totalVolume.toLocaleString(undefined,{maximumFractionDigits:6})}
    </div>
  </div>

  <div style={statCard()}>
    <div style={statLabel()}>Top Active Pair</div>
    <div style={statValueSmall()}>
      {topActivePair || "—"}
    </div>
  </div>
</div>

<div style={{
display:"grid",
gridTemplateColumns:isMobile ? "1fr" : "1.15fr 1fr",
gap:12,
marginBottom:14
}}>
  <div style={panel()}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap",marginBottom:10}}>
      <div style={{fontSize:16,fontWeight:800}}>Live Volume by Pair</div>
      <div style={{fontSize:12,opacity:0.72}}>Top 5 visible pairs</div>
    </div>

    {volumeByPair.length ? (
      <div style={{display:"grid",gap:10}}>
        {volumeByPair.map(([pairName, vol], i) => (
          <div key={pairName + ":" + i} style={volumeRow()}>
            <div style={{minWidth:0}}>
              <div style={{fontWeight:800,wordBreak:"break-word"}}>{pairName}</div>
              <div style={{marginTop:6,height:8,borderRadius:999,background:"var(--surface-3)",overflow:"hidden",border:"1px solid var(--border-color)"}}>
                <div style={{
                  width:`${volumeBarWidth(Number(vol), maxPairVolume)}%`,
                  height:"100%",
                  background:"linear-gradient(90deg, rgba(86,91,255,0.9) 0%, rgba(87,166,255,0.9) 100%)"
                }} />
              </div>
            </div>
            <div style={{fontWeight:800,whiteSpace:"nowrap"}}>
              {Number(vol).toLocaleString(undefined,{maximumFractionDigits:6})}
            </div>
          </div>
        ))}
      </div>
    ) : (
      <div style={{opacity:0.72}}>No visible pair volume yet.</div>
    )}
  </div>

  <div style={panel()}>
    <div style={{fontSize:16,fontWeight:800,marginBottom:10}}>Quick Pair Filters</div>
    <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
      <button
        onClick={()=>setPairFilter("all")}
        style={filterChip(pairFilter === "all")}
      >
        All
      </button>

      {volumeByPair.map(([pairName]) => (
        <button
          key={String(pairName)}
          onClick={()=>setPairFilter(String(pairName).toLowerCase())}
          style={filterChip(pairFilter === String(pairName).toLowerCase())}
        >
          {String(pairName)}
        </button>
      ))}
    </div>
  </div>
</div>

<div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:14}}>
  <button
    onClick={()=>setPairFilter("all")}
    style={filterChip(pairFilter === "all")}
  >
    All
  </button>

  {pairOptions.map((pairName:string)=>(
    <button
      key={pairName}
      onClick={()=>setPairFilter(pairName.toLowerCase())}
      style={filterChip(pairFilter === pairName.toLowerCase())}
    >
      {pairName}
    </button>
  ))}
</div>

<div style={panel()}>

<div style={{
display:"grid",
gridTemplateColumns:isMobile ? "1.1fr 1fr 1fr auto" : "1.2fr 1fr 1fr 1fr 1fr auto",
gap:12,
padding:"0 0 12px",
borderBottom:"1px solid var(--border-color)",
fontSize:12,
fontWeight:800,
opacity:0.72
}}>
  <div>Pair</div>
  <div>Side</div>
  <div>Price</div>
  {!isMobile ? <div>Size</div> : null}
  {!isMobile ? <div>Time</div> : null}
  <div>Tx</div>
</div>

{filtered.length ? filtered.map((t,i)=>(
<div
key={String(t.tx || i) + ":" + i}
style={row(isMobile, String(t.tx || "") === newestTx, flashTx === String(t.tx || ""))}
>

  <div style={{minWidth:0}}>
    <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
      <div style={{fontWeight:700,wordBreak:"break-word"}}>
        {t.pairName || "Pair"}
      </div>
      {String(t.tx || "") === newestTx ? (
        <span style={newestBadge()}>
          New
        </span>
      ) : null}
    </div>
    {isMobile ? (
      <div style={{fontSize:12,opacity:0.68,marginTop:4}}>
        {Number(t.size || t.amount || 0).toLocaleString(undefined,{maximumFractionDigits:6})} • {tradeAge(t.timestamp)}
      </div>
    ) : null}
  </div>

  <div>
    <span style={tradeBadge(String(t.side || "").toLowerCase() === "buy")}>
      {t.side || "-"}
    </span>
  </div>

  <div style={{fontWeight:700}}>
    {Number(t.price || 0).toLocaleString(undefined,{maximumFractionDigits:8})}
  </div>

  {!isMobile ? (
    <div>
      {Number(t.size || t.amount || 0).toLocaleString(undefined,{maximumFractionDigits:6})}
    </div>
  ) : null}

  {!isMobile ? (
    <div style={{fontSize:13,opacity:0.72}}>
      {tradeAge(t.timestamp)}
    </div>
  ) : null}

  <a
    href={`/tx/${t.tx}`}
    style={{textDecoration:"none",color:"#7aa2ff",fontWeight:700}}
  >
    {shortTx(t.tx)}
  </a>

</div>
)) : (
<div style={{padding:"18px 0",opacity:0.72}}>
No trades found.
</div>
)}

</div>

</main>
</>
)

}

function shortTx(v:any){
const s = String(v || "")
if(!s) return "tx"
if(s.length <= 12) return s
return s.slice(0,6) + "..." + s.slice(-4)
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

function tradeBadge(isBuy:boolean): React.CSSProperties {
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
}
}

function statCard(){
return{
  padding:16,
  borderRadius:16,
  border:"1px solid var(--border-color)",
  background:"var(--surface-2)"
}
}

function statLabel(){
return{
  fontSize:12,
  opacity:0.68,
  marginBottom:6
}
}

function statValue(){
return{
  fontSize:24,
  fontWeight:800,
  lineHeight:1.1
}
}

function statValueSmall(): React.CSSProperties {
return{
  fontSize:16,
  fontWeight:800,
  lineHeight:1.2,
  wordBreak:"break-word"
}
}

function panel(){
return{
padding:18,
borderRadius:16,
border:"1px solid var(--border-color)",
background:"var(--surface-2)"
}
}

function row(isMobile:boolean, newest:boolean, flash:boolean){
return{
display:"grid",
gridTemplateColumns:isMobile ? "1.1fr 1fr 1fr auto" : "1.2fr 1fr 1fr 1fr 1fr auto",
gap:12,
padding:"12px 0",
borderBottom:"1px solid var(--border-color)",
alignItems:"center",
background:flash
? "rgba(34,197,94,0.15)"
: newest
? "rgba(122,162,255,0.08)"
: "transparent",
boxShadow:newest ? "inset 0 0 0 1px rgba(122,162,255,0.18)" : "none",
borderRadius:newest ? 12 : 0,
transition:"background 0.6s ease"
}
}


function tradeAge(ts:any){
const now = Math.floor(Date.now() / 1000)
const n = Number(ts || 0)
if(!Number.isFinite(n) || n <= 0) return "-"
const diff = Math.max(0, now - n)
if(diff < 60) return `${diff}s ago`
const min = Math.floor(diff / 60)
if(min < 60) return `${min}m ago`
const hr = Math.floor(min / 60)
if(hr < 24) return `${hr}h ago`
const day = Math.floor(hr / 24)
return `${day}d ago`
}

function filterChip(active:boolean): React.CSSProperties {
return{
  display:"inline-flex",
  alignItems:"center",
  justifyContent:"center",
  padding:"8px 12px",
  borderRadius:999,
  border: active ? "1px solid rgba(122,162,255,0.45)" : "1px solid var(--border-color)",
  background: active
    ? "linear-gradient(90deg, rgba(86,91,255,0.9) 0%, rgba(87,166,255,0.9) 100%)"
    : "var(--surface-2)",
  color: active ? "white" : "var(--text-main)",
  fontSize:12,
  fontWeight:800,
  cursor:"pointer"
}
}


function newestBadge(): React.CSSProperties {
return{
  display:"inline-flex",
  alignItems:"center",
  justifyContent:"center",
  padding:"4px 8px",
  borderRadius:999,
  border:"1px solid rgba(122,162,255,0.35)",
  background:"rgba(122,162,255,0.14)",
  color:"#7aa2ff",
  fontSize:11,
  fontWeight:800
}
}


function volumeBarWidth(value:number, max:number){
if(!Number.isFinite(value) || value <= 0) return 0
if(!Number.isFinite(max) || max <= 0) return 0
return Math.max(8, Math.min(100, (value / max) * 100))
}

function volumeRow(): React.CSSProperties {
return{
  display:"grid",
  gridTemplateColumns:"1fr auto",
  gap:12,
  alignItems:"center",
  padding:"10px 12px",
  borderRadius:12,
  border:"1px solid var(--border-color)",
  background:"var(--surface-3)"
}
}
