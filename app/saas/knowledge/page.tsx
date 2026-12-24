"use client";
import { DemoSite } from "@/components/Saas";
import { usePortfolioLocale } from "@/components/portfolio-experience";

export default function Page() {
  const { locale } = usePortfolioLocale();
  return <DemoSite site="knowledge" zh={locale === "zh-TW"} />;
}
