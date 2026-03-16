import Link from "next/link";

function sectionStyle(): React.CSSProperties {
  return {
    marginTop: 24,
    padding: 24,
    borderRadius: 20,
    border: "1px solid var(--border-color)",
    background: "var(--surface-2)",
    boxShadow: "0 10px 30px rgba(0,0,0,0.10)",
  };
}

function h2Style(): React.CSSProperties {
  return {
    margin: "0 0 14px",
    fontSize: 30,
    lineHeight: 1.1,
    color: "var(--text-main)",
  };
}

function pStyle(): React.CSSProperties {
  return {
    margin: "0 0 14px",
    fontSize: 18,
    lineHeight: 1.7,
    color: "var(--text-muted)",
  };
}

function ulStyle(): React.CSSProperties {
  return {
    margin: "10px 0 0 22px",
    padding: 0,
    fontSize: 18,
    lineHeight: 1.7,
    color: "var(--text-main)",
  };
}

function statCard(label: string, value: string) {
  return (
    <div
      style={{
        padding: 18,
        borderRadius: 18,
        border: "1px solid var(--border-color)",
        background: "var(--surface-3)",
      }}
    >
      <div style={{ fontSize: 13, letterSpacing: 1, textTransform: "uppercase", color: "var(--text-soft)" }}>
        {label}
      </div>
      <div style={{ marginTop: 8, fontSize: 28, fontWeight: 800, color: "var(--text-main)" }}>
        {value}
      </div>
    </div>
  );
}

export default function WhitepaperV01() {
  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "40px 20px 80px" }}>
      <div
        style={{
          padding: 28,
          borderRadius: 24,
          border: "1px solid var(--border-color)",
          background: "var(--surface-2)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.10)",
        }}
      >
        <div style={{ fontSize: 13, letterSpacing: 1.6, textTransform: "uppercase", color: "var(--text-soft)" }}>
          Northbridge Chain • Whitepaper
        </div>

        <h1
          style={{
            margin: "14px 0 12px",
            fontSize: 58,
            lineHeight: 1.02,
            letterSpacing: -1.5,
            color: "var(--text-main)",
          }}
        >
          NorthbridgeChain Whitepaper
        </h1>

        <p style={{ margin: 0, maxWidth: 860, fontSize: 21, lineHeight: 1.7, color: "var(--text-muted)" }}>
          Northbridge Chain is a proof-of-work blockchain and NBCX ecosystem focused on simple issuance,
          deterministic supply policy, transparent governance, and a native on-chain DeFi stack.
        </p>

        <div
          style={{
            marginTop: 22,
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <Link
            href="/tokenomics"
            style={{
              padding: "12px 16px",
              borderRadius: 14,
              border: "1px solid rgba(122,162,255,0.45)",
              background: "linear-gradient(90deg, rgba(86,91,255,0.9) 0%, rgba(87,166,255,0.9) 100%)",
              color: "white",
              textDecoration: "none",
              fontWeight: 800,
            }}
          >
            View Tokenomics
          </Link>

          <Link
            href="/contracts"
            style={{
              padding: "12px 16px",
              borderRadius: 14,
              border: "1px solid var(--border-color)",
              background: "var(--surface-3)",
              color: "var(--text-main)",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            View Contracts
          </Link>

          <Link
            href="/architecture"
            style={{
              padding: "12px 16px",
              borderRadius: 14,
              border: "1px solid var(--border-color)",
              background: "var(--surface-3)",
              color: "var(--text-main)",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            View Architecture
          </Link>
        </div>
      </div>

      <div
        style={{
          marginTop: 20,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
        }}
      >
        {statCard("Chain ID", "9000")}
        {statCard("Consensus", "PoW")}
        {statCard("Asset", "NBCX")}
        {statCard("Supply Cap", "100M")}
      </div>

      <section style={sectionStyle()}>
        <h2 style={h2Style()}>Executive Summary</h2>
        <p style={pStyle()}>
          Northbridge Chain is designed as a transparent base-layer network with a capped asset supply,
          governance-controlled staking emissions, and a growing explorer plus DEX ecosystem.
        </p>
        <p style={pStyle()}>
          The protocol aims to keep the core model easy to understand: fixed supply asset, visible contracts,
          published emission policy, and auditable governance paths.
        </p>
      </section>

      <section style={sectionStyle()}>
        <h2 style={h2Style()}>Overview</h2>
        <ul style={ulStyle()}>
          <li>Chain ID: 9000</li>
          <li>Asset: NBCX</li>
          <li>Consensus: Proof-of-Work</li>
          <li>Governance: Multisig-led operational control</li>
          <li>Core modules: token, staking, treasury/lock, DEX interfaces</li>
        </ul>
      </section>

      <section style={sectionStyle()}>
        <h2 style={h2Style()}>Architecture</h2>
        <ul style={ulStyle()}>
          <li>NBCX token as the primary ecosystem asset</li>
          <li>Staking contract for locked participation and emissions distribution</li>
          <li>Explorer stack for blocks, transactions, addresses, tokens, and DEX views</li>
          <li>DEX interfaces for swaps, liquidity, pools, trades, depth, and analytics</li>
        </ul>
      </section>

      <section style={sectionStyle()}>
        <h2 style={h2Style()}>Tokenomics</h2>
        <p style={pStyle()}>
          NBCX is intended to operate under a clearly defined supply model with transparent allocations and
          a public emissions framework.
        </p>
        <ul style={ulStyle()}>
          <li>Hard cap target: 100,000,000 NBCX</li>
          <li>Staking rewards allocated from a defined pool</li>
          <li>Treasury and ecosystem allocations managed through governance controls</li>
          <li>No hidden inflation outside the published issuance policy</li>
        </ul>
      </section>

      <section style={sectionStyle()}>
        <h2 style={h2Style()}>Governance</h2>
        <p style={pStyle()}>
          Governance is intended to reduce single-key risk by routing critical control through multisig and
          visible contract ownership. Operational authority should be narrow, explicit, and inspectable.
        </p>
      </section>

      <section style={sectionStyle()}>
        <h2 style={h2Style()}>Roadmap</h2>
        <ul style={ulStyle()}>
          <li>v0.1: contracts deployed, staking UI live, explorer + DEX interface live</li>
          <li>v0.2: contract hardening, audit prep, token verification and explorer upgrades</li>
          <li>v0.3: expanded analytics, better market data, improved docs and infrastructure</li>
          <li>v1.0: production-grade release path with finalized policy and documentation</li>
        </ul>
      </section>
    </div>
  );
}
