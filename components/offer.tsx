"use client";
import Link from "next/link";
import {BrainCircuit, Radio, Workflow} from "lucide-react";
import {usePortfolioLocale} from "./portfolio-experience";
import {ownerEmail} from "./Insights";
import "./offer.css";

export function inquiry(topic:string,zh:boolean){
  const body = zh ? "想改善的流程：\n目前使用的系統：\n希望驗收的指標：\n（請勿附上客戶資料或金鑰）" : "Workflow to improve:\nCurrent systems:\nSuccess metric:\nPlease omit personal data and secrets.";
  return "mailto:"+ownerEmail+"?subject="+encodeURIComponent("Business Suite · "+topic)+"&body="+encodeURIComponent(body);
}
export function Menu({personal=false}:{personal?:boolean}){
  const {t}=usePortfolioLocale();
  return <nav className="offer-nav" aria-label={t("Main","主選單")}>
    <Link href="/catalog" aria-current={personal?undefined:"page"}>{t("Service catalog","服務型錄")}</Link>
    <Link href="/portfolio" aria-current={personal?"page":undefined}>Davis Chen · {t("Résumé","個人履歷")}</Link>
  </nav>
}
export function Services({personal=false,onExplore}:{personal?:boolean;onExplore?:()=>void}){
  const {t,locale}=usePortfolioLocale();
  const items=[
    {icon:BrainCircuit,id:"ai",name:t("Custom AI","AI 客製化"),question:t("Which orders need attention?","今天該先追哪幾張訂單？"),copy:t("Define a late order with your team. Use AI to summarize delays from aggregate counts, then review the recommendation before acting.","先和團隊定義逾期條件，再以 AI 分析各類積單筆數，整理優先追蹤方向，交由主管覆核。"),metric:t("Track paid orders awaiting shipment","驗收指標 · 已付款未出貨比例"),href:"/catalog#voice",demo:t("Hear an example","聽分析範例")},
    {icon:Radio,id:"mqtt",name:t("Real-time MQTT","MQTT 即時監控"),question:t("How soon do you hear about a stoppage?","機台停了，多久才有人知道？"),copy:t("Connect machine events to MES work orders over MQTT. Flag prolonged stops and record when the shift lead acknowledges them.","透過 MQTT 將設備狀態對應到 MES 工單。停機超過設定時間就通知當班主管，記錄確認時間，交班時能查到處理進度。"),metric:t("Track time to acknowledgment","驗收指標 · 停機到人員確認的時間"),href:"/catalog#mes",demo:t("Explore MES reporting","看 MES 報工範例")},
    {icon:Workflow,id:"automation",name:t("Workflow automation","流程自動化"),question:t("Still copying orders into ERP?","訂單還要再打一次嗎？"),copy:t("Send confirmed orders to ERP, check for duplicates and route stock exceptions to a person for review.","將確認後的訂單帶入 ERP，依訂單編號防止重複建單。遇到缺料或資料不符時，交由指定人員覆核。"),metric:t("Track manual corrections per 100 orders","驗收指標 · 每百筆訂單人工修正次數"),href:"/catalog#erp",demo:t("Explore ERP","看 ERP 範例")}
  ];
  return <section className="offer" id="services">
    <small>{personal?"SELECTED WORK":"CUSTOM SERVICES"}</small>
    <h2>{personal?t("How I approach integration","我如何處理系統整合"):t("Where does work get stuck?","哪個環節最花時間？")}</h2>
    <p>{t("These are proposed integrations. The linked demos use test data. Live connections depend on your equipment, systems and access requirements.","以下為客製整合情境，連結提供測試資料展示。實際串接範圍依設備、既有系統與授權需求確認。")}</p>
    <div className="offer-grid">{items.map(({icon:Icon,id,name,question,copy,metric,href,demo})=>
      <article key={id} id={id}><Icon size={28}/><h3>{name}</h3><strong>{question}</strong><p>{copy}</p><small>{metric}</small>
      <a href={href} onClick={onExplore}>{demo} ↗</a><a href={inquiry(name,locale==="zh-TW")}>{t("Discuss this project","洽詢此方案")} →</a></article>)}</div>
  </section>
}
