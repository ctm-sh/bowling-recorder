import type { Metadata, Viewport } from "next";
import { Figtree, Gothic_A1 } from "next/font/google";
import { APP_NAME, TEAM_NAME } from "@/lib/brand";
import "./globals.css";

// 숫자
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });
// 한글 글리프는 구글이 유니코드 범위별로 나눠 주므로 미리 받지 않는다
const gothic = Gothic_A1({ weight: ["400", "500", "600"], variable: "--font-gothic", preload: false });

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: `${TEAM_NAME} 볼링 동호회 점수 기록 · 팀 배분 · 정산`,
  appleWebApp: { capable: true, title: TEAM_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`h-full antialiased ${figtree.variable} ${gothic.variable}`}>
      <body className="min-h-full">
        <div className="mx-auto min-h-dvh max-w-[480px] bg-surface">{children}</div>
      </body>
    </html>
  );
}
