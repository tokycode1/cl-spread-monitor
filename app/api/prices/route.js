// app/api/prices/route.js
// Server-side proxy — no CORS issues
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const res = await fetch("https://api.hyperliquid.xyz/info", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "metaAndAssetCtxs", dex: "xyz" }),
      cache: "no-store",
    });

    if (!res.ok) {
      return Response.json(
        { error: `Hyperliquid API returned ${res.status}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const meta = data[0];
    const ctxs = data[1];
    const universe = meta?.universe || [];

    // Find CL asset
    const clIdx = universe.findIndex((u) => u.name === "xyz:CL");

    if (clIdx < 0 || !ctxs[clIdx]) {
      return Response.json(
        { error: "CL asset not found in xyz dex" },
        { status: 404 }
      );
    }

    const ctx = ctxs[clIdx];

    return Response.json({
      markPx: parseFloat(ctx.markPx),
      oraclePx: parseFloat(ctx.oraclePx),
      midPx: ctx.midPx ? parseFloat(ctx.midPx) : null,
      funding: ctx.funding,
      openInterest: ctx.openInterest,
      dayNtlVlm: ctx.dayNtlVlm,
      premium: ctx.premium,
      prevDayPx: ctx.prevDayPx,
      timestamp: Date.now(),
    });
  } catch (err) {
    return Response.json(
      { error: err.message || "Failed to fetch from Hyperliquid" },
      { status: 500 }
    );
  }
}
