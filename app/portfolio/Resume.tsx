"use client";
import Link from "next/link";
import {usePortfolioLocale} from "@/components/portfolio-experience";
import {ArrowUpRight,ArrowDown} from "lucide-react";
import {projectRepositories} from "@/lib/project-repositories";
import {ownerEmail} from "@/components/Insights";
import "./resume.css";

export default function Resume(){
 const {t}=usePortfolioLocale();
 const work=[
  ["01","MES × ERP",t("Trace a work order","追一張工單"),t("I work on MES integration, from material issues and production reporting to the ERP handoff. I map who owns each field and how a failed transfer can be replayed safely.","我負責 MES 端的系統整合，從領料、報工一路追到 ERP 回寫。對接時先確認每個欄位由誰維護，再定義傳送失敗後如何補送、如何避免重複入帳。"),"/catalog#mes",t("See production reporting","看報工展示")],
  ["02","SQL Server × MariaDB",t("Connect the shop floor to the cloud","讓地端和雲端對得起來"),t("I work on two-way synchronization between on-premises SQL Server and MariaDB on Google Cloud. My checks include delayed updates, conflicts and reconnecting after an outage.","我做過地端 SQL Server 與 Google Cloud 上 MariaDB 的雙向資料同步。驗收時會檢查更新延遲、兩端同時修改的衝突，以及斷線恢復後能否補齊資料。"),"/catalog#erp",t("Explore inventory transfers","看庫存調撥展示")],
  ["03","MQTT × API",t("Make an alert actionable","讓告警有人接手"),t("My integration work includes MQTT, APIs and local deployments. For a machine stoppage, I would connect the event to a work order and track who acknowledged it and when.","我有 MQTT、API 串接和地端部署經驗。以機台停機為例，我會把事件對應到工單，讓當班人員能看見異常，也讓交班的人知道誰已確認、還有哪些待辦。"),"/catalog#mqtt",t("See a monitoring scenario","看監控情境")]
 ];
 return <main className="dc">
   <nav><a href="#intro">DC<span> / </span>Davis Chen</a><Link href="/catalog">{t("Portfolio","作品集")} ↗</Link></nav>
   <header id="intro">
     <small>TAICHUNG, TW　 /　 SYSTEMS INTEGRATION</small>
     <h1>{t("ERP says “done.”","ERP 顯示已完工，")}<br/><em>{t("The line is waiting.","現場卻還在等料。")}</em></h1>
     <p>{t("Where would you look first? I’d follow one work order from the operator’s last action to the ERP record. That’s where a missing update or a duplicate often shows up.","你會先查哪裡？我會請現場挑一張工單，從最後一次操作追到 ERP 的紀錄。少傳一次、重送兩次，或是兩邊對「完工」的定義不同，都得靠這條紀錄釐清。")}</p>
     <div className="dc-author"><b>Davis Chen</b><span>{t("Systems integration engineer · Manufacturing & data","系統整合工程師 · 智慧製造與資料工程")}</span></div>
     <div className="dc-links"><a href="#career">{t("Read my résumé","看我的履歷")} <ArrowDown size={17}/></a><Link href="/catalog#work">{t("Explore my work","直接看作品")} <ArrowUpRight size={17}/></Link></div>
   </header>
   <section id="career"><small>01　/　EXPERIENCE</small>
     <h2>{t("From production to data","從製造現場到資料工程")}</h2>
     <p>{t("MES engineering at 展易科技 · Enterprise integration, database performance and hybrid deployment.","展易科技 · MES 工程與企業系統整合。工作涵蓋 ERP 串接、資料庫效能調校與雲地混合部署。")}</p>
     {work.map(([n,tech,title,desc,url,cta])=><article key={n}><small>{n}　/　{tech}</small><div><h3>{title}</h3><p>{desc}</p><Link href={url}>{cta} ↗</Link></div></article>)}
   </section>
   <section><small>02　/　RESEARCH</small>
     <h2>{t("Can we verify an AI answer?","AI 答案，能追到出處嗎？")}</h2>
     <p>{t("At National Yunlin University of Science and Technology, I studied information management and compared retrieval-augmented generation with prompting approaches on NVD vulnerability data. I passed my thesis defense in July 2024.","我在國立雲林科技大學資訊管理研究所，以 NVD 漏洞資料比較檢索增強生成與不同提示方法，於 2024 年 7 月通過論文口試。")}</p>
     <p>{t("Try AskShelf to see a related design choice. Search for a document and check the answer against the original passage.","這份研究延伸出我做 AI 產品時的一個習慣：讓使用者能回頭查證。試試 AskShelf，搜尋文件後，直接對照回答和來源段落。")}</p>
     <Link href="/saas/knowledge">{t("Open AskShelf","試用知識庫")} ↗</Link>
   </section>
   <footer><small>03　/　CONTACT</small><h2>{t("Which step do you still do twice?","哪一步，你每天都要做兩次？")}</h2>
   <p>{t("Tell me which systems are involved and where the handoff breaks. I welcome engineering roles and integration projects.","告訴我你用哪些系統、在哪一步卡住。歡迎討論工程職缺、系統整合與專案合作。")}</p>
   <div className="dc-links"><a href={"mailto:"+ownerEmail+"?subject=Davis%20Chen%20-%20Project%20or%20role"}>{ownerEmail}</a><a href={projectRepositories.mes}>GitHub ↗</a><Link href="/catalog">{t("All projects","完整作品集")} ↗</Link></div></footer>
 </main>
}
