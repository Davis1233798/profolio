import React, {useEffect, useState} from "react";

export function CloudAdvice(){
  const [ready,setReady]=useState(false);
  const [site,setSite]=useState("mes");
  const [busy,setBusy]=useState(false);
  const [answer,setAnswer]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/owner/ai",{signal:controller.signal,cache:"no-store"}).then(async r=>{
      if(!r.ok) throw Error();
      const {data}=await r.json() as {data:{ready:boolean}};
      setReady(data.ready);
    }).catch(()=>{if(!controller.signal.aborted)setAnswer("無法讀取供應商設定。")});
    return ()=>controller.abort();
  },[]);
  async function run(){
    setBusy(true);setAnswer("");
    try{
      const r=await fetch("/api/owner/ai",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({site})});
      if(r.status===422){setAnswer("此工作區尚無紀錄，未呼叫模型。");return}
      if(!r.ok)throw Error();
      const {data}=await r.json() as {data:{matched:number;total:number;answer:string}};
      setAnswer(data.matched+" / "+data.total+"\n"+data.answer);
    }catch{setAnswer("分析失敗，請檢查伺服器設定與供應商額度。")}
    finally{setBusy(false)}
  }
  return <section className="bs-insights">
    <h2>主管理員 · 雲端 AI 分析</h2>
    <p>僅限主管理員所屬組織。按下分析後，會將所選指標、符合筆數及總筆數傳給指定供應商，可能產生費用。建議需人工覆核。</p>
    <div className="bs-options">

      <select disabled={busy} aria-label="營運指標" value={site} onChange={e=>{setSite(e.target.value);setAnswer("")}}>
        {Object.entries({mes:"MES 有報廢的工單",erp:"ERP 已核准採購單",pos:"POS 曾退款銷售",crm:"CRM 潛客轉換",dining:"餐飲取消訂單",shop:"電商已付款未出貨"}).map(([id,label])=><option key={id} value={id}>{label}</option>)}
      </select>
      <button disabled={busy||!ready} onClick={run}>{busy?"分析中…":"傳送彙總數據並分析"}</button>
    </div>
    {!ready&&<p>雲端分析尚未就緒，請確認伺服器設定。</p>}
    <p role="status" style={{whiteSpace:"pre-wrap"}}>{answer}</p>
  </section>
}
