import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import ThemeMenu from "./ThemeMenu";

type NavItem = {
  href: string;
  label: string;
};

const MAIN_NAV: NavItem[] = [
  { href: "/explorer", label: "Explorer" },
  { href: "/tokens", label: "Tokens" },
  { href: "/contracts", label: "Contracts" },
  { href: "/dex", label: "DEX" },
  { href: "/markets", label: "Markets" },
  { href: "/dex-analytics", label: "Analytics" }
];

const DISCORD_URL = "https://discord.gg/Pnmy6rQU";

const MORE_NAV: NavItem[] = [
  { href: "/staking", label: "Staking" },
  { href: "/wallet", label: "Wallet" },
  { href: "/swap", label: "Swap" },
  { href: "/liquidity", label: "Liquidity" },
  { href: "/pools", label: "Pools" },
  { href: "/chart", label: "Chart" },
  { href: "/depth", label: "Depth" },
  { href: "/trades", label: "Trades" },
  { href: "/contracts-registry", label: "Contracts Registry" },
  { href: "/contract-map", label: "Contract Map" },
  { href: "/network-status", label: "Network Status" },
  { href: "/supply", label: "Supply" },
  { href: "/richlist", label: "Rich List" },
  { href: "/network-health", label: "Network Health" },
  { href: "/transparency", label: "Transparency" },
  { href: "/tokenomics", label: "Tokenomics" },
  { href: "/architecture", label: "Architecture" },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/governance", label: "Governance" },
  { href: "/whitepaper-v0-1", label: "Whitepaper" }
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export default function Header() {
  const router = useRouter();
  const pathname = router.pathname || "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [tickerPrice, setTickerPrice] = useState("-");
  const [tickerChange, setTickerChange] = useState("-");
  const [tickerUp, setTickerUp] = useState(true);

  useEffect(() => {
    function onResize() {
      const mobile = window.innerWidth <= 900;
      setIsMobile(mobile);
      if (!mobile) setMobileOpen(false);
    }
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    const closeMenus = () => {
      setMobileOpen(false);
      setMoreOpen(false);
    };

    router.events.on("routeChangeStart", closeMenus);
    router.events.on("routeChangeComplete", closeMenus);
    router.events.on("hashChangeStart", closeMenus);
    router.events.on("hashChangeComplete", closeMenus);

    return () => {
      router.events.off("routeChangeStart", closeMenus);
      router.events.off("routeChangeComplete", closeMenus);
      router.events.off("hashChangeStart", closeMenus);
      router.events.off("hashChangeComplete", closeMenus);
    };
  }, [router.events]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("[data-more-wrap='true']")) return;
      setMoreOpen(false);
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadTicker() {
      try {
        const r = await fetch("/api/trades");
        const data = await r.json();
        const trades = Array.isArray(data) ? data : [];
        const xs = trades
          .filter((t: any) => String(t?.pairName || "").toUpperCase().includes("NBCX") && String(t?.pairName || "").toUpperCase().includes("WNBCX"))
          .map((t: any) => ({
            price: Number(t?.price || 0),
            timestamp: Number(t?.timestamp || 0)
          }))
          .filter((x: any) => Number.isFinite(x.price) && x.price > 0)
          .sort((a: any, b: any) => b.timestamp - a.timestamp);

        if (!xs.length || cancelled) return;

        const latest = xs[0].price;
        const cutoff = Math.floor(Date.now() / 1000) - 86400;
        const older = xs.filter((x: any) => x.timestamp >= cutoff).sort((a: any, b: any) => a.timestamp - b.timestamp);
        const first = older.length ? older[0].price : latest;
        const change = first > 0 ? ((latest - first) / first) * 100 : 0;

        setTickerPrice(latest.toLocaleString(undefined, { maximumFractionDigits: 6 }));
        setTickerChange(`${change >= 0 ? "+" : ""}${change.toFixed(2)}%`);
        setTickerUp(change >= 0);
      } catch {}
    }

    loadTicker();
    const t = setInterval(loadTicker, 15000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  const allMobileNav = [...MAIN_NAV, ...MORE_NAV];

  return (
    <header style={headerStyle}>
      <div style={utilityBarStyle}>
        <div style={utilityInnerStyle(isMobile)}>
          <div style={utilityLeftStyle(isMobile)}>
            <span style={utilityBadgeStyle(isMobile)}>Northbridge Testnet</span>
            <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
              <span style={utilityMutedStyle(isMobile)}>Gas: 0.01 NBCX</span>
              <span style={tickerWrapStyle(isMobile)}>
                <span style={tickerPairStyle(isMobile)}>WNBCX / USDC</span>
                <span style={tickerPriceStyle(isMobile)}>{tickerPrice}</span>
                <span style={tickerChangeStyle(tickerUp, isMobile)}>{tickerChange}</span>
              </span>
            </div>
          </div>

          <div style={utilityRightStyle}>
            {!isMobile ? <span style={utilityMutedStyle(false)}>Network</span> : null}
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noreferrer"
              style={discordButtonStyle(isMobile)}
            >
              Discord
            </a>
            <ThemeMenu />
            <Link href="/wallet" style={walletButtonStyle(isMobile)}>
              {isMobile ? "Wallet" : "Connect Wallet"}
            </Link>
          </div>
        </div>
      </div>

      <div style={mainBarStyle}>
        <div style={mainInnerStyle(isMobile)}>
          <Link href="/" style={brandStyle(isMobile)}>
            Northbridge
          </Link>

          {isMobile ? (
            <button
              onClick={() => setMobileOpen((v) => !v)}
              style={hamburgerButtonStyle}
              aria-label="Menu"
            >
              ☰
            </button>
          ) : (
            <>
              <nav style={mainNavStyle}>
                {MAIN_NAV.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    style={isActive(pathname, item.href) ? activeNavLinkStyle : navLinkStyle}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div key={pathname} style={moreWrapStyle} data-more-wrap="true">
                <button
                  type="button"
                  onClick={() => setMoreOpen((v) => !v)}
                  style={moreButtonStyle}
                >
                  More
                </button>

                {moreOpen ? (
                  <div style={moreMenuStyle}>
                    {MORE_NAV.map((item) => (
                      <a
                        key={item.href}
                        href={item.href}
                        onClick={(e) => {
                          e.preventDefault();
                          setMoreOpen(false);
                          setMobileOpen(false);
                          router.push(item.href);
                        }}
                        style={moreItemStyle}
                      >
                        {item.label}
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>

        {isMobile && mobileOpen ? (
          <div style={mobileMenuWrapStyle}>
            <div style={mobileMenuInnerStyle}>
              {allMobileNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  style={isActive(pathname, item.href) ? activeMobileLinkStyle : mobileLinkStyle}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}

const headerStyle: React.CSSProperties = {
  position: "sticky",
  top: 0,
  zIndex: 50,
  backdropFilter: "blur(12px)",
  background: "var(--header-bg)",
  borderBottom: "1px solid var(--border-soft)"
};

const utilityBarStyle: React.CSSProperties = {
  borderBottom: "1px solid var(--border-soft)"
};

const utilityInnerStyle = (isMobile: boolean): React.CSSProperties => ({
  maxWidth: 1400,
  margin: "0 auto",
  padding: isMobile ? "10px 14px" : "10px 20px",
  display: "flex",
  alignItems: isMobile ? "flex-start" : "center",
  justifyContent: "space-between",
  gap: isMobile ? 10 : 16
});

const utilityLeftStyle = (isMobile: boolean): React.CSSProperties => ({
  display: "grid",
  gap: isMobile ? 6 : 0,
  alignItems: "center"
});

const utilityRightStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  flexShrink: 0
};

const utilityBadgeStyle = (isMobile: boolean): React.CSSProperties => ({
  color: "var(--text-main)",
  fontSize: isMobile ? 12 : 13,
  fontWeight: 700,
  lineHeight: 1.2
});

const utilityMutedStyle = (isMobile: boolean): React.CSSProperties => ({
  color: "var(--text-muted)",
  fontSize: isMobile ? 12 : 13,
  lineHeight: 1.2
});


const tickerWrapStyle = (isMobile: boolean): React.CSSProperties => ({
  display: "inline-flex",
  alignItems: "center",
  gap: isMobile ? 6 : 8,
  padding: isMobile ? "4px 8px" : "6px 10px",
  borderRadius: 999,
  border: "1px solid var(--border-color)",
  background: "var(--surface-2)",
  fontSize: isMobile ? 11 : 12,
  fontWeight: 600
});

const tickerPairStyle = (isMobile: boolean): React.CSSProperties => ({
  opacity: 0.75,
  fontSize: isMobile ? 10 : 11
});

const tickerPriceStyle = (isMobile: boolean): React.CSSProperties => ({
  fontWeight: 700,
  fontSize: isMobile ? 11 : 12
});

const tickerChangeStyle = (up: boolean, isMobile: boolean): React.CSSProperties => ({
  fontSize: isMobile ? 10 : 11,
  fontWeight: 700,
  color: up ? "#22c55e" : "#ef4444"
});


const discordButtonStyle = (isMobile: boolean): React.CSSProperties => ({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minWidth: isMobile ? 96 : 110,
  padding: isMobile ? "10px 12px" : "10px 14px",
  borderRadius: 12,
  color: "var(--text-main)",
  textDecoration: "none",
  fontWeight: 700,
  fontSize: isMobile ? 14 : 15,
  border: "1px solid var(--border-color)",
  background: "var(--surface-2)",
  whiteSpace: "nowrap"
});

const walletButtonStyle = (isMobile: boolean): React.CSSProperties => ({
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minWidth: isMobile ? 110 : 160,
  padding: isMobile ? "10px 14px" : "10px 16px",
  borderRadius: 12,
  color: "white",
  textDecoration: "none",
  fontWeight: 700,
  fontSize: isMobile ? 14 : 16,
  border: "1px solid rgba(122,162,255,0.45)",
  background: "linear-gradient(90deg, rgba(86,91,255,0.9) 0%, rgba(87,166,255,0.9) 100%)",
  boxShadow: "0 10px 30px rgba(53,112,255,0.2)",
  whiteSpace: "nowrap"
});

const mainBarStyle: React.CSSProperties = {
  borderBottom: "1px solid var(--border-soft)"
};

const mainInnerStyle = (isMobile: boolean): React.CSSProperties => ({
  maxWidth: 1400,
  margin: "0 auto",
  padding: isMobile ? "14px 14px" : "18px 20px",
  display: "grid",
  gridTemplateColumns: isMobile ? "1fr auto" : "220px 1fr auto",
  alignItems: "center",
  gap: isMobile ? 12 : 18
});

const brandStyle = (isMobile: boolean): React.CSSProperties => ({
  color: "var(--text-main)",
  textDecoration: "none",
  fontSize: isMobile ? 18 : 22,
  fontWeight: 800,
  letterSpacing: -0.4
});

const mainNavStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 28,
  flexWrap: "wrap"
};

const navLinkStyle: React.CSSProperties = {
  color: "var(--text-main)",
  textDecoration: "none",
  fontSize: 16,
  fontWeight: 500,
  opacity: 0.86
};

const activeNavLinkStyle: React.CSSProperties = {
  ...navLinkStyle,
  color: "#7ec1ff",
  borderBottom: "2px solid #49b7ff",
  paddingBottom: 8,
  opacity: 1
};

const moreWrapStyle: React.CSSProperties = {
  position: "relative"
};

const moreButtonStyle: React.CSSProperties = {
  border: "none",
  background: "transparent",
  color: "var(--text-main)",
  fontSize: 16,
  fontWeight: 600,
  cursor: "pointer",
  padding: 0
};

const moreMenuStyle: React.CSSProperties = {
  position: "absolute",
  right: 0,
  top: "calc(100% + 12px)",
  minWidth: 240,
  maxHeight: "70vh",
  overflowY: "auto",
  overscrollBehavior: "contain",
  WebkitOverflowScrolling: "touch",
  background: "var(--surface-2)",
  border: "1px solid var(--border-color)",
  borderRadius: 18,
  boxShadow: "0 20px 50px rgba(0,0,0,0.18)",
  padding: 10,
  display: "grid",
  gap: 2
};

const moreItemStyle: React.CSSProperties = {
  color: "var(--text-main)",
  textDecoration: "none",
  padding: "10px 12px",
  borderRadius: 12,
  fontSize: 15
};

const hamburgerButtonStyle: React.CSSProperties = {
  width: 56,
  height: 56,
  borderRadius: 18,
  border: "1px solid var(--border-color)",
  background: "var(--surface-2)",
  color: "var(--text-main)",
  fontSize: 28,
  cursor: "pointer"
};

const mobileMenuWrapStyle: React.CSSProperties = {
  padding: "0 14px 14px"
};

const mobileMenuInnerStyle: React.CSSProperties = {
  display: "grid",
  gap: 4,
  padding: 10,
  background: "var(--surface-2)",
  border: "1px solid var(--border-color)",
  borderRadius: 18,
  boxShadow: "0 20px 50px rgba(0,0,0,0.12)"
};

const mobileLinkStyle: React.CSSProperties = {
  color: "var(--text-main)",
  textDecoration: "none",
  padding: "12px 14px",
  borderRadius: 12,
  fontSize: 16
};

const activeMobileLinkStyle: React.CSSProperties = {
  ...mobileLinkStyle,
  background: "var(--surface-3)",
  fontWeight: 700
};

