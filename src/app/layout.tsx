import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR } from "next/font/google";
import { StoreProvider } from "@/components/store";
import { TabBar } from "@/components/ui";
import "./globals.css";

const noto = Noto_Sans_KR({
  variable: "--font-noto",
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: "옷날씨 · 내 옷장으로 코디하는 날씨 앱",
  description: "기상청·에어코리아 공공데이터와 Gemini AI로 내 옷장에 있는 옷만으로 오늘 코디를 추천해요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F5F7FB",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${noto.variable} antialiased`}>
      <body>
        <StoreProvider>
          <main className="relative mx-auto min-h-dvh max-w-[430px] bg-surface pb-24 shadow-[0_0_40px_rgba(31,42,68,0.08)]">
            {children}
          </main>
          <TabBar />
        </StoreProvider>
      </body>
    </html>
  );
}
