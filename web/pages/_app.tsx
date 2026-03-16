import type { AppProps } from "next/app";
import { useEffect } from "react";
import { loadTheme } from "../lib/theme";
import Layout from "../components/Layout";
import "../styles/globals.css";

export default function App({ Component, pageProps }: AppProps) {
  useEffect(() => {
    loadTheme();
  }, []);

  return (
    <Layout>
      <Component {...pageProps} />
    </Layout>
  );
}
