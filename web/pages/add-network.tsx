import Head from "next/head";

declare global {
  interface Window {
    ethereum?: any;
  }
}

const CHAIN_ID_HEX = "0x2328";
const CHAIN_NAME = "Northbridge Chain";
const CURRENCY_NAME = "NBCX";
const CURRENCY_SYMBOL = "NBCX";
const DECIMALS = 18;
const RPC_URL = "https://rpc.northbridgechain.com";
const EXPLORER_URL = "https://explorer.northbridgechain.com";

export default function AddNetworkPage() {
  async function addNorthbridge() {
    if (typeof window === "undefined" || !window.ethereum) {
      alert("MetaMask not detected");
      return;
    }

    try {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: CHAIN_ID_HEX,
            chainName: CHAIN_NAME,
            nativeCurrency: {
              name: CURRENCY_NAME,
              symbol: CURRENCY_SYMBOL,
              decimals: DECIMALS
            },
            rpcUrls: [RPC_URL],
            blockExplorerUrls: [EXPLORER_URL]
          }
        ]
      });
    } catch (e: any) {
      alert(e?.message || "Failed to add network");
    }
  }

  return (
    <>
      <Head>
        <title>Add Northbridge to MetaMask</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background: "linear-gradient(135deg, #081126 0%, #0b1732 45%, #0d2241 100%)",
          color: "white"
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: 720,
            borderRadius: 24,
            padding: 28,
            border: "1px solid rgba(255,255,255,0.10)",
            background: "rgba(14,20,38,0.78)",
            boxShadow: "0 24px 80px rgba(0,0,0,0.35)"
          }}
        >
          <div style={{ fontSize: 14, opacity: 0.72, marginBottom: 10 }}>
            NORTHBRIDGE NETWORK
          </div>

          <h1 style={{ margin: 0, fontSize: 42, lineHeight: 1.05 }}>
            Add Northbridge to MetaMask
          </h1>

          <div style={{ marginTop: 14, opacity: 0.82, fontSize: 18, lineHeight: 1.6 }}>
            One click network setup for NBCX wallets, DEX access, and explorer usage.
          </div>

          <div
            style={{
              marginTop: 22,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
              gap: 14
            }}
          >
            <div style={cardStyle()}>
              <div style={labelStyle()}>Chain ID</div>
              <div style={valueStyle()}>{CHAIN_ID_HEX}</div>
            </div>

            <div style={cardStyle()}>
              <div style={labelStyle()}>Currency</div>
              <div style={valueStyle()}>{CURRENCY_SYMBOL}</div>
            </div>

            <div style={cardStyle()}>
              <div style={labelStyle()}>RPC</div>
              <div style={monoStyle()}>{RPC_URL}</div>
            </div>

            <div style={cardStyle()}>
              <div style={labelStyle()}>Explorer</div>
              <div style={monoStyle()}>{EXPLORER_URL}</div>
            </div>
          </div>

          <div style={{ marginTop: 24, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button
              onClick={addNorthbridge}
              style={{
                appearance: "none",
                border: "1px solid rgba(122,162,255,0.45)",
                background: "linear-gradient(90deg, rgba(86,91,255,0.95) 0%, rgba(87,166,255,0.95) 100%)",
                color: "white",
                fontWeight: 800,
                fontSize: 16,
                borderRadius: 14,
                padding: "14px 18px",
                cursor: "pointer",
                boxShadow: "0 18px 48px rgba(53,112,255,0.26)"
              }}
            >
              Add Northbridge to MetaMask
            </button>

            <a
              href="/explorer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "14px 18px",
                borderRadius: 14,
                textDecoration: "none",
                color: "white",
                fontWeight: 800,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.05)"
              }}
            >
              Open Explorer
            </a>
          </div>
        </div>
      </main>
    </>
  );
}

function cardStyle(): React.CSSProperties {
  return {
    borderRadius: 18,
    padding: 16,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(255,255,255,0.04)"
  };
}

function labelStyle(): React.CSSProperties {
  return {
    fontSize: 12,
    opacity: 0.68,
    marginBottom: 8,
    letterSpacing: 0.4
  };
}

function valueStyle(): React.CSSProperties {
  return {
    fontSize: 20,
    fontWeight: 800
  };
}

function monoStyle(): React.CSSProperties {
  return {
    fontSize: 14,
    fontWeight: 700,
    lineHeight: 1.5,
    overflowWrap: "anywhere",
    wordBreak: "break-word",
    fontFamily:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'
  };
}
