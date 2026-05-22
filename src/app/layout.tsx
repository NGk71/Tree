import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "东武刘氏家谱",
  description: "家谱树、人物详情与后台维护"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            东武刘氏家谱
          </Link>
          <nav>
            <Link href="/">家谱树</Link>
            <Link href="/admin">后台维护</Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
