import type { NextApiRequest, NextApiResponse } from "next";
import tokens from "../../data/tokens.json";

const WEBSITE_URL = "https://northbridgechain.com";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");

  const rows = Object.entries(tokens).map(([address, meta]: [string, any]) => ({
    address,
    name: String(meta?.name || meta?.symbol || ""),
    symbol: String(meta?.symbol || ""),
    logo: meta?.logo ? `${WEBSITE_URL}${String(meta.logo)}` : null
  }));

  res.status(200).json(rows);
}
