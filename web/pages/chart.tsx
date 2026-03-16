import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import { ethers } from "ethers";
import { createChart, CandlestickSeries, HistogramSeries } from "lightweight-charts";

const RPC_URL = "https://rpc.northbridgechain.com";

const PAIR_ABI = [
  "event Swap(address indexed sender,uint amount0In,uint amount1In,uint amount0Out,uint amount1Out,address indexed to)",
  "function getReserves() view returns (uint112 reserve0,uint112 reserve1,uint32 blockTimestampLast)",
  "function token0() view returns (address)",
  "function token1() view returns (address)"
];

type Candle = {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
};

type VolumeBar = {
  time: number;
  value: number;
};

const TIMEFRAMES = [
  { key: "5m", label: "5m", bucketSec: 300 },
  { key: "15m", label: "15m", bucketSec: 900 },
  { key: "1h", label: "1h", bucketSec: 3600 },
  { key: "4h", label: "4h", bucketSec: 14400 }
] as const;

function buildCandles(
  points: Array<{ time: number; price: number; volume: number }>,
  bucketSec: number
) {
  const buckets = new Map<number, { open: number; high: number; low: number; close: number; volume: number }>();

  for (const pt of points) {
    const bucket = Math.floor(pt.time / bucketSec) * bucketSec;

    if (!buckets.has(bucket)) {
      buckets.set(bucket, {
        open: pt.price,
        high: pt.price,
        low: pt.price,
        close: pt.price,
        volume: pt.volume
      });
      continue;
    }

    const row = buckets.get(bucket)!;
    row.high = Math.max(row.high, pt.price);
    row.low = Math.min(row.low, pt.price);
    row.close = pt.price;
    row.volume += pt.volume;
  }

  const times = Array.from(buckets.keys()).sort((a, b) => a - b);

  const candles: Candle[] = times.map((t) => {
    const row = buckets.get(t)!;
    return {
      time: t,
      open: row.open,
      high: row.high,
      low: row.low,
      close: row.close
    };
  });

  const volumes: VolumeBar[] = times.map((t) => {
    const row = buckets.get(t)!;
    return {
      time: t,
      value: row.volume
    };
  });

  return { candles, volumes };
}

export default function ChartPage() {
  const router = useRouter();
  const chartRef = useRef<HTMLDivElement | null>(null);
  const [pairList, setPairList] = useState<any[]>([]);
  const [pair, setPair] = useState<any>(null);
  const [timeframe, setTimeframe] = useState<(typeof TIMEFRAMES)[number]["key"]>("5m");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [lastUpdated, setLastUpdated] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    async function loadPairs() {
      try {
        const r = await fetch("/api/pairs");
        if (!r.ok) return;
        const raw = await r.json();
        if (!Array.isArray(raw) || !raw.length) return;

        const formatted = raw.map((p: any) => ({
          name: String(p?.name || `${p?.token0?.symbol || "TOKEN0"} / ${p?.token1?.symbol || "TOKEN1"}`),
          pair: String(p?.pair || ""),
          token0: p?.token0 || null,
          token1: p?.token1 || null
        })).filter((x: any) => x.pair);

        if (!formatted.length) return;

        setPairList(formatted);

        const q = String(router.query.pair || "").toLowerCase();
        const chosen =
          formatted.find((x: any) => String(x.pair || "").toLowerCase() === q) ||
          formatted[0];

        setPair(chosen);
      } catch {}
    }

    loadPairs();
  }, [router.query.pair]);

  async function loadChart() {
    try {
      setLoading(true);
      setErr("");

      if (!pair?.pair) return;

      const provider = new ethers.JsonRpcProvider(RPC_URL);
      const pairContract = new ethers.Contract(pair.pair, PAIR_ABI, provider);

      const latest = await provider.getBlockNumber();
      const fromBlock = Math.max(latest - 9500, 0);

      const rawLogs = await pairContract.queryFilter(pairContract.filters.Swap(), fromBlock, latest);
      const logs: any[] = rawLogs as any[];

      const points: Array<{ time: number; price: number; volume: number }> = [];

      for (const log of logs) {
        const block = await provider.getBlock(log.blockNumber);
        if (!block) continue;

        const a0in = Number(ethers.formatUnits(log.args.amount0In, 18));
        const a1in = Number(ethers.formatUnits(log.args.amount1In, 18));
        const a0out = Number(ethers.formatUnits(log.args.amount0Out, 18));
        const a1out = Number(ethers.formatUnits(log.args.amount1Out, 18));

        let price = 0;
        let volume = 0;

        if (a0in > 0 && a1out > 0) {
          price = a1out / a0in;
          volume = a0in;
        }

        if (a1in > 0 && a0out > 0) {
          price = a1in / a0out;
          volume = a0out;
        }

        if (price > 0) {
          points.push({
            time: Number(block.timestamp),
            price,
            volume
          });
        }
      }

      const tf = TIMEFRAMES.find((x) => x.key === timeframe) || TIMEFRAMES[0];
      const { candles, volumes } = buildCandles(points, tf.bucketSec);
      renderChart(candles, volumes);
      setLastUpdated(Date.now());
    } catch (e: any) {
      setErr(e?.message || "Failed to load chart");
      renderChart([], []);
    } finally {
      setLoading(false);
    }
  }

  function renderChart(candles: Candle[], volumes: VolumeBar[]) {
    if (!chartRef.current) return;

    chartRef.current.innerHTML = "";

    const width = Math.max(320, chartRef.current.clientWidth || 900);

    const chart = createChart(chartRef.current, {
      layout: {
        background: { color: "#0b0b0f" },
        textColor: "#d1d5db"
      },
      grid: {
        vertLines: { color: "#1f2937" },
        horzLines: { color: "#1f2937" }
      },
      width,
      height: 560,
      rightPriceScale: {
        borderColor: "#374151"
      },
      timeScale: {
        borderColor: "#374151",
        timeVisible: true,
        secondsVisible: false
      }
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#22c55e",
      downColor: "#ef4444",
      borderUpColor: "#22c55e",
      borderDownColor: "#ef4444",
      wickUpColor: "#22c55e",
      wickDownColor: "#ef4444"
    });

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: {
        type: "volume"
      },
      priceScaleId: ""
    });

    candleSeries.setData(candles as any);
    volumeSeries.setData(
      volumes.map((x, i) => {
        const c = candles[i];
        const isUp = c ? c.close >= c.open : true;
        return {
          time: x.time,
          value: x.value,
          color: isUp ? "rgba(34,197,94,0.45)" : "rgba(239,68,68,0.45)"
        };
      }) as any
    );

    chart.priceScale("").applyOptions({
      scaleMargins: {
        top: 0.82,
        bottom: 0
      }
    });

    chart.timeScale().fitContent();

    const onResize = () => {
      if (!chartRef.current) return;
      chart.applyOptions({ width: Math.max(320, chartRef.current.clientWidth || 900) });
    };

    window.addEventListener("resize", onResize);
  }

  useEffect(() => {
    function onResize() {
      setIsMobile(window.innerWidth <= 700);
    }
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);


  useEffect(() => {
    const qtf = String(router.query.tf || "").toLowerCase();
    const found = TIMEFRAMES.find((x) => x.key === qtf);
    if (found) setTimeframe(found.key);
  }, [router.query.tf]);

  useEffect(() => {
    if (!pair?.pair) return;

    loadChart();

    const t = setInterval(() => {
      loadChart();
    }, 20000)

    function onVisible(){
      if(document.visibilityState === "visible"){
        loadChart()
      }
    }

    document.addEventListener("visibilitychange", onVisible)

    return () => {
      clearInterval(t)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [pair?.pair, timeframe]);

  return (
    <>
      <Head>
        <title>DEX Chart</title>
      </Head>

      <div style={{ maxWidth: 1100, margin: isMobile ? "20px auto" : "40px auto", padding: isMobile ? "0 14px" : "0 20px" }}>
        <h1 style={{ fontSize: isMobile ? 28 : 40, lineHeight: 1.05, margin: "0 0 10px" }}>Northbridge DEX Chart</h1>

        <div style={{ display:"flex",alignItems:isMobile ? "flex-start" : "center",justifyContent:"space-between",gap:12,flexWrap:"wrap", marginBottom: 18 }}>
          <div style={{ opacity: 0.72 }}>
            Candlesticks + volume for the selected trading pair
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",width:isMobile ? "100%" : "auto"}}>
            <span style={chartStatusBadge(err ? "error" : loading ? "refreshing" : "live")}>
              {err ? "Error" : loading ? "Refreshing" : "Live"}
            </span>
            <span style={{fontSize:12,opacity:0.72}}>
              {lastUpdated ? `Updated ${relativeChartMs(lastUpdated)}` : "Waiting for data"}
            </span>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "auto 1fr auto", gap: 12, alignItems: "center" }}>
          <select
            value={pair?.pair || ""}
            onChange={(e) => {
              const nextPair = pairList.find((x: any) => x.pair === e.target.value);
              if (nextPair) {
                setPair(nextPair);
                router.replace(`/chart?pair=${nextPair.pair}&tf=${timeframe}`, undefined, { shallow: true });
              }
            }}
            style={{
              width: isMobile ? "100%" : 260,
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid var(--border-color)",
              background: "var(--surface-2)",
              color: "var(--text-main)"
            }}
          >
            {pairList.map((p: any) => (
              <option key={p.pair} value={p.pair}>
                {p.name}
              </option>
            ))}
          </select>

          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2,minmax(0,1fr))" : "repeat(4,max-content)", gap: 8, width: isMobile ? "100%" : "auto" }}>
            {TIMEFRAMES.map((tf) => {
              const active = tf.key === timeframe;
              return (
                <button
                  key={tf.key}
                  onClick={() => {
                    setTimeframe(tf.key);
                    router.replace(`/chart?pair=${pair.pair}&tf=${tf.key}`, undefined, { shallow: true });
                  }}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 12,
                    border: active ? "1px solid rgba(122,162,255,0.45)" : "1px solid var(--border-color)",
                    background: active
                      ? "linear-gradient(90deg, rgba(86,91,255,0.9) 0%, rgba(87,166,255,0.9) 100%)"
                      : "var(--surface-2)",
                    color: active ? "white" : "var(--text-main)",
                    fontWeight: 700,
                    cursor: "pointer"
                  }}
                >
                  {tf.label}
                </button>
              );
            })}
          </div>

          <a
            href={pair?.pair ? `/pool/${pair.pair}` : "#"}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: isMobile ? "100%" : "auto",
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid var(--border-color)",
              background: "var(--surface-3)",
              color: "var(--text-main)",
              textDecoration: "none",
              fontWeight: 700
            }}
          >
            Open Pool
          </a>
        </div>

        {err ? (
          <div style={{ marginTop: 16, color: "#ef4444" }}>
            {err}
          </div>
        ) : null}

        {loading ? (
          <div style={{ marginTop: 16, opacity: 0.72 }}>
            Loading chart...
          </div>
        ) : null}

        <div
          ref={chartRef}
          style={{
            marginTop: 24,
            width: "100%",
            minHeight: isMobile ? 420 : 560,
            borderRadius: 18,
            overflow: "hidden",
            border: "1px solid var(--border-color)",
            background: "#0b0b0f"
          }}
        />
      </div>
    </>
  );
}


function relativeChartMs(ts:number){
const diff = Math.max(0, Date.now() - Number(ts || 0))
const sec = Math.floor(diff / 1000)
if(sec < 60) return `${sec}s ago`
const min = Math.floor(sec / 60)
if(min < 60) return `${min}m ago`
const hr = Math.floor(min / 60)
return `${hr}h ago`
}

function chartStatusBadge(kind:"live"|"refreshing"|"error"): React.CSSProperties {
if(kind === "live"){
  return {
    display:"inline-flex",
    alignItems:"center",
    justifyContent:"center",
    padding:"6px 10px",
    borderRadius:999,
    fontSize:12,
    fontWeight:800,
    border:"1px solid rgba(34,197,94,0.30)",
    background:"rgba(34,197,94,0.12)",
    color:"#16a34a"
  };
}
if(kind === "refreshing"){
  return {
    display:"inline-flex",
    alignItems:"center",
    justifyContent:"center",
    padding:"6px 10px",
    borderRadius:999,
    fontSize:12,
    fontWeight:800,
    border:"1px solid rgba(245,158,11,0.30)",
    background:"rgba(245,158,11,0.12)",
    color:"#d97706"
  };
}
return {
  display:"inline-flex",
  alignItems:"center",
  justifyContent:"center",
  padding:"6px 10px",
  borderRadius:999,
  fontSize:12,
  fontWeight:800,
  border:"1px solid rgba(239,68,68,0.30)",
  background:"rgba(239,68,68,0.12)",
  color:"#dc2626"
};
}
