"use client";
import React, {useEffect, useState} from "react";
import "./insights.css";

export const ownerEmail = "davis1233798@gmail.com";
type Counts = {matched:number; total:number};
type Example = [number,number,string,string,string,string];
const cases: Record<string,Example> = {
  hiring:[8,40,"已錄取人數占全部應徵人數","Offers per application","比對各職缺從初審到面試的等待天數，試行固定面試時段。由招募人員決定錄取。","Compare time to interview by role and pilot fixed interview slots. Hiring decisions stay with recruiters."],
  billing:[46,50,"模擬收款成功率","Successful billing attempts","分開統計首次付款與重試，先追蹤失敗原因，再比較提醒前後的續訂率。","Separate initial payments from retries and compare renewal rates after reminders."],
  academy:[36,60,"單元測驗通過率","Lessons passed","找出首次答錯最多的概念，補上操作範例後，追蹤下一班的首次通過率。","Add a worked example for the hardest concept and compare first attempts next cohort."],
  rentals:[18,24,"物件出租率","Occupied properties","按區域與租金帶比較空置天數，先改善曝光高但看屋少的物件說明。","Compare vacancy days by area and price. Improve listings with many views but few tours."],
  knowledge:[68,80,"查詢命中文件的比例","Searches with sources","整理查無來源的主題，補充同義詞與文件，再抽樣核對答案是否符合原文。","Review unanswered topics, add synonyms and sample answers for source fidelity."],
  dating:[32,200,"雙向配對占送出喜歡的比例","Mutual matches per like","只用彙總事件比較興趣標籤的呈現方式。以封鎖率同步檢查體驗，不讀取私訊。","Compare interest tag layouts using aggregate events. Monitor block rates without reading chats."],
  booking:[42,60,"可預約時段使用率","Booked slots","比對平日與週末空檔，試開晚間時段，下週一起檢查使用率及取消率。","Compare weekday and weekend gaps. Trial evening slots and track cancellations too."],
  projects:[18,24,"任務完成率","Completed tasks","檢查未完成任務的相依關係，試行限制同時進行的任務數，下次迭代比較交付時間。","Review dependencies, limit work in progress and compare delivery times next sprint."],
  support:[84,100,"客服工單解決率","Resolved tickets","將未解決工單依優先級分流，安排專人處理高優先案件，隔週檢查重開率。","Triage open cases, assign urgent tickets and check the reopen rate next week."],
  mes:[6,120,"有報廢紀錄的工單占比","Work orders with scrap","比對六張工單的機台、班別與料批。先在同一機台試調參數，再比較下一批工單。","Compare machine, shift and lot across six orders. Pilot one setting and check the next batch."],
  erp:[18,90,"已核准待收貨的採購單占比","Approved purchases awaiting receipt","按承諾交期排序，先追蹤逾期供應商。下週檢查逾期未收貨筆數。","Sort by promised date, follow up on late suppliers and recheck overdue receipts next week."],
  pos:[12,400,"曾退款的銷售單占比","Sales with at least one refund","每張銷售單只算一次。按品項檢查退款原因，試行結帳前核對規格，再比較退款占比。","Count each sale once. Review reasons by SKU and test a variant check before checkout."],
  crm:[24,160,"潛在客戶轉換率","Converted leads","依來源及首次回覆時間分組，試行兩小時內跟進，月底比較同來源的轉換率。","Group by source and response time. Test a two-hour follow-up and compare conversions by source."],
  dining:[9,300,"取消訂單占比","Cancelled orders","比對尖峰與離峰的取消原因，試行點餐時告知候餐時間，再追蹤尖峰取消率。","Compare cancellation reasons by shift. Quote wait times and monitor peak-hour cancellations."],
  shop:[14,200,"已付款訂單中尚未出貨的占比","Paid orders awaiting shipment","先按付款時間檢查最早的訂單，分開缺貨與待揀貨案件，隔日複查超過一天的積單。","Check oldest payments first. Separate stockouts from picking delays and review the one-day backlog tomorrow."]
};
type Session={prompt:(text:string)=>Promise<string>;destroy:()=>void};
type Model={availability:()=>Promise<string>;create:()=>Promise<Session>};

export function LocalAdvice({metric,matched,total,zh}:{metric:string;zh:boolean}&Counts){
  const [busy,setBusy]=useState(false);
  const [answer,setAnswer]=useState("");
  async function analyze(){
    setBusy(true);
    let session:Session|undefined;
    try{
      const model=(window as Window & {LanguageModel?:Model}).LanguageModel;
      if(!model || await model.availability()!=="available") throw Error();
      session=await model.create();
      const result=await session.prompt("Metric: "+metric+". "+matched+" of "+total+" records, all time. Suggest one operational check and a measurable experiment in two short English sentences. Do not infer causes or invent facts.");
      if(!result.trim()) throw Error();
      setAnswer(result);
    }catch{
      setAnswer(zh?"本機模型尚未就緒，未產生建議。可參考下方範例。":"Local model unavailable. See the example below.");
    }finally{session?.destroy();setBusy(false)}
  }
  return <><button type="button" disabled={busy} onClick={analyze}>{busy?"…":zh?"本機 AI 分析（英文）":"Analyze with local AI"}</button>
    <p role="status">{answer}</p></>;
}

function Summary({site,zh,refresh}:{site:string;zh:boolean;refresh:unknown}){
  const [result,setResult]=useState<Counts|null|"error">(null);
  useEffect(()=>{
    const controller=new AbortController();
    setResult(null);
    fetch("/api/stations/"+site+"/insights",{signal:controller.signal,cache:"no-store"})
      .then(async response=>{
        if(!response.ok)throw Error();
        const {data}=await response.json() as {data:Counts};
        if(!Number.isSafeInteger(data.total)||!Number.isSafeInteger(data.matched)||data.matched<0||data.total<data.matched)throw Error();
        if(!controller.signal.aborted)setResult(data);
      }).catch(()=>{if(!controller.signal.aborted)setResult("error")});
    return ()=>controller.abort();
  },[site,refresh]);
  if(!result)return <p>…</p>;
  if(result==="error")return <p role="alert">{zh?"無法取得統計，請確認管理權限並重新整理。":"Summary unavailable. Check permissions and reload."}</p>;
  const {matched,total}=result;
  return <div className="bs-current">
    <b>{zh?"本組織全部紀錄 · 查詢當下":"Organization snapshot · all records"}</b>
    {total===0?<p>{zh?"尚無符合條件的紀錄":"No eligible records"}</p>:<>
      <p>{cases[site][zh?2:3]}　<strong>{(100*matched/total).toFixed(1)}%</strong> ({matched} / {total})</p>
      <LocalAdvice key={matched+"/"+total} metric={cases[site][3]} matched={matched} total={total} zh={zh}/>
    </>}
  </div>;
}

export function Insights({site="",zh=true,live=false,refresh}:{site?:string;zh?:boolean;live?:boolean;refresh?:unknown}){
  const key=site==="commerce"?"shop":site;
  const single=Object.hasOwn(cases,key);
  const [selection,select]=useState("mes");
  const active=single?key:selection;
  const [count,total,title,en,action,actionEn]=cases[active];
  return <section className="bs-insights no-print" aria-label={zh?"資料工程與 AI 分析":"Data engineering and AI"}>
    <h2>{zh?"資料工程與 AI 營運分析":"Data engineering and AI insights"}</h2>
    <p>{single&&["dating","booking","projects","support","academy","hiring","knowledge","rentals","billing"].includes(key)?(zh?"下方為模擬分析案例。上方的指標分析只讀取指標名稱與彙總筆數，供您與顧問討論改善方向。":"The example below is illustrative. Metric analysis uses only the label and aggregate counts.") : zh?"經您授權後，系統會自動彙整後台數據。管理員可啟用本機 AI 分析，再由我協助找出原因、調整流程，並追蹤改善成效。AI 只讀取指標與筆數，不會修改業務資料。":"Station dashboards aggregate authorized records. Admins can request local AI suggestions using counts only. I can help evaluate results. No automatic changes."}</p>
    {single&&live&&<Summary site={key} zh={zh} refresh={refresh}/>}
    {!single&&<div className="bs-options">{Object.keys(cases).map(k=><button type="button" key={k} aria-pressed={active===k} onClick={()=>select(k)}>{k.toUpperCase()}</button>)}</div>}
    <div className="bs-sample">
      <div><small>{zh?"模擬範例":"Example"} · {active.toUpperCase()}</small><strong>{+(100*count/total).toFixed(1)}%</strong>{count} / {total}</div>
      <div><b>{zh?title:en}</b><p>{zh?action:actionEn}</p></div>
    </div>
    <small><a href={"mailto:"+ownerEmail+"?subject=Business%20Suite%20-%20"+encodeURIComponent(active)}>{zh?"網站管理員與資安通報":"Administrator and security contact"} · {ownerEmail}</a>　{zh?"請勿附密碼、金鑰或客戶資料。":"Exclude secrets and customer data."}</small>
  </section>;
}
