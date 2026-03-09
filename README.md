# CL 原油价差监控 — Hyperliquid vs CME WTI

实时监控 Hyperliquid `xyz:CL` 原油永续合约与 CME WTI 原油（Oracle 价格）的价差。

## 功能

- **实时价差** — Mark Price (HL) vs Oracle Price (CME)，每 6 秒刷新
- **Sparkline 趋势图** — 分别展示 HL / CME / Spread 的走势
- **市场指标** — Funding Rate、Open Interest、24h Volume、Premium
- **价差报警** — 设置阈值，超出时蜂鸣提醒
- **历史记录表** — 最近 100 条 tick 数据

## 架构

```
浏览器 → /api/prices (Next.js API Route) → Hyperliquid API
```

通过 Next.js API Route 做服务端代理，绕过 CORS 限制。

- `markPx` = Hyperliquid 链上标记价格（交易价）
- `oraclePx` = 验证节点上报的 CME WTI 参考价格

## 部署到 Vercel

```bash
# 1. 安装依赖
npm install

# 2. 本地运行测试
npm run dev

# 3. 部署
npx vercel
# 或者 push 到 GitHub 后在 Vercel dashboard 里导入
```

### 一键部署

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR_USER/cl-spread-monitor)

## 注意事项

- **CME 休市期间**（美东周五下午~周日晚），Oracle Price 可能不更新，Hyperliquid 上如果有交易活动，价差会显著扩大
- **Oracle Price 不等于 CME 实时价格**，它是 Hyperliquid 验证节点定期上报的参考价，有轻微延迟
- 如需更精确的 CME 实时价格，可以接入 CME Market Data 或 Interactive Brokers API（需要付费/开户）

## 技术栈

- Next.js 14 (App Router)
- React 18
- 纯 CSS（无第三方 UI 库）
- Hyperliquid Info API
