import type { ReactNode } from "react";
import Header from "./Header";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div style={pageStyle}>
      <Header />
      <main style={mainStyle}>{children}</main>
    </div>
  );
}

const pageStyle: React.CSSProperties = {
  minHeight: "100vh",
  background: "var(--page-bg)",
  color: "var(--text-main)"
};

const mainStyle: React.CSSProperties = {
  maxWidth: 1400,
  margin: "0 auto",
  padding: "0 20px 56px"
};
