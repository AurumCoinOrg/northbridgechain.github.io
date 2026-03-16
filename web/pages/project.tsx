import Head from "next/head";

const DISCORD_URL = "https://discord.gg/Pnmy6rQU";

const packet = {
  chainName: "Northbridge Chain",
  chainId: "9000",
  chainIdHex: "0x2328",
  website: "https://northbridgechain.com",
  explorer: "https://explorer.northbridgechain.com",
  rpc: "https://rpc.northbridgechain.com",
  discord: DISCORD_URL,
  nativeCurrency: {
    name: "Northbridge Coin",
    symbol: "NBCX",
    decimals: "18"
  },
  contracts: {
    factory: "0x5b1211A7880C0B8a49A2495c133e4592EA6f8937",
    router: "0x55d7E0a93faC96183B71C7e45621cD63bbD4bE7D",
    wrappedNative: "0xb4E91c043F1166aB33653ADbE316C7a6423Cb723",
    mainPair: "0xDeCd05D321f405929c5e704f62260f0D45EC0bb9"
  },
  tokens: {
    NBCX: "0x6f6b16c998c74c661cae800ddd60430b42c01d6d",
    WNBCX: "0xb4E91c043F1166aB33653ADbE316C7a6423Cb723"
  }
};

export default function ProjectPage() {
  return (
    <>
      <Head>
        <title>Northbridge Project Packet</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main style={pageStyle}>
        <div style={heroStyle}>
          <div style={eyebrowStyle}>NORTHBRIDGE CHAIN</div>
          <h1 style={titleStyle}>Project Packet</h1>
          <p style={subtitleStyle}>
            Public reference page for wallets, trackers, exchanges, indexers, and community.
          </p>

          <div style={ctaRowStyle}>
            <a href={packet.website} style={primaryButtonStyle}>Website</a>
            <a href={packet.explorer} style={secondaryButtonStyle}>Explorer</a>
            <a href={packet.discord} target="_blank" rel="noreferrer" style={secondaryButtonStyle}>Discord</a>
          </div>
        </div>

        <section style={gridStyle}>
          <Card title="Network">
            <Row label="Chain Name" value={packet.chainName} />
            <Row label="Chain ID" value={packet.chainId} />
            <Row label="Chain ID Hex" value={packet.chainIdHex} />
            <Row label="Native Currency" value={`${packet.nativeCurrency.name} (${packet.nativeCurrency.symbol})`} />
            <Row label="Decimals" value={packet.nativeCurrency.decimals} />
          </Card>

          <Card title="Public Endpoints">
            <Row label="Website" value={packet.website} mono />
            <Row label="Explorer" value={packet.explorer} mono />
            <Row label="RPC" value={packet.rpc} mono />
            <Row label="Discord" value={packet.discord} mono />
          </Card>

          <Card title="Core Contracts">
            <Row label="Factory" value={packet.contracts.factory} mono />
            <Row label="Router" value={packet.contracts.router} mono />
            <Row label="Wrapped Native" value={packet.contracts.wrappedNative} mono />
            <Row label="Main Pair" value={packet.contracts.mainPair} mono />
          </Card>

          <Card title="Token Addresses">
            <Row label="NBCX" value={packet.tokens.NBCX} mono />
            <Row label="WNBCX" value={packet.tokens.WNBCX} mono />
            <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a href="/api/network" style={chipStyle}>/api/network</a>
              <a href="/api/tokens" style={chipStyle}>/api/tokens</a>
              <a href="/markets" style={chipStyle}>Markets</a>
              <a href="/pools" style={chipStyle}>Pools</a>
            </div>
          </Card>
        </section>
      </main>
    </>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={cardStyle}>
      <h2 style={cardTitleStyle}>{title}</h2>
      {children}
    </section>
  );
}

function Row({
  label,
  value,
  mono
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div style={rowStyle}>
      <div style={rowLabelStyle}>{label}</div>
      <div style={mono ? monoValueStyle : valueStyle}>{value}</div>
    </div>
  );
}

const pageStyle: React.CSSProperties = {
  maxWidth: 1180,
  margin: "0 auto",
  padding: "36px 20px 48px"
};

const heroStyle: React.CSSProperties = {
  marginBottom: 26
};

const eyebrowStyle: React.CSSProperties = {
  fontSize: 12,
  letterSpacing: 2,
  textTransform: "uppercase",
  color: "var(--text-soft)",
  marginBottom: 12
};

const titleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 44,
  lineHeight: 1.04,
  fontWeight: 800,
  color: "var(--text-main)"
};

const subtitleStyle: React.CSSProperties = {
  marginTop: 14,
  marginBottom: 20,
  maxWidth: 760,
  fontSize: 17,
  lineHeight: 1.6,
  color: "var(--text-muted)"
};

const ctaRowStyle: React.CSSProperties = {
  display: "flex",
  gap: 12,
  flexWrap: "wrap"
};

const primaryButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "12px 16px",
  borderRadius: 14,
  textDecoration: "none",
  color: "white",
  fontWeight: 800,
  border: "1px solid rgba(122,162,255,0.45)",
  background: "linear-gradient(90deg, rgba(86,91,255,0.9) 0%, rgba(87,166,255,0.9) 100%)"
};

const secondaryButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "12px 16px",
  borderRadius: 14,
  textDecoration: "none",
  color: "var(--text-main)",
  fontWeight: 800,
  border: "1px solid var(--border-color)",
  background: "var(--surface-2)"
};

const gridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))",
  gap: 16
};

const cardStyle: React.CSSProperties = {
  borderRadius: 22,
  border: "1px solid var(--border-color)",
  background: "var(--surface-2)",
  padding: 22,
  boxShadow: "0 18px 60px rgba(0,0,0,0.16)"
};

const cardTitleStyle: React.CSSProperties = {
  margin: "0 0 14px 0",
  fontSize: 22,
  fontWeight: 800,
  color: "var(--text-main)"
};

const rowStyle: React.CSSProperties = {
  padding: "10px 0",
  borderTop: "1px solid rgba(255,255,255,0.06)"
};

const rowLabelStyle: React.CSSProperties = {
  fontSize: 12,
  color: "var(--text-soft)",
  marginBottom: 6,
  letterSpacing: 0.3
};

const valueStyle: React.CSSProperties = {
  fontSize: 15,
  fontWeight: 700,
  color: "var(--text-main)",
  overflowWrap: "anywhere",
  wordBreak: "break-word"
};

const monoValueStyle: React.CSSProperties = {
  ...valueStyle,
  fontFamily:
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'
};

const chipStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "8px 12px",
  borderRadius: 999,
  border: "1px solid var(--border-color)",
  background: "var(--surface-3)",
  color: "var(--text-main)",
  textDecoration: "none",
  fontWeight: 700,
  fontSize: 13
};
