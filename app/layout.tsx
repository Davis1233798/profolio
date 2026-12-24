import type { Metadata } from "next";
import "./globals.css";
import { SuiteFrame } from "@/components/suite-frame";

export const metadata: Metadata = {
  title: "Business Suite | Service Catalog · 企業服務型錄",
  description:
    "AI 客製化、MQTT 即時監控、流程自動化與資料工程。Explore enterprise software and SaaS demos.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-stone-50 text-stone-900 flex flex-col font-sans selection:bg-stone-200">
        <SuiteFrame>{children}</SuiteFrame>
      </body>
    </html>
  );
}
