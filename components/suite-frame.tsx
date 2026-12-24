"use client";

import { Insights } from './Insights';
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { PortfolioExperience, usePortfolioLocale } from './portfolio-experience';
import { Navbar } from './navbar';

export function SuiteFrame({ children }: { children: ReactNode }) {
  return <PortfolioExperience><SuiteFrameContent>{children}</SuiteFrameContent></PortfolioExperience>;
}

function SuiteFrameContent({ children }: { children: ReactNode }) {
  const { t, locale } = usePortfolioLocale();
  const pathname = usePathname();
  if(pathname==="/portfolio"||pathname==="/portfolio/")return <>{children}</>;
  const site = pathname.split("/")[1] || "portfolio";
  return (
    <div data-suite-theme={site} className="suite-frame">
      {!["portfolio","catalog","saas"].includes(site)&&<Navbar />}
      <a href="#suite-content" className="suite-skip">{t('Skip to main content', '跳至主要內容')}</a>
      <div id="suite-content" className="suite-content" tabIndex={-1}>{children}</div>
    {!["portfolio","catalog","saas"].includes(site) && <Insights key={site} site={site} zh={locale==="zh-TW"}/>}
    <footer className="suite-footer"><span>Business Suite <span aria-hidden="true">/</span> {t('Service catalog', '服務型錄')}</span><span>{t('Demo data', '示範資料')} · TWD · Asia/Taipei</span></footer>
    </div>
  );
}
