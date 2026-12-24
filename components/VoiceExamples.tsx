"use client";
import {useEffect,useRef,useState} from "react";
import {usePortfolioLocale} from "./portfolio-experience";
import {Volume2,Square} from "lucide-react";

export function VoiceExamples(){
  const {t,locale}=usePortfolioLocale();
  const examples=[
    ["analysis",t("Analytics","資料分析"),t("14 of 200 paid orders are unshipped. Where do we start?","200 筆訂單已收款，還有 14 筆沒出貨，先查什麼？"),t("Seven percent are waiting for shipment. Sort by payment time and compare stock shortages with picking delays. Check the backlog again tomorrow.","未出貨占百分之七。先按付款時間找出等待最久的訂單，分開統計缺貨和等待揀貨的筆數，明天再比較積單。"),"#analytics",t("Explore metrics","查看指標")],
    ["guide",t("Site guide","網站導引"),t("Where can I try production reporting?","我想試工廠報工，從哪裡進去？"),t("Open ForgeFlow under enterprise systems, choose the front-office demo and select a test role to report work on an order.","請到企業系統區找到 ForgeFlow，選擇前台展示，再用測試角色進入工單報工。"),"/catalog#mes",t("Find ForgeFlow","前往報工展示")],
    ["support",t("Support","客服"),t("Will the store charge my card?","試用電商結帳會真的扣款嗎？"),t("No. Payment and shipping are simulated. Please do not enter real card details.","不會。這裡的付款與出貨都是模擬流程，請勿輸入真實信用卡資料。"),"/catalog#shop",t("View store","查看電商展示")]
  ];
  const [index,select]=useState(0);
  const [task,label,question,sample,href,link]=examples[index];
  const [answer,setAnswer]=useState("");
  const [status,setStatus]=useState("sample");
  const [playing,play]=useState(false);
  const [silent,warn]=useState(false);
  const controller=useRef<AbortController|null>(null);
  const voice=useRef<SpeechSynthesisUtterance|null>(null);
  function stop(){
    if(voice.current){voice.current=null;window.speechSynthesis.cancel()}
    play(false);
  }
  useEffect(()=>{
    setStatus("sample");setAnswer("");warn(false);play(false);
    return ()=>{controller.current?.abort();if(voice.current){voice.current=null;window.speechSynthesis.cancel()}}
  },[task,locale]);
  async function generate(){
    stop();setStatus("loading");setAnswer("");
    const c=new AbortController();controller.current=c;
    try{
      const r=await fetch("/api/ai/sample",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({task,locale}),signal:c.signal});
      if(!r.ok)throw Error();
      const data=await r.json() as {answer:string};
      if(typeof data.answer!=="string"||!data.answer.trim())throw Error();
      if(!c.signal.aborted){setAnswer(data.answer);setStatus("ai")}
    }catch{if(!c.signal.aborted)setStatus("offline")}
  }
  function speak(){
    if(playing)return stop();
    warn(false);
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return warn(true);
    const u=new SpeechSynthesisUtterance(answer||sample);
    u.lang=locale==="en"?"en-US":"zh-TW";
    voice.current=u;
    u.onend=()=>{if(voice.current===u){voice.current=null;play(false)}};
    u.onerror=()=>{if(voice.current===u){warn(true);play(false);voice.current=null}};
    play(true);window.speechSynthesis.speak(u);
  }
  return <section className="offer" id="voice">
    <small>AI / {label}</small><h2>{t("Hear a sample answer","聽聽 AI 怎麼回答")}</h2>
    <div className="voice-actions">{examples.map(([id,name],i)=><button key={id} aria-pressed={index===i} onClick={()=>select(i)}>{name}</button>)}</div>
    <div className="voice-example"><h3>{question}</h3>
      <small role="status">{status==="ai"?t("AI response · demo data","AI 回答 · 示範資料"):status==="offline"?t("Gateway unavailable · scripted sample","暫時無法連線 · 以下為預寫範例"):t("Scripted sample","預寫範例")}</small>
      <p>{answer||sample}</p>
      <div className="voice-actions"><button onClick={speak}>{playing?<Square size={16}/>:<Volume2 size={18}/>}{playing?t("Stop","停止"):t("Listen","播放回答")}</button>
      <button disabled={status==="loading"} onClick={generate}>{status==="loading"?"…":t("Ask AI","請 AI 回答")}</button><a href={href}>{link} ↗</a></div>
      {silent&&<p role="alert">{t("Speech unavailable. Read the answer above.","裝置無法朗讀，請參考上方文字。")}</p>}
    </div>
  </section>
}
