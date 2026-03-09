import "./globals.css";

export const metadata = {
  title: "CL 原油价差监控 | Hyperliquid vs CME",
  description: "实时监控 Hyperliquid xyz:CL 与 CME WTI 原油价格价差",
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
