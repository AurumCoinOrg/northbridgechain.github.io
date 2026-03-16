import Head from "next/head";
import Link from "next/link";
import { useEffect, useState } from "react";

function StatCard({
  label,
  value,
  isMobile
}: {
  label: string;
  value: string;
  isMobile: boolean;
}) {
  return (
    <div style={statCardStyle(isMobile)}>
      <div style={statLabelStyle}>{label}</div>
      <div style={statValueStyle(isMobile)}>{value}</div>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  ctaLabel,
  ctaHref
}: {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
}) {
  return (
    <section style={panelStyle}>
      <div style={panelHeaderStyle}>
        <h3 style={panelTitleStyle}>{title}</h3>
        <Link href={ctaHref} style={panelButtonStyle}>
          {ctaLabel}
        </Link>
      </div>
      <p style={panelTextStyle}>{subtitle}</p>
      <div style={placeholderStyle}>
        <div style={placeholderLineStyle} />
        <div style={{ ...placeholderLineStyle, width: "82%" }} />
        <div style={{ ...placeholderLineStyle, width: "68%" }} />
      </div>
    </section>
  );
}

export default function Home() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    function onResize() {
      setIsMobile(window.innerWidth <= 900);
    }
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <>
      <Head>
        <title>Northbridge Chain Explorer</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <section style={heroSectionStyle(isMobile)}>
        <div style={heroInnerStyle}>
          <div style={eyebrowStyle}>Northbridge Chain</div>
          <h1 style={heroTitleStyle(isMobile)}>Northbridge Blockchain Explorer</h1>
          <p style={heroSubtitleStyle(isMobile)}>
            Search blocks, transactions, addresses, tokens and DEX markets.
          </p>

          <div style={searchRowStyle(isMobile)}>
            <div style={searchShellStyle}>
              <input
                placeholder="Search by Address / Tx Hash / Block / Token"
                style={searchInputStyle}
              />
            </div>
            <button style={searchButtonStyle}>Search</button>
          </div>

          <div style={ctaStripStyle(isMobile)}>
            <Link href="/add-network" style={heroPrimaryCtaStyle}>
              Add Northbridge to MetaMask
            </Link>
            <Link href="/project" style={heroSecondaryCtaStyle}>
              View Project Packet
            </Link>
            <a href="https://discord.gg/Pnmy6rQU" target="_blank" rel="noreferrer" style={heroSecondaryCtaStyle}>
              Join Discord
            </a>
          </div>

          <div style={statsGridStyle(isMobile)}>
            <StatCard label="Network" value="Northbridge Chain" isMobile={isMobile} />
            <StatCard label="Price" value="$0.00" isMobile={isMobile} />
            <StatCard label="Transactions" value="Live" isMobile={isMobile} />
            <StatCard label="Latest Block" value="Loading..." isMobile={isMobile} />
          </div>
        </div>
      </section>

      <section style={dashboardGridStyle(isMobile)}>
        <Panel
          title="Latest Blocks"
          subtitle="Recent block production and validator activity."
          ctaLabel="View All Blocks"
          ctaHref="/explorer"
        />
        <Panel
          title="Latest Transactions"
          subtitle="Recent on-chain transfers, swaps and contract calls."
          ctaLabel="View All Transactions"
          ctaHref="/explorer"
        />
        <Panel
          title="Top Tokens"
          subtitle="Tracked token contracts, supply and transfer activity."
          ctaLabel="View All Tokens"
          ctaHref="/tokens"
        />
        <Panel
          title="DEX Markets"
          subtitle="Markets, liquidity and 24h activity across Northbridge DEX."
          ctaLabel="View All Markets"
          ctaHref="/markets"
        />
      </section>
    </>
  );
}

const heroSectionStyle = (isMobile: boolean): React.CSSProperties => ({
  padding: isMobile ? "26px 0 22px" : "60px 0 34px"
});

const heroInnerStyle: React.CSSProperties = {
  maxWidth: 1180
};

const eyebrowStyle: React.CSSProperties = {
  fontSize: 13,
  textTransform: "uppercase",
  letterSpacing: 2,
  color: "var(--text-soft)",
  marginBottom: 18
};

const heroTitleStyle = (isMobile: boolean): React.CSSProperties => ({
  margin: 0,
  fontSize: isMobile ? 28 : 56,
  lineHeight: 1.02,
  letterSpacing: isMobile ? -0.8 : -1.4,
  fontWeight: 800,
  maxWidth: 920,
  color: "var(--text-main)"
});

const heroSubtitleStyle = (isMobile: boolean): React.CSSProperties => ({
  marginTop: 16,
  marginBottom: 22,
  fontSize: isMobile ? 15 : 17,
  lineHeight: 1.6,
  maxWidth: 760,
  color: "var(--text-muted)"
});

const searchRowStyle = (isMobile: boolean): React.CSSProperties => ({
  display: "grid",
  gridTemplateColumns: isMobile ? "1fr" : "1fr 140px",
  gap: 14,
  maxWidth: 1040
});

const searchShellStyle: React.CSSProperties = {
  borderRadius: 18,
  border: "1px solid var(--border-color)",
  background: "var(--surface-2)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)"
};

const searchInputStyle: React.CSSProperties = {
  width: "100%",
  padding: "18px 20px",
  border: "none",
  outline: "none",
  background: "transparent",
  color: "var(--text-main)",
  fontSize: 17
};

const searchButtonStyle: React.CSSProperties = {
  borderRadius: 18,
  border: "1px solid rgba(122,162,255,0.45)",
  background: "linear-gradient(90deg, rgba(86,91,255,0.9) 0%, rgba(87,166,255,0.9) 100%)",
  color: "white",
  fontWeight: 800,
  fontSize: 18,
  cursor: "pointer",
  boxShadow: "0 14px 40px rgba(53,112,255,0.22)",
  minHeight: 58
};

const ctaStripStyle = (isMobile: boolean): React.CSSProperties => ({
  display: "flex",
  gap: 12,
  flexWrap: "wrap",
  marginTop: 20,
  marginBottom: 4
});

const heroPrimaryCtaStyle: React.CSSProperties = {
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

const heroSecondaryCtaStyle: React.CSSProperties = {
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

const statsGridStyle = (isMobile: boolean): React.CSSProperties => ({
  display: "grid",
  gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4, minmax(0, 1fr))",
  gap: 14,
  marginTop: 22
});

const statCardStyle = (isMobile: boolean): React.CSSProperties => ({
  borderRadius: 18,
  border: "1px solid var(--border-color)",
  background: "var(--surface-2)",
  padding: isMobile ? "16px 14px" : "20px 24px",
  minHeight: isMobile ? 96 : 112,
  boxShadow: "0 12px 40px rgba(0,0,0,0.16)",
  overflow: "hidden"
});

const statLabelStyle: React.CSSProperties = {
  fontSize: 13,
  color: "var(--text-soft)",
  marginBottom: 10
};

const statValueStyle = (isMobile: boolean): React.CSSProperties => ({
  fontSize: isMobile ? 16 : 24,
  lineHeight: 1.15,
  fontWeight: 800,
  letterSpacing: -0.4,
  color: "var(--text-main)",
  overflowWrap: "anywhere",
  wordBreak: "break-word"
});

const dashboardGridStyle = (isMobile: boolean): React.CSSProperties => ({
  display: "grid",
  gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
  gap: 18,
  paddingBottom: 28
});

const panelStyle: React.CSSProperties = {
  borderRadius: 22,
  border: "1px solid var(--border-color)",
  background: "var(--surface-2)",
  padding: 26,
  minHeight: 260,
  boxShadow: "0 18px 60px rgba(0,0,0,0.18)"
};

const panelHeaderStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  marginBottom: 14
};

const panelTitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 22,
  fontWeight: 800,
  letterSpacing: -0.4,
  color: "var(--text-main)"
};

const panelButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "10px 14px",
  borderRadius: 12,
  border: "1px solid var(--border-color)",
  background: "var(--surface-3)",
  color: "var(--text-main)",
  textDecoration: "none",
  fontSize: 14,
  fontWeight: 700
};

const panelTextStyle: React.CSSProperties = {
  marginTop: 0,
  color: "var(--text-muted)",
  fontSize: 15,
  lineHeight: 1.6
};

const placeholderStyle: React.CSSProperties = {
  marginTop: 26,
  display: "grid",
  gap: 14
};

const placeholderLineStyle: React.CSSProperties = {
  height: 46,
  borderRadius: 14,
  background: "var(--surface-3)",
  border: "1px solid var(--border-soft)"
};
