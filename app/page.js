"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import SparkLine from "./components/SparkLine";

const REFRESH_MS = 6000;
const MAX_POINTS = 120;

// ── helpers ──
const fmt = (p) => (p == null ? "—" : "$" + Number(p).toFixed(2));
const fmtSpread = (s) => (s == null ? "—" : (s >= 0 ? "+" : "") + "$" + s.toFixed(2));
const fmtPct = (p) => (p == null ? "—" : (s => (s >= 0 ? "+" : "") + s.toFixed(2) + "%")(p));

// ── sub-components ──

function StatusDot({ ok, label }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div
        style={{
          width: 6, height: 6, borderRadius: "50%",
          background: ok ? "var(--green)" : "var(--red)",
          boxShadow: ok ? "0 0 6px var(--green)" : "0 0 6px var(--red)",
          animation: ok ? "pulse 2s ease-in-out infinite" : "none",
        }}
      />
      <span style={{ fontSize: 11, color: "var(--text-dim)", fontFamily: "var(--mono)" }}>{label}</span>
    </div>
  );
}

function PriceCard({ label, sub, price, prev, color, spark }) {
  const diff = price != null && prev != null ? price - prev : null;
  const up = diff == null ? null : diff >= 0;
  return (
    <div style={{
      background: "var(--card)", border: "1px solid var(--card-border)",
      borderRadius: 12, padding: "20px 24px", flex: 1, minWidth: 260,
      position: "relative", overflow: "hidden",
    }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg, ${color}, transparent)` }} />
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: color, boxShadow: `0 0 8px ${color}88` }} />
        <span style={{ fontSize: 13, color: "var(--text-dim)", fontFamily: "var(--mono)", letterSpacing: 1, textTransform: "uppercase" }}>{label}</span>
      </div>
      <div style={{ fontSize: 11, color: "var(--text-dim)", marginBottom: 12, paddingLeft: 16, fontFamily: "var(--mono)" }}>{sub}</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 8 }}>
        <span style={{ fontSize: 36, fontWeight: 700, color: "var(--text)", fontFamily: "var(--mono)", letterSpacing: -1 }}>{fmt(price)}</span>
        {diff != null && (
          <span style={{ fontSize: 14, fontWeight: 600, color: up ? "var(--green)" : "var(--red)", fontFamily: "var(--mono)" }}>
            {up ? "▲" : "▼"} {fmt(Math.abs(diff))}
          </span>
        )}
      </div>
      <SparkLine data={spark} color={color} width={220} height={40} />
    </div>
  );
}

function SpreadGauge({ spread, pct, history }) {
  const c = spread == null ? "var(--text-dim)" : spread >= 0 ? "var(--green)" : "var(--red)";
  const hex = spread == null ? "#8890a4" : spread >= 0 ? "#00e676" : "#ff1744";
  return (
    <div style={{
      background: "var(--card)", border: "1px solid var(--card-border)",
      borderRadius: 12, padding: "24px 32px", textAlign: "center",
      position: "relative", overflow: "hidden",
    }}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at center, ${hex}08, transparent 70%)` }} />
      <div style={{ fontSize: 12, color: "var(--text-dim)", fontFamily: "var(--mono)", textTransform: "uppercase", letterSpacing: 2, marginBottom: 4 }}>
        价差 / Spread
      </div>
      <div style={{ fontSize: 11, color: "var(--text-dim)", fontFamily: "var(--mono)", marginBottom: 16 }}>
        Hyperliquid Mark − CME WTI (Yahoo Finance)
      </div>
      <div style={{ fontSize: 52, fontWeight: 800, color: c, fontFamily: "var(--mono)", letterSpacing: -2, textShadow: `0 0 40px ${hex}44`, lineHeight: 1, marginBottom: 8 }}>
        {fmtSpread(spread)}
      </div>
      <div style={{ fontSize: 20, fontWeight: 600, color: c, fontFamily: "var(--mono)", opacity: 0.8, marginBottom: 16 }}>
        {fmtPct(pct)}
      </div>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <SparkLine data={history} color={hex} width={320} height={52} />
      </div>
    </div>
  );
}

function MetaRow({ data }) {
  if (!data) return null;
  const items = [
    { k: "Funding Rate", v: data.funding ? (parseFloat(data.funding) * 100).toFixed(4) + "%" : "—" },
    { k: "Open Interest", v: data.openInterest ? "$" + Number(parseFloat(data.openInterest) * data.markPx).toLocaleString(undefined, { maximumFractionDigits: 0 }) : "—" },
    { k: "24h Volume", v: data.dayNtlVlm ? "$" + Number(data.dayNtlVlm).toLocaleString(undefined, { maximumFractionDigits: 0 }) : "—" },
    { k: "Premium", v: data.premium ? (parseFloat(data.premium) * 100).toFixed(4) + "%" : "—" },
  ];
  return (
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      {items.map((it) => (
        <div key={it.k} style={{
          background: "var(--card)", border: "1px solid var(--card-border)",
          borderRadius: 8, padding: "10px 16px", flex: 1, minWidth: 140, textAlign: "center",
        }}>
          <div style={{ fontSize: 10, color: "var(--text-dim)", fontFamily: "var(--mono)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>{it.k}</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text)", fontFamily: "var(--mono)" }}>{it.v}</div>
        </div>
      ))}
    </div>
  );
}

function StatsRow({ history }) {
  if (!history || history.length < 2) return null;
  const items = [
    { k: "最大价差", v: fmtSpread(Math.max(...history)) },
    { k: "最小价差", v: fmtSpread(Math.min(...history)) },
    { k: "平均价差", v: fmtSpread(history.reduce((a, b) => a + b, 0) / history.length) },
    { k: "样本数", v: String(history.length) },
  ];
  return (
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      {items.map((s) => (
        <div key={s.k} style={{
          background: "var(--card)", border: "1px solid var(--card-border)",
          borderRadius: 8, padding: "10px 16px", flex: 1, minWidth: 140, textAlign: "center",
        }}>
          <div style={{ fontSize: 10, color: "var(--text-dim)", fontFamily: "var(--mono)", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>{s.k}</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text)", fontFamily: "var(--mono)" }}>{s.v}</div>
        </div>
      ))}
    </div>
  );
}

function HistoryTable({ rows }) {
  if (!rows || rows.length === 0) return null;
  return (
    <div style={{ background: "var(--card)", border: "1px solid var(--card-border)", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--card-border)", fontSize: 12, color: "var(--text-dim)", fontFamily: "var(--mono)", textTransform: "uppercase", letterSpacing: 1.5 }}>
        历史记录 / Recent Ticks
      </div>
      <div style={{ maxHeight: 300, overflowY: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--card-border)" }}>
              {["时间", "HL Mark", "CME(Yahoo)", "Spread", "%"].map((h) => (
                <th key={h} style={{ padding: "10px 14px", fontSize: 11, color: "var(--text-dim)", fontFamily: "var(--mono)", textAlign: "right", fontWeight: 500 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const sc = r.spread >= 0 ? "var(--green)" : "var(--red)";
              return (
                <tr key={i} style={{ borderBottom: "1px solid rgba(30,33,48,0.3)", background: i === 0 ? "rgba(108,92,231,0.05)" : "transparent" }}>
                  <td style={{ padding: "7px 14px", fontSize: 12, color: "var(--text-dim)", fontFamily: "var(--mono)", textAlign: "right" }}>{r.time}</td>
                  <td style={{ padding: "7px 14px", fontSize: 12, color: "var(--text)", fontFamily: "var(--mono)", textAlign: "right" }}>{fmt(r.hl)}</td>
                  <td style={{ padding: "7px 14px", fontSize: 12, color: "var(--text)", fontFamily: "var(--mono)", textAlign: "right" }}>{fmt(r.cme)}</td>
                  <td style={{ padding: "7px 14px", fontSize: 12, color: sc, fontFamily: "var(--mono)", textAlign: "right", fontWeight: 600 }}>{fmtSpread(r.spread)}</td>
                  <td style={{ padding: "7px 14px", fontSize: 12, color: sc, fontFamily: "var(--mono)", textAlign: "right" }}>{fmtPct(r.pct)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Main page ──

export default function Home() {
  const [markPx, setMarkPx] = useState(null);
  const [oraclePx, setOraclePx] = useState(null);
  const [prevMark, setPrevMark] = useState(null);
  const [prevOracle, setPrevOracle] = useState(null);
  const [meta, setMeta] = useState(null);
  const [hlSpark, setHlSpark] = useState([]);
  const [cmeSpark, setCmeSpark] = useState([]);
  const [spreadSpark, setSpreadSpark] = useState([]);
  const [rows, setRows] = useState([]);
  const [connected, setConnected] = useState(false);
  const [lastTs, setLastTs] = useState(null);
  const [err, setErr] = useState(null);

  // alert
  const [alertOn, setAlertOn] = useState(false);
  const [alertThresh, setAlertThresh] = useState(5);
  const [alertFiring, setAlertFiring] = useState(false);
  const audioRef = useRef(null);

  const tick = useCallback(async () => {
    try {
      const res = await fetch("/api/prices");
      if (!res.ok) throw new Error(`API ${res.status}`);
      const d = await res.json();
      if (d.error) throw new Error(d.error);

      setConnected(true);
      setErr(null);

      const hlMark = d.hl.markPx;
      const cmeLast = d.cme.last;

      setPrevMark(markPx);
      setPrevOracle(oraclePx);
      setMarkPx(hlMark);
      setOraclePx(cmeLast);
      setMeta(d.hl);

      const spread = d.spread;
      const pct = d.spreadPct;

      setHlSpark((p) => [...p.slice(-(MAX_POINTS - 1)), hlMark]);
      setCmeSpark((p) => [...p.slice(-(MAX_POINTS - 1)), cmeLast]);
      setSpreadSpark((p) => [...p.slice(-(MAX_POINTS - 1)), spread]);

      const now = new Date();
      setLastTs(now);
      setRows((p) => [
        {
          time: now.toLocaleTimeString("zh-CN", { hour12: false }),
          hl: hlMark,
          cme: cmeLast,
          spread,
          pct,
        },
        ...p,
      ].slice(0, 100));

      // alert
      if (alertOn && Math.abs(spread) > alertThresh) {
        setAlertFiring(true);
        // beep
        try {
          if (!audioRef.current) {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            audioRef.current = ctx;
          }
          const ctx = audioRef.current;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.frequency.value = 880;
          gain.gain.value = 0.15;
          osc.start();
          osc.stop(ctx.currentTime + 0.15);
        } catch (_) {}
      } else {
        setAlertFiring(false);
      }
    } catch (e) {
      setConnected(false);
      setErr(e.message);
    }
  }, [markPx, oraclePx, alertOn, alertThresh]);

  useEffect(() => {
    tick();
    const id = setInterval(tick, REFRESH_MS);
    return () => clearInterval(id);
  }, [tick]);

  const spread = markPx != null && oraclePx != null ? markPx - oraclePx : null;
  const spreadPct = markPx != null && oraclePx != null && oraclePx !== 0 ? ((markPx - oraclePx) / oraclePx) * 100 : null;

  return (
    <div style={{ minHeight: "100vh", padding: "20px 24px", maxWidth: 960, margin: "0 auto" }}>
      {/* ── Header ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 22, fontWeight: 700, fontFamily: "var(--mono)", letterSpacing: -0.5 }}>
              <span style={{ color: "var(--accent)" }}>CL</span>
              <span style={{ color: "var(--text-dim)", fontSize: 16, marginLeft: 8 }}>原油价差监控</span>
            </span>
            {alertFiring && (
              <span style={{
                padding: "3px 10px", borderRadius: 4,
                background: "var(--red-dim)", color: "var(--red)",
                fontSize: 11, fontFamily: "var(--mono)", fontWeight: 700,
                animation: "alertPulse 1s infinite",
                textTransform: "uppercase", letterSpacing: 1,
              }}>⚠ ALERT</span>
            )}
          </div>
          <div style={{ fontSize: 11, color: "var(--text-dim)", fontFamily: "var(--mono)", marginTop: 3 }}>
            Hyperliquid xyz:CL (Mark) vs CME WTI (Yahoo Finance) — 每 {REFRESH_MS / 1000}s 刷新
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <StatusDot ok={connected} label="API" />
          {lastTs && (
            <span style={{ fontSize: 11, color: "var(--text-dim)", fontFamily: "var(--mono)" }}>
              {lastTs.toLocaleTimeString("zh-CN", { hour12: false })}
            </span>
          )}
        </div>
      </div>

      {err && (
        <div style={{
          padding: "10px 16px", marginBottom: 14,
          background: "var(--red-dim)", borderRadius: 8,
          border: "1px solid rgba(255,23,68,0.3)",
          fontSize: 12, color: "var(--red)", fontFamily: "var(--mono)",
        }}>
          {err}
        </div>
      )}

      {/* ── Spread Gauge ── */}
      <SpreadGauge spread={spread} pct={spreadPct} history={spreadSpark} />

      {/* ── Price Cards ── */}
      <div style={{ display: "flex", gap: 14, marginTop: 14, flexWrap: "wrap" }}>
        <PriceCard label="Hyperliquid" sub="xyz:CL Mark Price" price={markPx} prev={prevMark} color="#6c5ce7" spark={hlSpark} />
        <PriceCard label="CME WTI" sub="Yahoo Finance CL=F" price={oraclePx} prev={prevOracle} color="#ffc400" spark={cmeSpark} />
      </div>

      {/* ── Market Meta ── */}
      <div style={{ marginTop: 14 }}>
        <MetaRow data={meta} />
      </div>

      {/* ── Alert Config ── */}
      <div style={{
        marginTop: 14, background: "var(--card)", border: "1px solid var(--card-border)",
        borderRadius: 12, padding: "14px 20px",
        display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap",
      }}>
        <span style={{ fontSize: 12, color: "var(--text-dim)", fontFamily: "var(--mono)", textTransform: "uppercase", letterSpacing: 1 }}>价差报警</span>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, color: "var(--text-dim)", fontFamily: "var(--mono)" }}>阈值 $</span>
          <input
            type="number" value={alertThresh}
            onChange={(e) => setAlertThresh(Number(e.target.value))}
            style={{
              width: 80, padding: "5px 10px",
              background: "var(--bg)", border: "1px solid var(--card-border)",
              borderRadius: 6, color: "var(--text)", fontSize: 13,
              fontFamily: "var(--mono)", outline: "none",
            }}
            step="0.5" min="0"
          />
        </div>
        <button
          onClick={() => setAlertOn(!alertOn)}
          style={{
            padding: "5px 16px", borderRadius: 6, border: "none",
            background: alertOn ? "var(--green)" : "var(--card-border)",
            color: alertOn ? "var(--bg)" : "var(--text-dim)",
            fontSize: 12, fontFamily: "var(--mono)", fontWeight: 600, cursor: "pointer",
          }}
        >{alertOn ? "ON" : "OFF"}</button>
        {alertOn && (
          <span style={{ fontSize: 11, color: "var(--amber)", fontFamily: "var(--mono)" }}>
            |spread| &gt; ${alertThresh} 时触发蜂鸣
          </span>
        )}
      </div>

      {/* ── Stats ── */}
      <div style={{ marginTop: 14 }}>
        <StatsRow history={spreadSpark} />
      </div>

      {/* ── History ── */}
      <div style={{ marginTop: 14 }}>
        <HistoryTable rows={rows} />
      </div>

      {/* ── Footer ── */}
      <div style={{ marginTop: 24, textAlign: "center", fontSize: 10, color: "var(--text-dim)", fontFamily: "var(--mono)", lineHeight: 1.8 }}>
        数据来源: Hyperliquid API · CME WTI via Yahoo Finance (CL=F)
        <br />
        Mark Price = HL链上交易价 · CME Price = Yahoo Finance 实时报价
        <br />
        CME 休市期间价格可能不更新，此时价差可能显著扩大
      </div>
    </div>
  );
}
