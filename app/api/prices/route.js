export const dynamic = "force-dynamic";
export const revalidate = 0;

async function fetchHyperliquid() {
  const res = await fetch("https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs", dex: "xyz" }),
    cache: "no-store",
  });

  if (!res.ok) throw new Error(`Hyperliquid API returned ${res.status}`);

  const data = await res.json();
  const meta = data[0];
  const ctxs = data[1];
  const universe = meta?.universe || [];
  const clIdx = universe.findIndex((u) => u.name === "xyz:CL");

  if (clIdx < 0 || !ctxs[clIdx]) throw new Error("CL asset not found on Hyperliquid xyz dex");

  const ctx = ctxs[clIdx];
  return {
    markPx: parseFloat(ctx.markPx),
    midPx: ctx.midPx ? parseFloat(ctx.midPx) : null,
    oraclePx: parseFloat(ctx.oraclePx),
    funding: ctx.funding,
    openInterest: ctx.openInterest,
    dayNtlVlm: ctx.dayNtlVlm,
    premium: ctx.premium,
    prevDayPx: ctx.prevDayPx,
  };
}

async function fetchCME() {
  const res = await fetch(
    "https://query1.finance.yahoo.com/v8/finance/chart/CL=F",
    {
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
    },
  );

  if (!res.ok) throw new Error(`Yahoo Finance API returned ${res.status}`);

  const data = await res.json();
  const result = data?.chart?.result?.[0];
  if (!result) throw new Error("No CL=F data in Yahoo Finance response");

  const meta = result.meta;
  const last = meta.regularMarketPrice;
  const prevClose = meta.previousClose;
  const change = last - prevClose;
  const changePct = prevClose ? ((change / prevClose) * 100).toFixed(2) : "0";

  return {
    last,
    name: meta.shortName || "Crude Oil",
    change: change.toFixed(2),
    changePct: changePct + "%",
    open: meta.chartPreviousClose,
    high: meta.regularMarketDayHigh,
    low: meta.regularMarketDayLow,
    prevClose,
    volume: String(meta.regularMarketVolume),
    lastTime: new Date(meta.regularMarketTime * 1000).toISOString(),
    exchange: meta.fullExchangeName,
    contract: meta.symbol,
  };
}

export async function GET() {
  try {
    const [hl, cme] = await Promise.all([
      fetchHyperliquid(),
      fetchCME(),
    ]);

    const spread = hl.markPx - cme.last;
    const spreadPct = cme.last ? (spread / cme.last) * 100 : 0;

    return Response.json({
      hl,
      cme,
      spread,
      spreadPct,
      timestamp: Date.now(),
    });
  } catch (err) {
    return Response.json(
      { error: err.message || "Failed to fetch prices" },
      { status: 500 },
    );
  }
}
