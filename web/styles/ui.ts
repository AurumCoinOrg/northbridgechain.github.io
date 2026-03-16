export function pageContainer() {
  return {
    maxWidth: 1200,
    margin: "0 auto",
    padding: "32px 20px 80px",
  } as const;
}

export function card() {
  return {
    border: "1px solid var(--border-color)",
    background: "var(--surface-2)",
    borderRadius: 18,
    padding: 18,
    boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
  } as const;
}

export function statCard() {
  return {
    border: "1px solid var(--border-color)",
    background: "var(--surface-3)",
    borderRadius: 16,
    padding: 16,
  } as const;
}

export function buttonPrimary() {
  return {
    borderRadius: 12,
    padding: "12px 16px",
    border: "1px solid rgba(122,162,255,0.4)",
    background: "linear-gradient(90deg,#5865F2,#57A6FF)",
    color: "white",
    fontWeight: 700,
    cursor: "pointer",
  } as const;
}

export function buttonSecondary() {
  return {
    borderRadius: 12,
    padding: "12px 16px",
    border: "1px solid var(--border-color)",
    background: "var(--surface-3)",
    color: "var(--text-main)",
    fontWeight: 600,
    cursor: "pointer",
  } as const;
}
