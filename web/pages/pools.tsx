import Head from "next/head";
import { useEffect, useState } from "react";
import { pageContainer } from "../styles/ui";

const FACTORY = "0x5b1211A7880C0B8a49A2495c133e4592EA6f8937";
const ROUTER = "0x55d7E0a93faC96183B71C7e45621cD63bbD4bE7D";

function fmtNum(v: any, maxFrac = 6) {
  const n = Number(v || 0);
  if (!Number.isFinite(n)) return "0";
  return n.toLocaleString(undefined, { maximumFractionDigits: maxFrac });
}

export default function PoolsPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [updated, setUpdated] = useState("-");
  const [err, setErr] = useState("");

  async function load() {
    try {
      setErr("");
      const r = await fetch("/api/pairs");
      const data = await r.json();
      if (!Array.isArray(data)) throw new Error("Invalid pairs response");
      setRows(data);
      setUpdated(new Date().toLocaleTimeString());
    } catch (e: any) {
      setErr(e?.message || "Failed to load pools");
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, []);

  return (
    <>
      <Head>
        <title>Pools</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main style={pageContainer()}>
        <h1 style={{ marginBottom: 8 }}>Pools</h1>
        <div style={{ opacity: 0.72, marginBottom: 20 }}>
          Auto-detected Northbridge DEX pool registry
        </div>

        {err ? (
          <div style={{
            marginBottom: 16,
            padding: "12px 14px",
            borderRadius: 12,
            background: "rgba(239,68,68,0.12)",
            border: "1px solid rgba(239,68,68,0.28)",
            color: "rgba(255,220,220,0.98)"
          }}>
            {err}
          </div>
        ) : null}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14, marginBottom: 18 }}>
          <div style={card()}>
            <div style={label()}>Factory</div>
            <div style={value()}>{FACTORY}</div>
          </div>

          <div style={card()}>
            <div style={label()}>Router</div>
            <div style={value()}>{ROUTER}</div>
          </div>

          <div style={card()}>
            <div style={label()}>Detected Pools</div>
            <div style={big()}>{rows.length}</div>
          </div>

          <div style={card()}>
            <div style={label()}>Last Updated</div>
            <div style={big()}>{updated}</div>
          </div>
        </div>

        <div style={{
          overflowX: "auto",
          borderRadius: 16,
          border: "1px solid var(--border-color)",
          background: "var(--surface-2)"
        }}>
          <table style={{ width: "100%", minWidth: 980, borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={th()}>Pair</th>
                <th style={th()}>Reserve 0</th>
                <th style={th()}>Reserve 1</th>
                <th style={th()}>Approx TVL</th>
                <th style={th()}>24h-ish Volume</th>
                <th style={th()}>Pair Address</th>
                <th style={th()}>Open</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map((x) => (
                <tr key={x.pair} style={{ borderTop: "1px solid var(--surface-3)" }}>
                  <td style={td()}>{x.name}</td>
                  <td style={td()}>{fmtNum(x.token0?.reserve)} {x.token0?.symbol}</td>
                  <td style={td()}>{fmtNum(x.token1?.reserve)} {x.token1?.symbol}</td>
                  <td style={td()}>{fmtNum(x.tvl, 2)}</td>
                  <td style={td()}>{fmtNum(x.volume, 2)}</td>
                  <td style={tdMono()}>{x.pair}</td>
                  <td style={td()}>
                    <a href={`/pool/${x.pair}`} style={{ color: "inherit", textDecoration: "none" }}>
                      Pool →
                    </a>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} style={{ padding: "18px 10px", opacity: 0.78 }}>
                    No pools found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 18, display: "flex", gap: 12, flexWrap: "wrap" }}>
          <a href="/dex" style={pill()}>DEX →</a>
          <a href="/swap" style={pill()}>Swap →</a>
          <a href="/liquidity" style={pill()}>Liquidity →</a>
          <a href="/markets" style={pill()}>Markets →</a>
        </div>
      </main>
    </>
  );
}

function card(): React.CSSProperties {
  return {
    borderRadius: 18,
    border: "1px solid var(--border-color)",
    background: "var(--surface-2)",
    padding: 16
  };
}

function label(): React.CSSProperties {
  return {
    fontSize: 13,
    color: "var(--text-soft)",
    marginBottom: 8
  };
}

function value(): React.CSSProperties {
  return {
    fontSize: 14,
    fontWeight: 700,
    color: "var(--text-main)",
    overflowWrap: "anywhere",
    wordBreak: "break-word"
  };
}

function big(): React.CSSProperties {
  return {
    fontSize: 24,
    fontWeight: 800,
    lineHeight: 1.1,
    color: "var(--text-main)"
  };
}

function pill(): React.CSSProperties {
  return {
    display: "inline-block",
    padding: "10px 14px",
    borderRadius: 14,
    border: "1px solid var(--border-color)",
    background: "var(--surface-3)",
    color: "var(--text-main)",
    textDecoration: "none",
    fontWeight: 700
  };
}

function th(): React.CSSProperties {
  return {
    textAlign: "left",
    padding: "12px 10px",
    color: "var(--text-main)"
  };
}

function td(): React.CSSProperties {
  return {
    padding: "12px 10px",
    color: "var(--text-main)"
  };
}

function tdMono(): React.CSSProperties {
  return {
    padding: "12px 10px",
    color: "var(--text-main)",
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    overflowWrap: "anywhere",
    wordBreak: "break-word"
  };
}
