import Head from "next/head";
import { useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";

const CHAIN_ID_HEX = "0x2328";
const RPC_URL =
  (typeof window !== "undefined" ? window.location.origin : "https://northbridgechain.com") + "/api/rpc";

const NBCX = "0x6f6b16c998c74c661cae800ddd60430b42c01d6d";
const WNBCX = "0xb4E91c043F1166aB33653ADbE316C7a6423Cb723";
const ROUTER = "0x55d7E0a93faC96183B71C7e45621cD63bbD4bE7D";
const PAIR = "0xDeCd05D321f405929c5e704f62260f0D45EC0bb9";

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner,address spender) view returns (uint256)",
  "function approve(address spender,uint256 amount) returns (bool)"
];

const WNBCX_ABI = [
  "function deposit() payable",
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner,address spender) view returns (uint256)",
  "function approve(address spender,uint256 amount) returns (bool)"
];

const ROUTER_ABI = [
  "function addLiquidity(address tokenA,address tokenB,uint amountADesired,uint amountBDesired,uint amountAMin,uint amountBMin,address to,uint deadline) returns (uint amountA,uint amountB,uint liquidity)"
];

const PAIR_ABI = [
  "function getReserves() view returns (uint112 reserve0,uint112 reserve1,uint32 blockTimestampLast)",
  "function token0() view returns (address)",
  "function token1() view returns (address)"
];

declare global {
  interface Window {
    ethereum?: any;
  }
}

function fmt(x: bigint, decimals = 18, maxFrac = 6) {
  const s = ethers.formatUnits(x, decimals);
  const [w, f = ""] = s.split(".");
  const cut = f.slice(0, maxFrac).replace(/0+$/, "");
  return cut ? `${w}.${cut}` : w;
}

function errMsg(e: any) {
  return e?.shortMessage || e?.reason || e?.message || "Transaction failed";
}

export default function LiquidityPage() {
  const [account, setAccount] = useState("");
  const [connected, setConnected] = useState(false);
  const [nbcxAmount, setNbcxAmount] = useState("1");
  const [wnbcxAmount, setWnbcxAmount] = useState("0.001");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const [balNBCX, setBalNBCX] = useState("0");
  const [balWNBCX, setBalWNBCX] = useState("0");
  const [allowNBCX, setAllowNBCX] = useState("0");
  const [allowWNBCX, setAllowWNBCX] = useState("0");
  const [reserveA, setReserveA] = useState("-");
  const [needApproveNBCX, setNeedApproveNBCX] = useState(true);
  const [needApproveWNBCX, setNeedApproveWNBCX] = useState(true);
  
const [reserveB, setReserveB] = useState("-");
const [poolTVL, setPoolTVL] = useState("-");
const [poolReserveNBCXNum, setPoolReserveNBCXNum] = useState(0);
const [poolReserveWNBCXNum, setPoolReserveWNBCXNum] = useState(0);
const [ratioHint, setRatioHint] = useState("");
const [ratioWarning, setRatioWarning] = useState("");
const [isMobile, setIsMobile] = useState(false);



  const readProvider = useMemo(() => new ethers.JsonRpcProvider(RPC_URL), []);

  async function refreshWallet(addr?: string) {
    const active = addr || account;
    if (!active) return;

    try {
      const nbcx = new ethers.Contract(NBCX, ERC20_ABI, readProvider);
      const wnbcx = new ethers.Contract(WNBCX, WNBCX_ABI, readProvider);

      const [bn, bw, an, aw] = await Promise.all([
        nbcx.balanceOf(active),
        wnbcx.balanceOf(active),
        nbcx.allowance(active, ROUTER),
        wnbcx.allowance(active, ROUTER)
      ]);

      const balNBCXStr = fmt(bn, 18, 6);
      const balWNBCXStr = fmt(bw, 18, 6);
      const allowNBCXStr = fmt(an, 18, 6);
      const allowWNBCXStr = fmt(aw, 18, 6);

      setBalNBCX(balNBCXStr);
      setBalWNBCX(balWNBCXStr);
      setAllowNBCX(allowNBCXStr);
      setAllowWNBCX(allowWNBCXStr);

      try {
        const needN = ethers.parseUnits(nbcxAmount || "0", 18);
        const needW = ethers.parseUnits(wnbcxAmount || "0", 18);
        setNeedApproveNBCX(an < needN);
        setNeedApproveWNBCX(aw < needW);
      } catch {}
    } catch {}
  }

  async function refreshPool() {
    try {
      const pair = new ethers.Contract(PAIR, PAIR_ABI, readProvider);
      const [token0, token1, reserves] = await Promise.all([
        pair.token0(),
        pair.token1(),
        pair.getReserves()
      ]);

      const r0 = fmt(reserves[0], 18, 6);
      const r1 = fmt(reserves[1], 18, 6);

      if (String(token0).toLowerCase() === WNBCX.toLowerCase()) {
        setReserveA(`${r0} WNBCX`);
        setReserveB(`${r1} NBCX`);
setPoolReserveWNBCXNum(Number(r1));
setPoolReserveNBCXNum(Number(r0));
setPoolTVL((Number(r0)+Number(r1)).toLocaleString(undefined,{maximumFractionDigits:4}));

      } else if (String(token1).toLowerCase() === WNBCX.toLowerCase()) {
        setReserveA(`${r1} WNBCX`);
        setReserveB(`${r0} NBCX`);
setPoolReserveWNBCXNum(Number(r0));
setPoolReserveNBCXNum(Number(r1));
setPoolTVL((Number(r0)+Number(r1)).toLocaleString(undefined,{maximumFractionDigits:4}));

      } else {
        setReserveA(r0);
        setReserveB(r1);
      }
    } catch {}
  }

  useEffect(() => {
    function onResize() {
      setIsMobile(window.innerWidth <= 700);
    }
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    refreshPool();
    const t = setInterval(refreshPool, 8000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const n = Number(nbcxAmount || 0);
    const reserveN = Number(poolReserveNBCXNum || 0);
    const reserveW = Number(poolReserveWNBCXNum || 0);

    if (!Number.isFinite(n) || n <= 0 || !reserveN || !reserveW) {
      setRatioHint("");
      setRatioWarning("");
      return;
    }

    const expectedW = (n * reserveW) / reserveN;
    setRatioHint(expectedW.toLocaleString(undefined, { maximumFractionDigits: 6 }));

    const enteredW = Number(wnbcxAmount || 0);
    if (!Number.isFinite(enteredW) || enteredW <= 0) {
      setRatioWarning("");
      return;
    }

    const diffPct = Math.abs(enteredW - expectedW) / expectedW * 100;
    if (Number.isFinite(diffPct) && diffPct > 5) {
      setRatioWarning(`Deposit ratio is off by ${diffPct.toFixed(2)}% from pool ratio`);
    } else {
      setRatioWarning("");
    }
  }, [nbcxAmount, wnbcxAmount, poolReserveNBCXNum, poolReserveWNBCXNum]);

  useEffect(() => {
    try {
      const needN = ethers.parseUnits(nbcxAmount || "0", 18);
      const needW = ethers.parseUnits(wnbcxAmount || "0", 18);
      const allowN = ethers.parseUnits(allowNBCX || "0", 18);
      const allowW = ethers.parseUnits(allowWNBCX || "0", 18);
      setNeedApproveNBCX(allowN < needN);
      setNeedApproveWNBCX(allowW < needW);
    } catch {
      setNeedApproveNBCX(true);
      setNeedApproveWNBCX(true);
    }
  }, [nbcxAmount, wnbcxAmount, allowNBCX, allowWNBCX]);

  function applyPoolRatio() {
    const n = Number(nbcxAmount || 0);
    const reserveN = Number(poolReserveNBCXNum || 0);
    const reserveW = Number(poolReserveWNBCXNum || 0);

    if (!Number.isFinite(n) || n <= 0 || !reserveN || !reserveW) return;

    const expectedW = (n * reserveW) / reserveN;
    setWnbcxAmount(expectedW.toFixed(6));
  }

  useEffect(() => {
    if (!window.ethereum) return;

    window.ethereum.request({ method: "eth_accounts" })
      .then((accs: string[]) => {
        if (accs?.length) {
          setAccount(accs[0]);
          setConnected(true);
          refreshWallet(accs[0]);
        }
      })
      .catch(() => {});
  }, []);

  async function connectWallet() {
    if (!window.ethereum) {
      setStatus("MetaMask not found");
      return;
    }

    try {
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const addr = accounts?.[0] || "";
      if (!addr) throw new Error("No account returned");

      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: CHAIN_ID_HEX }]
        });
      } catch {}

      setAccount(addr);
      setConnected(true);
      setStatus("Wallet connected");
      await refreshWallet(addr);
    } catch (e: any) {
      setStatus(errMsg(e));
    }
  }

  async function wrapNative() {
    if (!window.ethereum || !connected) return;

    try {
      setBusy(true);
      setStatus("Wrapping native NBCX...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const wnbcx = new ethers.Contract(WNBCX, WNBCX_ABI, signer);

      const tx = await wnbcx.deposit({ value: ethers.parseUnits(wnbcxAmount || "0", 18) });
      await tx.wait();

      setStatus("Wrapped into WNBCX");
      await refreshWallet();
    } catch (e: any) {
      setStatus(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function approveBoth() {
    if (!window.ethereum || !connected) return;

    try {
      setBusy(true);
      setStatus("Approving NBCX...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      const nbcx = new ethers.Contract(NBCX, ERC20_ABI, signer);
      const wnbcx = new ethers.Contract(WNBCX, WNBCX_ABI, signer);

      let tx = await nbcx.approve(ROUTER, ethers.MaxUint256);
      await tx.wait();

      setStatus("Approving WNBCX...");
      tx = await wnbcx.approve(ROUTER, ethers.MaxUint256);
      await tx.wait();

      setStatus("Approvals confirmed");
      await refreshWallet();
    } catch (e: any) {
      setStatus(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function addLiquidity() {
    if (!window.ethereum || !connected) return;

    try {
      setBusy(true);
      setStatus("Adding liquidity...");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const router = new ethers.Contract(ROUTER, ROUTER_ABI, signer);

      const tx = await router.addLiquidity(
        NBCX,
        WNBCX,
        ethers.parseUnits(nbcxAmount || "0", 18),
        ethers.parseUnits(wnbcxAmount || "0", 18),
        0,
        0,
        account,
        Math.floor(Date.now() / 1000) + 60 * 20
      );

      await tx.wait();

      setStatus("Liquidity added");
      await refreshWallet();
      await refreshPool();
    } catch (e: any) {
      setStatus(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Head>
        <title>Liquidity</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main style={{ maxWidth: 920, margin: isMobile ? "20px auto" : "40px auto", padding: isMobile ? 14 : 20 }}>

        <h1 style={{ marginBottom: 8, fontSize: isMobile ? 28 : 40, lineHeight: 1.05 }}>Liquidity</h1>
        <div style={{ opacity: 0.78, marginBottom: 20 }}>
          Add liquidity to the live WNBCX / USDC pool
        </div>

        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit,minmax(220px,1fr))", gap: 14, marginBottom: 18 }}>
          <div style={card()}>
            <div style={label()}>Pair</div>
            <div style={value()}>{PAIR}</div>
          </div>
          <div style={card()}>
            <div style={label()}>Reserve</div>
            <div style={value()}>{reserveA}</div>
          </div>
          <div style={card()}>
            <div style={label()}>Reserve</div>
            <div style={value()}>{reserveB}</div>
          </div>
        </div>

        <div style={shell()}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: isMobile ? "flex-start" : "center" }}>
            <div style={{ fontSize: 14, opacity: 0.78 }}>
              {connected ? `Connected: ${account}` : "Wallet not connected"}
            </div>

            {!connected ? (
              <button onClick={connectWallet} style={btnPrimary()} disabled={busy}>
                Connect Wallet
              </button>
            ) : null}
          </div>

          <div style={{ marginTop: 22 }}>
            <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:isMobile ? "flex-start" : "center",flexWrap:"wrap"}}>
              <div style={label()}>NBCX Amount</div>
              <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                <span style={approvalBadge(needApproveNBCX, connected, hasEnoughBalance(balNBCX, nbcxAmount))}>
                  {approvalLabel(needApproveNBCX, connected, hasEnoughBalance(balNBCX, nbcxAmount))}
                </span>
                <button
                  onClick={() => setNbcxAmount(maxTokenAmount(balNBCX))}
                  style={miniActionBtn()}
                  disabled={busy || !connected}
                >
                  Max
                </button>
              </div>
            </div>
            <input
              value={nbcxAmount}
              onChange={(e) => setNbcxAmount(e.target.value)}
              style={mobileLiquidityInput(isMobile)}
              placeholder="1"
            />
          </div>

          <div style={{ marginTop: 12 }}>
            <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:isMobile ? "flex-start" : "center",flexWrap:"wrap"}}>
              <div style={label()}>WNBCX Amount</div>
              <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                <span style={approvalBadge(needApproveWNBCX, connected, hasEnoughBalance(balWNBCX, wnbcxAmount))}>
                  {approvalLabel(needApproveWNBCX, connected, hasEnoughBalance(balWNBCX, wnbcxAmount))}
                </span>
                <button
                  onClick={() => setWnbcxAmount(maxTokenAmount(balWNBCX))}
                  style={miniActionBtn()}
                  disabled={busy || !connected}
                >
                  Max
                </button>
              </div>
            </div>
            <input
              value={wnbcxAmount}
              onChange={(e) => setWnbcxAmount(e.target.value)}
              style={mobileLiquidityInput(isMobile)}
              placeholder="0.001"
            />
          </div>

          <div style={{
            marginTop: 14,
            padding: "14px 16px",
            borderRadius: 16,
            border: "1px solid var(--border-color)",
            background: "var(--surface-3)"
          }}>
            <div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap",alignItems:isMobile ? "flex-start" : "center"}}>
              <div>
                <div style={label()}>Pool Ratio Helper</div>
                <div style={{fontSize:14}}>
                  {ratioHint ? `For ${nbcxAmount || "0"} NBCX, matching WNBCX is ~ ${ratioHint}` : "Enter an amount to calculate the matching ratio"}
                </div>
              </div>

              <button onClick={applyPoolRatio} style={btnGhost()} disabled={busy || !connected || !ratioHint}>
                Use Pool Ratio
              </button>
            </div>

            {ratioWarning ? (
              <div style={{
                marginTop: 12,
                padding: "10px 12px",
                borderRadius: 12,
                border: "1px solid rgba(245,158,11,0.28)",
                background: "rgba(245,158,11,0.10)",
                color: "var(--text-main)",
                fontSize: 13
              }}>
                {ratioWarning}
              </div>
            ) : null}
          </div>

          <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
            <div style={miniCard()}>
              <div style={label()}>NBCX Balance</div>
              <div style={value()}>{balNBCX}</div>
            </div>
            <div style={miniCard()}>
              <div style={label()}>WNBCX Balance</div>
              <div style={value()}>{balWNBCX}</div>
            </div>
            <div style={miniCard()}>
              <div style={label()}>NBCX Allowance</div>
              <div style={value()}>{allowNBCX}</div>
            </div>
            <div style={miniCard()}>
              <div style={label()}>WNBCX Allowance</div>
              <div style={value()}>{allowWNBCX}</div>
            </div>
          </div>

          <div style={{
            marginTop: 18,
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(auto-fit,minmax(220px,1fr))",
            gap: 12
          }}>
            <div style={miniCard()}>
              <div style={label()}>Estimated Pool Share</div>
              <div style={value()}>{estimatePoolShare(nbcxAmount, poolReserveNBCXNum)}</div>
            </div>

            <div style={miniCard()}>
              <div style={label()}>Estimated LP Position</div>
              <div style={value()}>{estimateLpPosition(nbcxAmount, wnbcxAmount)}</div>
            </div>
          </div>

          <div style={{
            marginTop: 18,
            padding: "12px 14px",
            borderRadius: 12,
            border: "1px solid var(--border-color)",
            background: "var(--surface-2)"
          }}>
            <div style={label()}>Liquidity Readiness</div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
              <span style={approvalBadge(needApproveNBCX, connected, hasEnoughBalance(balNBCX, nbcxAmount))}>
                NBCX: {approvalLabel(needApproveNBCX, connected, hasEnoughBalance(balNBCX, nbcxAmount))}
              </span>
              <span style={approvalBadge(needApproveWNBCX, connected, hasEnoughBalance(balWNBCX, wnbcxAmount))}>
                WNBCX: {approvalLabel(needApproveWNBCX, connected, hasEnoughBalance(balWNBCX, wnbcxAmount))}
              </span>
              <span style={readyBadge(liquidityReady(connected, needApproveNBCX, needApproveWNBCX, balNBCX, balWNBCX, nbcxAmount, wnbcxAmount))}>
                {liquidityReady(connected, needApproveNBCX, needApproveWNBCX, balNBCX, balWNBCX, nbcxAmount, wnbcxAmount) ? "Ready to Add" : "Not Ready"}
              </span>
            </div>
          </div>

          <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3,max-content)", gap: 12, alignItems: "start" }}>
            <button onClick={wrapNative} style={{...btnGhost(), width:isMobile ? "100%" : "auto"}} disabled={busy || !connected}>
              Wrap Native → WNBCX
            </button>

            <button onClick={approveBoth} style={{...btnPrimary(), width:isMobile ? "100%" : "auto"}} disabled={busy || !connected}>
              Approve NBCX + WNBCX
            </button>

            <button onClick={addLiquidity} style={{...btnPrimary(), width:isMobile ? "100%" : "auto"}} disabled={busy || !connected}>
              Add Liquidity
            </button>
          </div>

          <div style={{ marginTop: 18, padding: "12px 14px", borderRadius: 12, background: "var(--surface-2)", border: "1px solid var(--border-color)" }}>
            <div style={label()}>Status</div>
            <div style={{ fontSize: 14 }}>{status || "Ready"}</div>
          </div>
        </div>
      </main>
    </>
  );
}

function shell(): React.CSSProperties {
  return {
    borderRadius: 20,
    border: "1px solid var(--border-color)",
    background: "var(--surface-2)",
    padding: 20
  };
}

function card(): React.CSSProperties {
  return {
    borderRadius: 18,
    border: "1px solid var(--border-color)",
    background: "var(--surface-2)",
    padding: 16
  };
}

function miniCard(): React.CSSProperties {
  return {
    borderRadius: 14,
    border: "1px solid var(--border-color)",
    background: "rgba(255,255,255,0.025)",
    padding: 14
  };
}

function label(): React.CSSProperties {
  return {
    fontSize: 13,
    opacity: 0.78,
    marginBottom: 8
  };
}

function value(): React.CSSProperties {
  return {
    fontSize: 16,
    fontWeight: 700,
    overflowWrap: "anywhere",
    wordBreak: "break-word"
  };
}

function inputStyle(): React.CSSProperties {
  return {
    width: "100%",
    padding: "14px 16px",
    borderRadius: 14,
    border: "1px solid var(--border-color)",
    background: "var(--surface-2)",
    color: "var(--text-main)",
    fontSize: 18,
    outline: "none"
  };
}

function btnPrimary(): React.CSSProperties {
  return {
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(120,170,255,0.45)",
    background: "rgba(60,100,220,0.22)",
    color: "var(--text-main)",
    fontWeight: 800,
    cursor: "pointer"
  };
}

function btnGhost(): React.CSSProperties {
  return {
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid var(--border-color)",
    background: "var(--surface-2)",
    color: "var(--text-main)",
    fontWeight: 700,
    cursor: "pointer"
  };
}


function pairLiquidityValue(p:any){
const a = Number(p?.token0?.reserve || 0)
const b = Number(p?.token1?.reserve || 0)
const total = a + b
return Number.isFinite(total) ? total : 0
}

function pairLiquidityLabel(p:any){
const n = pairLiquidityValue(p)
return n.toLocaleString(undefined,{maximumFractionDigits:2})
}

function liquidityRankings(pairs:any[]){
return [...pairs].sort((a,b) => pairLiquidityValue(b) - pairLiquidityValue(a))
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


function estimatePoolShare(nbcxAmount:string, reserveNBCX:number){
  const add = Number(nbcxAmount || 0)
  const reserve = Number(reserveNBCX || 0)

  if(!Number.isFinite(add) || add <= 0) return "0%"
  if(!Number.isFinite(reserve) || reserve <= 0) return "New pool"

  const pct = (add / (reserve + add)) * 100
  return pct.toLocaleString(undefined,{maximumFractionDigits:4}) + "%"
}

function estimateLpPosition(nbcxAmount:string, wnbcxAmount:string){
  const a = Number(nbcxAmount || 0)
  const b = Number(wnbcxAmount || 0)

  if(!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return "0"
  const est = Math.sqrt(a * b)
  return est.toLocaleString(undefined,{maximumFractionDigits:6})
}


function maxTokenAmount(v:string){
  const n = Number(v || 0)
  if(!Number.isFinite(n) || n <= 0) return "0"
  return n.toString()
}


function miniActionBtn(): React.CSSProperties {
  return {
    padding: "8px 12px",
    borderRadius: 10,
    border: "1px solid var(--border-color)",
    background: "var(--surface-3)",
    color: "var(--text-main)",
    fontWeight: 700,
    cursor: "pointer"
  };
}


function hasEnoughBalance(balance:string, amount:string){
  const b = Number(balance || 0)
  const a = Number(amount || 0)
  if(!Number.isFinite(b) || !Number.isFinite(a)) return false
  return a <= b
}

function approvalLabel(needApprove:boolean, connected:boolean, enoughBalance:boolean){
  if(!connected) return "Wallet not connected"
  if(!enoughBalance) return "Insufficient Balance"
  if(needApprove) return "Needs Approval"
  return "Approved"
}

function approvalBadge(needApprove:boolean, connected:boolean, enoughBalance:boolean): React.CSSProperties {
  if(!connected){
    return {
      padding:"4px 8px",
      borderRadius:8,
      border:"1px solid var(--border-color)",
      background:"var(--surface-3)",
      fontSize:12,
      opacity:0.7
    }
  }

  if(!enoughBalance){
    return {
      padding:"4px 8px",
      borderRadius:8,
      border:"1px solid rgba(239,68,68,0.30)",
      background:"rgba(239,68,68,0.12)",
      color:"#dc2626",
      fontSize:12,
      fontWeight:700
    }
  }

  if(needApprove){
    return {
      padding:"4px 8px",
      borderRadius:8,
      border:"1px solid rgba(245,158,11,0.30)",
      background:"rgba(245,158,11,0.12)",
      color:"#d97706",
      fontSize:12,
      fontWeight:700
    }
  }

  return {
    padding:"4px 8px",
    borderRadius:8,
    border:"1px solid rgba(34,197,94,0.30)",
    background:"rgba(34,197,94,0.12)",
    color:"#16a34a",
    fontSize:12,
    fontWeight:700
  }
}

function liquidityReady(
  connected:boolean,
  needApproveNBCX:boolean,
  needApproveWNBCX:boolean,
  balNBCX:string,
  balWNBCX:string,
  nbcxAmount:string,
  wnbcxAmount:string
){
  return connected
    && hasEnoughBalance(balNBCX, nbcxAmount)
    && hasEnoughBalance(balWNBCX, wnbcxAmount)
    && !needApproveNBCX
    && !needApproveWNBCX
}

function readyBadge(ok:boolean): React.CSSProperties {
  return {
    padding:"4px 8px",
    borderRadius:8,
    border: ok ? "1px solid rgba(34,197,94,0.30)" : "1px solid rgba(245,158,11,0.30)",
    background: ok ? "rgba(34,197,94,0.12)" : "rgba(245,158,11,0.12)",
    color: ok ? "#16a34a" : "#d97706",
    fontSize:12,
    fontWeight:800
  }
}


function mobileLiquidityInput(isMobile:boolean): React.CSSProperties {
  return {
    width: "100%",
    padding: isMobile ? "12px 14px" : "14px 16px",
    borderRadius: 14,
    border: "1px solid var(--border-color)",
    background: "var(--surface-2)",
    color: "var(--text-main)",
    fontSize: isMobile ? 16 : 18,
    outline: "none"
  };
}
