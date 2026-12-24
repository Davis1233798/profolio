"use client";
import {Menu, Services, inquiry} from "@/components/offer";
import {VoiceExamples} from "@/components/VoiceExamples";
import {Insights} from '@/components/Insights';
import {SaaSDirectory, productCount} from '@/components/Saas';
import SpotlightCard from "@/components/react-bits/SpotlightCard";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePortfolioLocale } from "@/components/portfolio-experience";
import { projectRepositories } from "@/lib/project-repositories";
import { ArrowUpRight, Factory, Database, Calculator, Users, UtensilsCrossed, ShoppingBag, Code2 } from "lucide-react";

const projects = [
  { id: "mes", name: "ForgeFlow", category: "Manufacturing", title: "Every step on the factory floor, in view.", description: "Work orders, production reporting, material lots, and quality records in one workspace.", icon: Factory, color: "#2563eb", steps: ["Orders and materials", "Production reporting", "Material and quality traceability"], limitation: "Equipment data requires connected services; advanced scheduling and rework are not yet implemented." },
  { id: "erp", name: "LedgerWorks", category: "Operations", title: "From inventory to a clearer ledger.", description: "Connect purchasing, warehouse transfers, sales, and accounting.", icon: Database, color: "#047857", steps: ["Purchasing and receiving", "Warehouse transfers", "Accounts and journals"], limitation: "Simplified accounting; invoicing, tax and banking integrations require additional implementation." },
  { id: "pos", name: "CounterPoint", category: "Retail", title: "Simpler checkout, traceable transactions.", description: "Barcode carts, cash checkout, receipts, held carts and shift closing.", icon: Calculator, color: "#b45309", steps: ["Scan and cart", "Checkout and receipts", "Refunds and shift closing"], limitation: "An online demonstration without physical checkout devices or production invoicing." },
  { id: "crm", name: "RelationDesk", category: "Customers", title: "Turn every conversation into an opportunity.", description: "Bring leads, opportunities, follow-ups and support together.", icon: Users, color: "#7c3aed", steps: ["Lead conversion", "Sales pipeline", "Activities and support"], limitation: "Email and SMS integrations and advanced team permissions are not yet implemented." },
  { id: "dining", name: "TableCraft", category: "Dining", title: "From seating to service, keep orders moving.", description: "Connect tables, orders, kitchen workstations and billing.", icon: UtensilsCrossed, color: "#be123c", steps: ["Tables and orders", "Kitchen display", "Bills and simulated payment"], limitation: "Payment is simulated; production payments and kitchen hardware require integration." },
  { id: "shop", name: "MarketLane", category: "Commerce", title: "From discovery to delivery.", description: "Product variants, carts, promotions and orders with a separate operations workspace.", icon: ShoppingBag, color: "#4338ca", steps: ["Variants and cart", "Promotions and orders", "Simulated payment and fulfillment"], limitation: "Payment and shipping adapters are simulated." },
];

const PROJECT_NAMES: Record<string, { en: string; zh: string; categoryEn: string; categoryZh: string }> = {
  mes: {
    en: "ForgeFlow",
    zh: "智慧製造 ForgeFlow",
    categoryEn: "Manufacturing workspace",
    categoryZh: "製造管理 工作空間",
  },
  erp: {
    en: "LedgerWorks",
    zh: "企業營運 LedgerWorks",
    categoryEn: "Operations workspace",
    categoryZh: "營運管理 工作空間",
  },
  pos: {
    en: "CounterPoint",
    zh: "門市零售 CounterPoint",
    categoryEn: "Retail workspace",
    categoryZh: "零售收銀 工作空間",
  },
  crm: {
    en: "RelationDesk",
    zh: "客戶關係 RelationDesk",
    categoryEn: "Customers workspace",
    categoryZh: "客戶關係 工作空間",
  },
  dining: {
    en: "TableCraft",
    zh: "智慧餐飲 TableCraft",
    categoryEn: "Dining workspace",
    categoryZh: "餐飲服務 工作空間",
  },
  shop: {
    en: "MarketLane",
    zh: "品牌電商 MarketLane",
    categoryEn: "Commerce workspace",
    categoryZh: "商務與零售 工作空間",
  },
};

export default function PortfolioPage() {
  const { t, theme, locale, setLocale } = usePortfolioLocale();
  const [stationBase, setStationBase] = useState("");
  useEffect(() => {
    const configured = process.env.NEXT_PUBLIC_STATION_URL;
    if (configured) setStationBase(configured.replace(/\/$/, ""));
    else if (["localhost", "127.0.0.1"].includes(window.location.hostname)) setStationBase(`${window.location.protocol}//${window.location.hostname}:8095`);
  }, []);
  const total = projects.length + productCount;
  const productsLabel = t("Explore "+productCount+" products", "體驗 "+productCount+" 個互動產品");
  const systemsLabel = t("Explore "+projects.length+" enterprise systems", "探索 "+projects.length+" 套企業系統");
  const demoURL = (site: string, view: "front" | "back") => `${stationBase || "https://station.blockchen.duckdns.org"}/${site}/login?view=${view}`;
  const [filter, setFilter] = useState("All systems");
  const [selected, setSelected] = useState<string | null>(null);
  const visible = projects.filter(p => filter === "All systems" || (filter === "Operations and manufacturing" ? ["mes", "erp"].includes(p.id) : !["mes", "erp"].includes(p.id)));
  return <main data-site="portfolio" className="portfolio-page">
    <Menu/>
    <section className="portfolio-hero"><div className="aurora-field" aria-hidden="true"><i/><i/><i/><div className="aurora-grid"/></div>
      <div className="portfolio-hero-copy"><p className="portfolio-eyebrow"><Code2 size={15}/> {t("SERVICE CATALOG","企業服務型錄")}</p>
        <h1>{t("Less rework.","減少重工，")}<br/><span>{t("Faster action.","即時掌握進度。")}</span></h1>
        <p className="portfolio-lead">{t("Connect your machines, orders and teams. Explore "+total+" demos and choose one workflow to improve with custom AI, real-time MQTT or automation.", "串接機台、訂單與團隊。從 "+total+" 個展示找到相近情境，選一段流程，評估 AI 客製化、MQTT 即時監控或流程自動化。")}</p>
        <div className="portfolio-hero-actions"><a href="#services" className="portfolio-primary">{t("Compare services","比較客製方案")} →</a><a className="portfolio-secondary" href={inquiry(t("Workflow assessment","流程評估"),locale==="zh-TW")}>{t("Discuss my workflow","預約需求討論")} ↗</a></div>
        <p className="portfolio-meta"><a href="#work">{systemsLabel} ↓</a>　<a href="#saas">{productsLabel} ↓</a>　<a href="#voice">{t("Voice demo","語音示範")} ↓</a>　<a href="#about">{t("Engineering","工程架構")} ↓</a></p>
      </div>
      <div className="hero-ecosystem">
        <div className="orbital-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit-core">
            <span>BS</span>
            <small>{t("CONNECTED BUSINESS", "連動商業生態")}</small>
          </div>
          <span className="orbit-label label-one">{t("DESIGN", "設計")}</span>
          <span className="orbit-label label-two">{t("BUILD", "構建")}</span>
          <span className="orbit-label label-three">{t("CONNECT", "串聯")}</span>
        </div>
        <div className="portfolio-system-map">
          <div className="map-title flex items-center justify-between">
            <span>{t("THE BUSINESS ECOSYSTEM", "商業系統生態")}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLocale(locale === "zh-TW" ? "en" : "zh-TW")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border border-stone-300 dark:border-stone-600 bg-white/80 dark:bg-stone-800/80 hover:bg-stone-100 dark:hover:bg-stone-700 transition cursor-pointer"
                title={locale === "zh-TW" ? "切換至 English" : "Switch to 繁體中文"}
                aria-label={locale === "zh-TW" ? "Switch ecosystem to English" : "切換商業生態至繁體中文"}
              >
                {locale === "zh-TW" ? "EN" : "繁中"}
              </button>
              <span>01 — {String(projects.length).padStart(2,"0")}</span>
            </div>
          </div>
          <div className="map-grid">
            {projects.map((p, i) => {
              const meta = PROJECT_NAMES[p.id] || { en: p.name, zh: p.name, categoryEn: `${p.category} workspace`, categoryZh: `${t(p.category)} 工作空間` };
              const displayName = locale === "zh-TW" ? meta.zh : meta.en;
              const displayCategory = locale === "zh-TW" ? meta.categoryZh : meta.categoryEn;
              return (
                <Link href={demoURL(p.id, "back")} key={p.id}>
                  <p.icon size={22} strokeWidth={1.4} />
                  <span>
                    <b>{displayName}</b>
                    <small>{displayCategory}</small>
                  </span>
                  <span className="map-number">0{i + 1}</span>
                </Link>
              );
            })}
          </div>
          <div className="map-caption">
            <span className="map-dot" />
            <a href="#saas">{productsLabel} ↗</a>
          </div>
        </div>
      </div>
    </section>
    <div className="portfolio-facts"><div><strong>{total}</strong><span>{t("interactive demos","互動展示")}</span></div><div><strong>{projects.length}</strong><span>{t("enterprise systems","企業系統")}</span></div><div><strong>{productCount}</strong><span>{t("dating and SaaS products","交友與 SaaS 產品")}</span></div><Link href="/platform">{t("Infrastructure center")} <ArrowUpRight size={17}/></Link></div>
    <Services onExplore={()=>setFilter("All systems")}/>
    <VoiceExamples key={locale}/>
    <SaaSDirectory zh={locale==="zh-TW"}/>
    <div id="analytics"><Insights zh={locale==="zh-TW"}/></div>
    <section id="work" className="portfolio-work">
      <div className="portfolio-section-heading"><div><p className="portfolio-eyebrow">{t("01 / ENTERPRISE SYSTEMS","01 / 企業系統")}</p><h2>{t("Every business has its own way of working.")}</h2><p>{t("Choose a system to explore its workflows.")}</p></div><div className="portfolio-filters" aria-label={t("Filter systems")}>{["All systems","Operations and manufacturing","Sales and service"].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{t(f)}</button>)}</div></div>
      <div className="portfolio-cards">{visible.map(p=><SpotlightCard key={p.id} className="project-spotlight" spotlightColor={p.color} intensity={0.16} borderGlow={0.8} theme="light">
        <div id={p.id} className="project-visual" data-project={p.id}><span className="project-icon"><p.icon size={38} strokeWidth={1.2}/></span><span className="project-watermark" aria-hidden="true">{p.id.toUpperCase()}</span><div className="project-flow">{p.steps.map((step,i)=><div key={step}><span>0{i+1}</span><b>{t(step)}</b><span className="flow-line"/></div>)}</div><span className="project-category">{t(p.category)} / {p.id.toUpperCase()}</span></div>
        <div className="project-body"><p className="project-name">{locale === "zh-TW" ? (PROJECT_NAMES[p.id]?.zh || p.name) : p.name}<ArrowUpRight size={17}/></p><h3>{t(p.title)}</h3><p className="project-description">{t(p.description)}</p>
          {selected===p.id&&<div className="project-boundary" id={`boundary-${p.id}`}><b>{t("Scope")}</b><p>{t(p.limitation)}</p><p>{t("Initial records are demonstration data.")}</p></div>}
          <div className="project-actions"><button aria-expanded={selected===p.id} aria-controls={selected===p.id?`boundary-${p.id}`:undefined} onClick={()=>setSelected(selected===p.id?null:p.id)}>{selected===p.id?t("Hide details"):t("View details")}</button><span>{t("Choose a demo role", "選擇示範角色")}</span></div>
          <div className="project-demo-links">
            {p.id === "dining" && (
              <>
                <Link data-demo-view="customer" href="/dining/customer" target="_blank" rel="noopener noreferrer" className="font-bold text-rose-600 dark:text-rose-400">
                  {t("Customer App (RWA)", "📱 用戶端 (RWA/PWA)")} <ArrowUpRight size={15}/>
                </Link>
                <Link href="/dining/front" target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-600 dark:text-blue-400">
                  {t("Front Office", "🍽️ 前台現場")} <ArrowUpRight size={15}/>
                </Link>
                <Link href="/dining/back" target="_blank" rel="noopener noreferrer" className="font-semibold text-amber-600 dark:text-amber-400">
                  {t("Back Kitchen", "🍳 後台廚房")} <ArrowUpRight size={15}/>
                </Link>
                <Link data-demo-view="admin" href="/dining/admin" target="_blank" rel="noopener noreferrer" className="font-semibold text-purple-600 dark:text-purple-400">
                  {t("Manager Console", "📊 店長管理")} <ArrowUpRight size={15}/>
                </Link>
                <Link data-demo-view="franchise" href="/dining/franchise" target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {t("Franchisee Portal", "🏢 加盟門市")} <ArrowUpRight size={15}/>
                </Link>
              </>
            )}
            {p.id === "pos" && (
              <a data-demo-view="customer" href={demoURL(p.id,"front") + "#customer-display"} target="_blank" rel="noopener noreferrer" className="font-semibold text-amber-700 dark:text-amber-400">
                {t("Customer Display", "🖥️ 客顯副屏展示")} <ArrowUpRight size={15}/>
              </a>
            )}
            <a data-demo-view="front" href={demoURL(p.id,"front")} target="_blank" rel="noopener noreferrer">{t("Front-office demo", "前台展示")} <ArrowUpRight size={15}/></a>
            <a data-demo-view="back" href={demoURL(p.id,"back")} target="_blank" rel="noopener noreferrer">{t("Back-office demo", "後台展示")} <ArrowUpRight size={15}/></a>
          </div>
          <a className="station-entry" href={projectRepositories[p.id as keyof typeof projectRepositories]} target="_blank" rel="noopener noreferrer">{t("View source on GitHub")} <ArrowUpRight size={14}/></a>
        </div>
      </SpotlightCard>)}</div>
    </section>
    <section id="about" className="portfolio-about"><div><p className="portfolio-eyebrow">{t("02 / BUILT UNDERNEATH")}</p><h2>{t("Data engineering and AI","資料工程與 AI 分析")}</h2><p>{t("Across "+total+" demos, explore metrics such as unshipped orders and match rates. A compatible local AI model can suggest improvements from aggregate counts. Sample recommendations are labeled separately.", total+" 個展示都提供分析案例，例如電商追蹤已付款未出貨比例，交友平台觀察配對率。裝置支援本機 AI 時，可用彙總數據產生改善建議。頁面另列示範分析供參考。")}</p><Link href="/portfolio">{t("Meet Davis","認識 Davis")} ↗</Link>　<Link href="/platform">{t("Explore infrastructure")} <ArrowUpRight size={15}/></Link></div><div className="portfolio-capabilities">{[["01","Interface and interaction","Responsive workspaces, validation and clear feedback."],["02","Data and workflows","APIs, persistent data, domain services and transaction records."],["03","Testing and delivery","Tests verify amounts, inventory and state transitions; external services require integration."]].map(([n,title,description])=><div key={n}><span>{n}</span><div><h3>{t(title)}</h3><p>{t(description)}</p></div></div>)}</div></section>

    <section className="portfolio-demo-guide"><h2>{t("Which task would you automate first?","你最想省下哪一道手續？")}</h2><p>{t("Choose a front-office or back-office role in an enterprise system, or try a product with test profiles and simulated payments.", "企業系統可選前台或後台角色。交友與 SaaS 產品使用測試資料，付款流程皆為模擬。")}</p><div className="portfolio-hero-actions"><a className="portfolio-primary" href={inquiry(t("Project inquiry","專案合作"),locale==="zh-TW")}>{t("Request an assessment","洽詢專案評估")}</a><a className="portfolio-secondary" href="#work">{systemsLabel}</a></div></section>
  </main>;
}
