import Head from "next/head";
import { useEffect, useMemo, useState } from "react";
import { ethers } from "ethers";

const CHAIN_ID_HEX = "0x2328";
const RPC_URL =
  (typeof window !== "undefined" ? window.location.origin : "https://northbridgechain.com") + "/api/rpc";

const ROUTER = "0x55d7E0a93faC96183B71C7e45621cD63bbD4bE7D";

const WRAPPED_NATIVE = "0xb4E91c043F1166aB33653ADbE316C7a6423Cb723";

const DEFAULT_PAIR = {
  name: "WNBCX / USDC",
  pair: "0xDeCd05D321f405929c5e704f62260f0D45EC0bb9",
  tokenA: {
    symbol: "NBCX",
    address: "0x6f6b16c998c74c661cae800ddd60430b42c01d6d"
  },
  tokenB: {
    symbol: "WNBCX",
    address: "0xb4E91c043F1166aB33653ADbE316C7a6423Cb723"
  }
};

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner,address spender) view returns (uint256)",
  "function approve(address spender,uint256 amount) returns (bool)"
];

const WRAPPED_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner,address spender) view returns (uint256)",
  "function approve(address spender,uint256 amount) returns (bool)",
  "function deposit() payable",
  "function withdraw(uint256 wad)"
];

const ROUTER_ABI = [
  "function getAmountsOut(uint amountIn, address[] memory path) view returns (uint[] memory amounts)",
  "function swapExactTokensForTokens(uint amountIn,uint amountOutMin,address[] calldata path,address to,uint deadline) returns (uint[] memory amounts)",
  "function swapExactETHForTokens(uint amountOutMin,address[] calldata path,address to,uint deadline) payable returns (uint[] memory amounts)",
  "function swapExactTokensForETH(uint amountIn,uint amountOutMin,address[] calldata path,address to,uint deadline) returns (uint[] memory amounts)"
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

function short(x: string) {
  return x ? x.slice(0, 10) + "…" + x.slice(-8) : "";
}

function errMsg(e: any) {
  return e?.shortMessage || e?.reason || e?.message || "Transaction failed";
}

function isWrappedSymbol(symbol: string) {
  const s = String(symbol || "").toUpperCase();
  return s.includes("WNBCX") || s.startsWith("W");
}

function isNativeSymbol(symbol: string) {
  const s = String(symbol || "").toUpperCase();
  return s === "NBCX";
}

function isWrapPair(inSymbol: string, outSymbol: string) {
  return isNativeSymbol(inSymbol) && isWrappedSymbol(outSymbol);
}

function isUnwrapPair(inSymbol: string, outSymbol: string) {
  return isWrappedSymbol(inSymbol) && isNativeSymbol(outSymbol);
}


function nbGetPairFromQuery(): string {
  if (typeof window === "undefined") return ""
  const q = new URLSearchParams(window.location.search)
  return (q.get("pair") || "").trim()
}

function nbSetPairInQuery(pair: string) {
  if (typeof window === "undefined") return
  const url = new URL(window.location.href)
  if (pair) url.searchParams.set("pair", pair)
  else url.searchParams.delete("pair")
  window.history.replaceState(null, "", url.toString())
}

export default function SwapPage() {
  const [pairList, setPairList] = useState<any[]>([DEFAULT_PAIR]);
  const [pairAddress, setPairAddress] = useState(DEFAULT_PAIR.pair);
  const [pairMeta, setPairMeta] = useState<any>(DEFAULT_PAIR);

  const [account, setAccount] = useState("");
  const [connected, setConnected] = useState(false);
  const [inToken, setInToken] = useState(DEFAULT_PAIR.tokenA.address);
  const [outToken, setOutToken] = useState(DEFAULT_PAIR.tokenB.address);
  const [amountIn, setAmountIn] = useState("0.001");
  const [quoteOut, setQuoteOut] = useState("");
  const [slippagePct, setSlippagePct] = useState("1");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [needApprove, setNeedApprove] = useState(false);
  const [balances, setBalances] = useState<Record<string, string>>({});
  const [allowances, setAllowances] = useState<Record<string, string>>({});
  const [reserveA, setReserveA] = useState("-");
  const [reserveB, setReserveB] = useState("-");
  const [reserveInNum, setReserveInNum] = useState(0);
  const [reserveOutNum, setReserveOutNum] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  const readProvider = useMemo(() => new ethers.JsonRpcProvider(RPC_URL), []);

  useEffect(() => {
    function onResize() {
      setIsMobile(window.innerWidth <= 700);
    }
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    async function loadPairs() {
      try {
        const r = await fetch("/api/pairs");
        if (!r.ok) return;
        const raw = await r.json();
        if (!Array.isArray(raw) || !raw.length) return;

        const formatted = raw.map((p: any) => {
          const pairAddr = String(p.pair || "")
          const token0Address = String(p.token0?.address || p.token0 || p.token0Address || "")
          const token1Address = String(p.token1?.address || p.token1 || p.token1Address || "")
          const token0Symbol = String(p.token0?.symbol || p.token0Symbol || "TOKEN0")
          const token1Symbol = String(p.token1?.symbol || p.token1Symbol || "TOKEN1")

          const a = {
            symbol: token0Symbol,
            address: token0Address
          }

          const b = {
            symbol: token1Symbol,
            address: token1Address
          }

          const preferNativeFirst =
            isNativeSymbol(a.symbol) ||
            (!isWrappedSymbol(a.symbol) && isWrappedSymbol(b.symbol))

          const tokenA = preferNativeFirst ? a : b
          const tokenB = preferNativeFirst ? b : a

          return {
            name: `${tokenA.symbol} / ${tokenB.symbol}`,
            pair: pairAddr,
            tokenA,
            tokenB
          }
        }).filter((p: any) => p.pair && p.tokenA.address && p.tokenB.address);

        if (!formatted.length) return;

        setPairList(formatted);
        setPairAddress(formatted[0].pair);
        setPairMeta(formatted[0]);
        setInToken(formatted[0].tokenA.address);
        setOutToken(formatted[0].tokenB.address);
      } catch {}
    }

    loadPairs();
  }, []);

  useEffect(() => {
    const meta = pairList.find((x) => x.pair.toLowerCase() === pairAddress.toLowerCase());
    if (!meta) return;
    setPairMeta(meta);
    nbSetPairInQuery(meta.pair);
    setInToken(meta.tokenA.address);
    setOutToken(meta.tokenB.address);
    setQuoteOut("");
  }, [pairAddress, pairList]);

  async function refreshWallet(addr?: string, meta?: any) {
    const active = addr || account;
    const current = meta || pairMeta;
    if (!active || !current) return;

    try {
      const nextBalances: Record<string, string> = {};
      const nextAllowances: Record<string, string> = {};

      for (const token of [current.tokenA, current.tokenB]) {
        if (isNativeSymbol(token.symbol)) {
          const bal = await readProvider.getBalance(active);
          nextBalances[token.address.toLowerCase()] = fmt(bal, 18, 6);
          nextAllowances[token.address.toLowerCase()] = fmt(ethers.MaxUint256, 18, 6);
          continue;
        }

        const abi = isWrappedSymbol(token.symbol) ? WRAPPED_ABI : ERC20_ABI;
        const c = new ethers.Contract(token.address, abi, readProvider);
        const [bal, allow] = await Promise.all([
          c.balanceOf(active),
          c.allowance(active, ROUTER)
        ]);
        nextBalances[token.address.toLowerCase()] = fmt(bal, 18, 6);
        nextAllowances[token.address.toLowerCase()] = fmt(allow, 18, 6);
      }

      setBalances(nextBalances);
      setAllowances(nextAllowances);
    } catch {}
  }

  async function refreshPool(meta?: any) {
    const current = meta || pairMeta;
    if (!current) return;

    try {
      const pair = new ethers.Contract(current.pair, PAIR_ABI, readProvider);
      const [token0, token1, reserves] = await Promise.all([
        pair.token0(),
        pair.token1(),
        pair.getReserves()
      ]);

      const r0 = fmt(reserves[0], 18, 6);
      const r1 = fmt(reserves[1], 18, 6);

      if (String(token0).toLowerCase() === current.tokenA.address.toLowerCase()) {
        setReserveA(`${r0} ${current.tokenA.symbol}`);
        setReserveB(`${r1} ${current.tokenB.symbol}`);
      } else if (String(token1).toLowerCase() === current.tokenA.address.toLowerCase()) {
        setReserveA(`${r1} ${current.tokenA.symbol}`);
        setReserveB(`${r0} ${current.tokenB.symbol}`);
      } else {
        setReserveA(r0);
        setReserveB(r1);
      }

      const reserve0Num = Number(r0 || 0);
      const reserve1Num = Number(r1 || 0);

      if (String(token0).toLowerCase() === inToken.toLowerCase()) {
        setReserveInNum(reserve0Num);
        setReserveOutNum(reserve1Num);
      } else if (String(token1).toLowerCase() === inToken.toLowerCase()) {
        setReserveInNum(reserve1Num);
        setReserveOutNum(reserve0Num);
      }
    } catch {}
  }

  useEffect(() => {
    refreshPool(pairMeta);
    const t = setInterval(() => refreshPool(pairMeta), 8000);
    return () => clearInterval(t);
  }, [pairMeta]);

  useEffect(() => {
    if (!window.ethereum) return;

    window.ethereum.request({ method: "eth_accounts" })
      .then((accs: string[]) => {
        if (accs?.length) {
          setAccount(accs[0]);
          setConnected(true);
          refreshWallet(accs[0], pairMeta);
        }
      })
      .catch(() => {});
  }, [pairMeta]);

  useEffect(() => {
    if (connected && account && pairMeta) {
      refreshWallet(account, pairMeta);
    }
  }, [pairMeta, connected, account]);

  useEffect(() => {
    async function loadQuote() {
      try {
        setQuoteOut("");
        setNeedApprove(false);

        const raw = amountIn.trim();
        if (!raw || Number(raw) <= 0) return;
        if (!inToken || !outToken) return;
        if (inToken.toLowerCase() === outToken.toLowerCase()) return;

        const amountParsed = ethers.parseUnits(raw, 18);

        if (isWrapPair(inMeta.symbol, outMeta.symbol) || isUnwrapPair(inMeta.symbol, outMeta.symbol)) {
          setQuoteOut(fmt(amountParsed, 18, 12));
          setNeedApprove(false);
          return;
        }

        const router = new ethers.Contract(ROUTER, ROUTER_ABI, readProvider);
        const out = await router.getAmountsOut(amountParsed, [inToken, outToken]);

        setQuoteOut(fmt(out[1], 18, 12));

        if (connected && account) {
          if (isNativeSymbol(inMeta.symbol)) {
            setNeedApprove(false);
          } else {
            const allowStr = allowances[inToken.toLowerCase()] || "0";
            const allow = ethers.parseUnits(allowStr, 18);
            setNeedApprove(allow < amountParsed);
          }
        }
      } catch {
        setQuoteOut("");
      }
    }

    loadQuote();
  }, [amountIn, inToken, outToken, connected, account, allowances, readProvider]);

  async function connectWallet() {
    if (!window.ethereum) {
      setStatus("MetaMask not found");
      return;
    }

    try {
      setStatus("Connecting wallet...");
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
      await refreshWallet(addr, pairMeta);
    } catch (e: any) {
      setStatus(errMsg(e));
    }
  }

  async function approveToken() {
    if (!window.ethereum || !account || !pairMeta) return;

    try {
      setBusy(true);
      setStatus("Preparing approval...");

      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const signer = await browserProvider.getSigner();
      const abi = isWrappedSymbol(inMeta.symbol) ? WRAPPED_ABI : ERC20_ABI;
      const token = new ethers.Contract(inToken, abi, signer);

      const tx = await token.approve(ROUTER, ethers.MaxUint256);
      setStatus("Approval submitted...");
      await tx.wait();

      setStatus("Approval confirmed");
      await refreshWallet();
      setNeedApprove(false);
    } catch (e: any) {
      setStatus(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function wrapNative() {
    if (!window.ethereum || !account) return;

    try {
      setBusy(true);
      setStatus("Wrapping native...");
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const signer = await browserProvider.getSigner();
      const wrapped = new ethers.Contract(inToken, WRAPPED_ABI, signer);

      const value = ethers.parseUnits(amountIn || "0", 18);
      const tx = await wrapped.deposit({ value });
      await tx.wait();

      setStatus("Wrapped successfully");
      await refreshWallet();
    } catch (e: any) {
      setStatus(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function swapNow() {
    if (!window.ethereum || !account) return;

    try {
      setBusy(true);
      setStatus("Preparing swap...");

      const raw = amountIn.trim();
      if (!raw || Number(raw) <= 0) throw new Error("Enter amount");
      if (!inToken || !outToken) throw new Error("Missing token selection");
      if (inToken.toLowerCase() === outToken.toLowerCase()) throw new Error("Choose different tokens");

      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const signer = await browserProvider.getSigner();
      const router = new ethers.Contract(ROUTER, ROUTER_ABI, signer);

      const parsedIn = ethers.parseUnits(raw, 18);
      const deadline = Math.floor(Date.now() / 1000) + 60 * 20;

      const quotedOut = quoteOutToMin(quoteOut, slippagePct);
      const minOut = ethers.parseUnits(quotedOut, 18);

      let tx;

      if (isWrapPair(inMeta.symbol, outMeta.symbol)) {
        const wrapped = new ethers.Contract(outToken, WRAPPED_ABI, signer);
        tx = await wrapped.deposit({ value: parsedIn });
      } else if (isUnwrapPair(inMeta.symbol, outMeta.symbol)) {
        const wrapped = new ethers.Contract(inToken, WRAPPED_ABI, signer);
        tx = await wrapped.withdraw(parsedIn);
      } else {
        const path = [inToken, outToken];

        if (isNativeSymbol(inMeta.symbol)) {
          tx = await router.swapExactETHForTokens(
            minOut,
            path,
            account,
            deadline,
            { value: parsedIn }
          );
        } else if (isNativeSymbol(outMeta.symbol)) {
          tx = await router.swapExactTokensForETH(
            parsedIn,
            minOut,
            path,
            account,
            deadline
          );
        } else {
          tx = await router.swapExactTokensForTokens(
            parsedIn,
            minOut,
            path,
            account,
            deadline
          );
        }
      }

      setStatus("Swap submitted...");
      await tx.wait();

      setStatus("Swap confirmed");
      await refreshWallet();
      await refreshPool();
    } catch (e: any) {
      setStatus(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  function flipTokens() {
    setInToken(outToken);
    setOutToken(inToken);
    setQuoteOut("");
  }

  const tokenOptions = pairMeta ? [pairMeta.tokenA, pairMeta.tokenB] : [];
  const inMeta = tokenOptions.find((t: any) => t.address.toLowerCase() === inToken.toLowerCase()) || DEFAULT_PAIR.tokenA;
  const outMeta = tokenOptions.find((t: any) => t.address.toLowerCase() === outToken.toLowerCase()) || DEFAULT_PAIR.tokenB;

  return (
    <>
      <Head>
        <title>Swap</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main style={{ maxWidth: 920, margin: isMobile ? "20px auto" : "40px auto", padding: isMobile ? 14 : 20 }}>
        <h1 style={{ marginBottom: 8, fontSize: isMobile ? 28 : 40, lineHeight: 1.05 }}>Swap</h1>
        <div style={{ opacity: 0.78, marginBottom: 20 }}>
          Multi-pair Northbridge DEX swap UI
        </div>

        <div style={{ ...shell(), marginBottom: 18 }}>
          <div style={label()}>Selected Pair</div>
          <select value={pairAddress} onChange={(e) => setPairAddress(e.target.value)} style={{...selectStyle(), width:isMobile ? "100%" : "auto"}}>
            {pairList.map((x) => (
              <option key={x.pair} value={x.pair}>{x.name}</option>
            ))}
          </select>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit,minmax(220px,1fr))", gap: 14, marginBottom: 18 }}>
          <div style={card()}>
            <div style={label()}>Pool</div>
            <div style={value()}>{pairMeta?.pair || DEFAULT_PAIR.pair}</div>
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
              <div style={label()}>From</div>
              <button
                onClick={() => setAmountIn(maxTokenAmount(balances[inToken.toLowerCase()] || "0"))}
                style={miniActionBtn()}
                disabled={busy || !connected}
              >
                Max
              </button>
            </div>
            <div style={{...swapBox(), flexDirection:isMobile ? "column" : "row", alignItems:isMobile ? "stretch" : "center"}}>
              <input
                value={amountIn}
                onChange={(e) => setAmountIn(e.target.value)}
                placeholder="0.0"
                style={mobileSwapInput(isMobile)}
              />
              <select value={inToken} onChange={(e) => setInToken(e.target.value)} style={{...selectStyle(), width:isMobile ? "100%" : "auto"}}>
                {tokenOptions.map((t: any) => (
                  <option key={t.address} value={t.address}>{t.symbol}</option>
                ))}
              </select>
            </div>
            <div style={{ marginTop: 8, fontSize: 13, opacity: 0.78 }}>
              Balance: {balances[inToken.toLowerCase()] || "0"} {inMeta.symbol}
            </div>

            <div style={{marginTop:6}}>
              <span style={approvalBadge(isNativeSymbol(inMeta.symbol) ? false : needApprove, connected)}>
                {isNativeSymbol(inMeta.symbol) ? "Native Coin" : approvalLabel(needApprove, connected)}
              </span>
            </div>
          </div>

          <div style={{ marginTop: 12, textAlign: "center" }}>
            <button onClick={flipTokens} style={{...btnGhost(), width:isMobile ? "100%" : "auto"}} disabled={busy}>
              ⇅ Flip
            </button>
          </div>

          <div style={{ marginTop: 12 }}>
            <div style={label()}>To</div>
            <div style={{...swapBox(), flexDirection:isMobile ? "column" : "row", alignItems:isMobile ? "stretch" : "center"}}>
              <input
                value={quoteOut}
                readOnly
                placeholder="Quoted output"
                style={{ ...mobileSwapInput(isMobile), opacity: 0.92 }}
              />
              <select value={outToken} onChange={(e) => setOutToken(e.target.value)} style={{...selectStyle(), width:isMobile ? "100%" : "auto"}}>
                {tokenOptions.map((t: any) => (
                  <option key={t.address} value={t.address}>{t.symbol}</option>
                ))}
              </select>
            </div>
            <div style={{ marginTop: 8, fontSize: 13, opacity: 0.78 }}>
              Balance: {balances[outToken.toLowerCase()] || "0"} {outMeta.symbol}
            </div>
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
                <div style={label()}>Slippage Tolerance</div>
                <div style={{fontSize:14,opacity:0.78}}>
                  Controls your minimum received protection
                </div>
              </div>

              <div style={{display:"grid",gridTemplateColumns:isMobile ? "repeat(2,minmax(0,1fr))" : "repeat(5,max-content)",gap:8,alignItems:"center",width:isMobile ? "100%" : "auto"}}>
                {["0.1","0.5","1","3"].map((x) => (
                  <button
                    key={x}
                    onClick={() => setSlippagePct(x)}
                    style={{...slippageBtn(slippagePct === x), width:isMobile ? "100%" : "auto"}}
                    disabled={busy}
                  >
                    {x}%
                  </button>
                ))}

                <input
                  value={slippagePct}
                  onChange={(e) => setSlippagePct(e.target.value)}
                  style={{...slippageInput(), width:isMobile ? "100%" : 72}}
                  placeholder="1"
                />
              </div>
            </div>
          </div>

          <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
            {tokenOptions.map((t: any) => (
              <div key={t.address} style={miniCard()}>
                <div style={label()}>{t.symbol}</div>
                <div style={value()}>{balances[t.address.toLowerCase()] || "0"}</div>
                <div style={{ marginTop: 8, fontSize: 12, opacity: 0.78 }}>{short(t.address)}</div>
              </div>
            ))}
          </div>

          <div style={{
            marginTop: 18,
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit,minmax(220px,1fr))",
            gap: 12
          }}>
            <div style={miniCard()}>
              <div style={label()}>Rate</div>
              <div style={value()}>{swapRate(amountIn, quoteOut, inMeta.symbol, outMeta.symbol)}</div>
            </div>

            <div style={miniCard()}>
              <div style={label()}>Minimum Received ({slippagePct || "1"}%)</div>
              <div style={value()}>{minimumReceived(quoteOut, slippagePct)} {outMeta.symbol}</div>
            </div>

            <div style={miniCard()}>
              <div style={label()}>Price Impact</div>
              <div style={value()}>{priceImpactPct(amountIn, quoteOut, reserveInNum, reserveOutNum)}</div>
            </div>

            <div style={miniCard()}>
              <div style={label()}>Route</div>
              <div style={value()}>{inMeta.symbol} → {outMeta.symbol}</div>
            </div>
          </div>

          <div style={{ marginTop: 18, display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3,max-content)", gap: 12, alignItems:"start" }}>
            {connected && isWrappedSymbol(inMeta.symbol) ? (
              <button onClick={wrapNative} style={{...btnGhost(), width:isMobile ? "100%" : "auto"}} disabled={busy}>
                Wrap Native → {inMeta.symbol}
              </button>
            ) : null}

            {connected && !isNativeSymbol(inMeta.symbol) && needApprove ? (
              <button onClick={approveToken} style={{...btnPrimary(), width:isMobile ? "100%" : "auto"}} disabled={busy}>
                Approve {inMeta.symbol}
              </button>
            ) : null}

            <button onClick={swapNow} style={{...btnPrimary(), width:isMobile ? "100%" : "auto"}} disabled={busy || !connected || !amountIn || !quoteOut}>
              Swap {inMeta.symbol} → {outMeta.symbol}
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

function swapBox(): React.CSSProperties {
  return {
    display: "grid",
    gridTemplateColumns: "1fr 160px",
    gap: 10,
    alignItems: "center"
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

function selectStyle(): React.CSSProperties {
  return {
    width: "100%",
    padding: "14px 16px",
    borderRadius: 14,
    border: "1px solid var(--border-color)",
    background: "var(--surface-2)",
    color: "var(--text-main)",
    fontSize: 16,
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




function swapRate(amountIn:string, quoteOut:string, inSymbol:string, outSymbol:string){
  const a = Number(amountIn || 0)
  const q = Number(quoteOut || 0)
  if(!Number.isFinite(a) || !Number.isFinite(q) || a <= 0 || q <= 0) return "-"
  const rate = q / a
  return `1 ${inSymbol} ≈ ${rate.toLocaleString(undefined,{maximumFractionDigits:6})} ${outSymbol}`
}

function priceImpactPct(amountIn:string, quoteOut:string, reserveIn:number, reserveOut:number){
  const a = Number(amountIn || 0)
  const q = Number(quoteOut || 0)
  const rIn = Number(reserveIn || 0)
  const rOut = Number(reserveOut || 0)

  if(!Number.isFinite(a) || !Number.isFinite(q) || !Number.isFinite(rIn) || !Number.isFinite(rOut)) return "0%"
  if(a <= 0 || q <= 0 || rIn <= 0 || rOut <= 0) return "0%"

  const marketRate = rOut / rIn
  const tradeRate = q / a
  if(marketRate <= 0 || tradeRate <= 0) return "0%"

  const impact = ((marketRate - tradeRate) / marketRate) * 100
  const safe = Math.max(0, impact)

  return safe.toLocaleString(undefined,{maximumFractionDigits:4}) + "%"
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


function quoteOutToMin(quoteOut:string, slippagePct:string){
  const q = Number(quoteOut || 0)
  const slip = Number(slippagePct || 0)

  if(!Number.isFinite(q) || q <= 0) return "0"
  if(!Number.isFinite(slip) || slip < 0) return q.toFixed(18)

  const min = q * (1 - slip / 100)
  return Math.max(0, min).toFixed(18)
}

function minimumReceived(quoteOut:string, slippagePct:string){
  const q = Number(quoteOut || 0)
  const slip = Number(slippagePct || 0)

  if(!Number.isFinite(q) || q <= 0) return "0"
  if(!Number.isFinite(slip) || slip < 0) return q.toLocaleString(undefined,{maximumFractionDigits:6})

  return Math.max(0, q * (1 - slip / 100)).toLocaleString(undefined,{maximumFractionDigits:6})
}

function slippageBtn(active:boolean): React.CSSProperties {
  return {
    padding: "8px 12px",
    borderRadius: 10,
    border: active ? "1px solid rgba(122,162,255,0.45)" : "1px solid var(--border-color)",
    background: active
      ? "linear-gradient(90deg, rgba(86,91,255,0.9) 0%, rgba(87,166,255,0.9) 100%)"
      : "var(--surface-2)",
    color: active ? "white" : "var(--text-main)",
    fontWeight: 700,
    cursor: "pointer"
  };
}

function slippageInput(): React.CSSProperties {
  return {
    width: 72,
    padding: "8px 10px",
    borderRadius: 10,
    border: "1px solid var(--border-color)",
    background: "var(--surface-2)",
    color: "var(--text-main)",
    outline: "none"
  };
}


function approvalLabel(needApprove:boolean, connected:boolean){
  if(!connected) return "Wallet not connected"
  if(needApprove) return "Needs Approval"
  return "Approved"
}

function approvalBadge(needApprove:boolean, connected:boolean): React.CSSProperties {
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

  if(needApprove){
    return {
      padding:"4px 8px",
      borderRadius:8,
      border:"1px solid rgba(255,190,80,0.4)",
      background:"rgba(255,190,80,0.15)",
      fontSize:12,
      fontWeight:700
    }
  }

  return {
    padding:"4px 8px",
    borderRadius:8,
    border:"1px solid rgba(120,255,160,0.4)",
    background:"rgba(120,255,160,0.15)",
    fontSize:12,
    fontWeight:700
  }
}


function mobileSwapInput(isMobile:boolean): React.CSSProperties {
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
