import { useEffect } from "react";
import { useRouter } from "next/router";

export default function WhitepaperRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/whitepaper-v0-1");
  }, [router]);

  return null;
}
