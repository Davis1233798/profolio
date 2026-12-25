"use client";
import React, {useState, useRef, type CSSProperties, type ReactNode} from "react";
import {SampleWorkspace,useSample} from "./SaasStore";
import {Metric,type Translate} from "./SaasMetric";
import {Insights} from "./Insights";
import {Knowledge} from "./Knowledge";
import {Hiring, Plans, Academy, Rentals} from "./SaasProducts";
import "./saas.css";
import {Heart,CalendarDays,PanelsTopLeft,ContactRound,CreditCard,GraduationCap,House,BookOpenText,MessagesSquare,ArrowUpRight} from "lucide-react";
const symbols={dating:Heart,booking:CalendarDays,projects:PanelsTopLeft,hiring:ContactRound,billing:CreditCard,academy:GraduationCap,rentals:House,knowledge:BookOpenText,support:MessagesSquare};

const catalog = {
 dating:["Mingle","雙向配對","Dating","從共同興趣開始一段對話","Meet through shared interests","#ae355b"],
 booking:["OpenHour","預約排程","Scheduling","開放時段，管理預約與取消","Book and release time slots","#12675c"],
 projects:["Orbit","專案看板","Projects","分派任務，追蹤交付進度","Assign tasks and track delivery","#5047a3"],
 hiring:["HirePath","人資招募","Recruiting","管理職缺、面試與錄取進度","Track roles, interviews and offers","#265981"],
 billing:["Cycle","訂閱管理","Subscriptions","試算方案，追蹤續訂與月收入","Manage plans, renewals and revenue","#6a478b"],
 academy:["Fieldnote","線上課程","Courses","學習資料分析，完成單元測驗","Learn analytics with graded lessons","#19655b"],
 rentals:["NestMap","房屋租賃","Rentals","比較物件、預約看屋與管理出租","Compare homes, schedule tours and manage leases","#9a4c25"],
 knowledge:["AskShelf","AI 知識庫","AI knowledge base","搜尋文件，核對回答來源","Find answers with source documents","#2d518f"],
 support:["Relay","客服工單","Help desk","依優先級分流並處理案件","Triage requests and resolve tickets","#995116"]
};
export type Product=keyof typeof catalog;
const products=Object.keys(catalog) as Product[];
export const productCount = products.length;
export function SaaSDirectory({zh=true}:{zh?:boolean}){
 const [group,setGroup]=useState(0);
 const categories=[products,["dating","rentals","booking"],["projects","hiring","support"],["billing","academy","knowledge"]];
 return <section className="lab directory" id="saas">
  <small>BUSINESS SUITE / {String(products.length).padStart(2,"0")}</small>
  <h2>{zh?productCount+" 大互動產品｜交友平台與 SaaS":productCount+" interactive products · Dating & SaaS"}</h2>
  <div className="lab-actions">{(zh?["全部","生活與預約","團隊協作","訂閱與知識"]:["All","Lifestyle","Teamwork","Subscriptions & learning"]).map((label,i)=><button key={i} aria-pressed={group===i} className={group===i?"":"quiet"} onClick={()=>setGroup(i)}>{label}</button>)}</div>
  <div className="lab-grid">{products.filter(k=>categories[group].includes(k)).map(k=>{
   const [name,title,en,desc,brief,color]=catalog[k];
   const Icon=symbols[k];
   return <a key={k} style={{"--accent":color} as CSSProperties} href={"/saas/"+k}>
    <span aria-hidden="true"><Icon size={23} strokeWidth={1.8}/></span>
    <strong>{name}</strong><b>{zh?title:en}</b>
    <p>{zh?desc:brief}</p><ArrowUpRight className="launch" size={19} aria-hidden="true"/>
   </a>
  })}</div>
 </section>;
}

function Profile({index}:{index:number}){
 const skin=["#ffbf96","#995c45","#edab76","#cd8560"][index];
 const hair=["#432435","#251d30","#392923","#59352e"][index];
 return <svg viewBox="0 0 280 184" aria-hidden="true">
   <rect width="280" height="184" fill={["#ffd9c6","#bee6db","#e6d7ff","#ffdfa4"][index]}/>
   <circle cx="140" cy="99" r="82" fill="#fff" opacity=".42"/>
   <path d="M44 47h26M57 34v26M216 109h18M225 100v18" stroke="white" strokeWidth="4" strokeLinecap="round"/>
   <rect x="85" y={index%2?37:25} width="110" height={index%2?68:130} rx="49" fill={hair}/>
   <path d="M47 184Q61 131 140 131T233 184" fill={["#a53352","#185a57","#493e86","#86502a"][index]}/>
   <rect x="124" y="107" width="32" height="41" rx="14" fill={skin}/>
   <rect x="98" y="44" width="84" height="83" rx="39" fill={skin}/>
   <path d={index%2?"M88 77Q80 18 144 22Q208 15 190 75Q164 42 136 64Z":"M89 83Q71 18 141 17Q209 16 190 89Q158 79 145 46Q127 74 89 83"} fill={hair}/>
   <g fill={hair}><circle cx="121" cy="85" r="3"/><circle cx="158" cy="85" r="3"/></g>
   <path d="M130 104q10 9 20 0" fill="none" stroke="#702e34" strokeWidth="3" strokeLinecap="round"/>
   {index>1&&<g stroke={hair} fill="none" strokeWidth="2"><circle cx="121" cy="85" r="13"/><circle cx="158" cy="85" r="13"/><path d="M134 85h11"/></g>}
 </svg>
}
const people=[
 ["Mia",28,"台中 · 底片攝影、爵士樂","Taichung · Film & jazz",true],
 ["Leo",31,"台北 · 登山、手沖咖啡","Taipei · Hiking & coffee",false],
 ["Anya",29,"台南 · 陶藝、海邊散步","Tainan · Pottery & beaches",true],
 ["Kai",33,"高雄 · 自行車、獨立電影","Kaohsiung · Cycling & film",false]
] as const;

function Dating({t}:{t:Translate}){
 const [cursor,setCursor]=useSample("cursor",0);
 const [likes,setLikes]=useSample<number[]>("likes",[]);
 const [blocked,setBlocked]=useSample<number[]>("blocked",[]);
 const [messages,setMessages]=useState<Record<number,string[]>>({});
 const [selected,choose]=useState(-1);
 const [notice,notify]=useState("");
 const start=useRef<number|null>(null);
 const person=people[cursor];
 const matches=likes.filter(i=>people[i][4]);
 const active=matches.filter(i=>!blocked.includes(i));
 function decide(yes:boolean){
  if(!person)return;
  if(yes)setLikes([...likes,cursor]);
  notify(yes?(person[4]?t("配對成功！","It's a match!"):t("已送出喜歡，等待對方回應。","Liked. Waiting for a response.")):t("已略過","Passed"));
  if(yes&&person[4])choose(cursor);
  setCursor(cursor+1);
 }
 return <>
  <div className="lab-columns">
   <div>{person?<><div className="lab-profile" onPointerDown={e=>{start.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerCancel={()=>{start.current=null}} onPointerUp={e=>{
    const dx=start.current===null?0:e.clientX-start.current;start.current=null;
    if(Math.abs(dx)>55)decide(dx>0)
   }}>
    <Profile index={cursor}/><h2>{person[0]}, {person[1]}</h2><p>{t(person[2],person[3])}</p>
   </div><div className="lab-actions"><button className="quiet" onClick={()=>decide(false)}>{t("← 略過","← Pass")}</button><button onClick={()=>decide(true)}>{t("喜歡 ♡ →","Like ♡ →")}</button></div></>:<p>{t("已看完所有示範人選。","You’ve seen all profiles.")}</p>}
   <p role="status">{notice}</p></div>
   <div><h2>{t("我的配對","Matches")} · {active.length}</h2>
    {!active.length&&<p>{cursor===0?t("雙方都按喜歡後即可聊天。試著喜歡 Mia。","Like Mia to try a mutual match. Chat unlocks only after both like each other."):t("目前沒有可聊天的配對。","No active matches.")}</p>}
    {active.map(i=><button key={i} className={i===selected?"":"quiet"} onClick={()=>choose(i)}>{people[i][0]}</button>)}
    {active.includes(selected)&&<div key={selected}>
     <p>{people[selected][0]} · {t("最近有什麼新興趣？","Any new hobbies lately?")}</p>
     <div aria-live="polite">{messages[selected]?.map((msg,i)=><React.Fragment key={i}><p>{t("我","Me")} · {msg}</p><p>{people[selected][0]} · {t("模擬回覆","Sample reply")} · {i%2===0?t("我最近在找適合散步的地方，你有推薦嗎？","Do you have a favourite place to walk?"):t("聽起來很有趣！","That sounds fun!")}</p></React.Fragment>)}</div>
     <form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const msg=String(new FormData(form).get("msg")).trim();if(msg){setMessages({...messages,[selected]:[...(messages[selected]||[]),msg]});form.reset()}}}>
      <input name="msg" required maxLength={200} aria-label={t("訊息","Message")} placeholder={t("模擬訊息，不會送出站外","Local message only")}/><button>{t("傳送","Send")}</button>
     </form>
     <button className="quiet" onClick={()=>{setBlocked([...blocked,selected]);setMessages({...messages,[selected]:[]});choose(-1);notify(t("已封鎖並清除對話。","Blocked and chat cleared."))}}>{t("封鎖並清除對話","Block and clear chat")}</button>
    </div>}
   </div>
  </div>
  <Metric en="Mutual matches per like" zh={t.zh} label={t("雙向配對 / 已送出喜歡（含後續封鎖）","Mutual matches / likes sent, including later blocks")} n={matches.length} total={likes.length}/>
 </>;
}

function Booking({t}:{t:Translate}){
 const [reserved,reserve]=useSample<string[]>("slots",[]);
 const [pick,select]=useState("");
 const slots=["09:00","10:30","13:30","15:00","16:00","17:30"];
 return <>
  <h2>{t("明日 · 30 分鐘顧問諮詢","Tomorrow · 30-minute consultation")}</h2>
  <p>Asia/Taipei · {t("示範日曆，不會寄信","Demo calendar, no emails")}</p>
  <div className="lab-actions time-slots">{slots.map(s=><button key={s} aria-pressed={pick===s} className={pick===s?"":"quiet"} disabled={reserved.includes(s)} onClick={()=>select(s)}>{s}</button>)}</div>
  <button disabled={!pick} onClick={()=>{reserve([...reserved,pick]);select("")}}>{t("確認預約","Book")} {pick}</button>
  {reserved.map(s=><div key={s} className="lab-row">{s} · {t("已預約","Booked")}<button className="quiet" onClick={()=>reserve(reserved.filter(x=>x!==s))}>{t("取消預約","Cancel")}</button></div>)}
  <Metric en="Booked slots" zh={t.zh} n={reserved.length} total={slots.length} label={t("時段使用率","Slot utilization")}/>
 </>;
}

function Board({t,support}:{t:Translate;support:boolean}){
 const titles=support?[t("新工單","Inbox"),t("處理中","In progress"),t("已解決","Resolved")]:[t("待辦","To do"),t("進行中","In progress"),t("完成","Done")];
 const [rows,update]=useSample("rows",()=>[
  {title:support?t("無法登入","Login issue"):t("訪談使用者","User interviews"),stage:0,urgent:true,owner:"Mia"},
  {title:support?t("變更方案","Change plan"):t("設計首頁","Design homepage"),stage:1,urgent:false,owner:"Kai"},
  {title:support?t("重寄收據","Receipt copy"):t("設定測試站","Set up staging"),stage:2,urgent:false,owner:"Mia"}
 ]);
 const label=support?t("工單主旨","Ticket subject"):t("任務名稱","Task name");
 return <>
  <form onSubmit={e=>{e.preventDefault();const form=e.currentTarget;const data=new FormData(form);const title=String(data.get("title")).trim();if(title){update([...rows,{title,stage:0,urgent:data.has("urgent"),owner:"Mia"}]);form.reset()}}}>
   <input name="title" placeholder={label} aria-label={label} maxLength={70} required/>
   <label><input name="urgent" type="checkbox"/> {t("優先","Urgent")}</label>
   <button>{support?t("建立工單","Create ticket"):t("新增任務","Add task")}</button>
  </form>
  <div className="lab-board">{titles.map((stage,i)=><div key={i}><b>{stage} · {rows.filter(r=>r.stage===i).length}</b>
   {rows.map((row,index)=>({...row,index})).filter(r=>r.stage===i).sort((a,b)=>Number(b.urgent)-Number(a.urgent)).map(r=>{
    function patch(value:Partial<typeof rows[number]>){update(rows.map((row,j)=>j===r.index?{...row,...value}:row))}
    return <article data-urgent={r.urgent} key={r.index}><strong>{r.urgent&&<small className="priority">{t("優先","Urgent")}</small>}{r.title}</strong>
     <label>{t("負責人","Assignee")} <select value={r.owner} onChange={e=>patch({owner:e.target.value})}><option>Mia</option><option>Kai</option></select></label>
     <button onClick={()=>patch({stage:(i+1)%3})}>{i===2?t("重新開啟","Reopen"):titles[i+1]+" →"}</button>
    </article>
   })}
  </div>)}</div>
  <Metric en={support?"Resolved tickets":"Completed tasks"} zh={t.zh} n={rows.filter(r=>r.stage===2).length} total={rows.length} label={support?t("工單解決率","Resolution rate"):t("任務完成率","Completion rate")}/>
 </>;
}

export function DemoSite({site,zh=true}:{site:Product;zh?:boolean}){
 
 const [chinese,setChinese]=useState<boolean>();
 const local=chinese??zh;
 const t:Translate=Object.assign((a:string,b:string)=>local?a:b,{zh:local});
 const [name,title,en,,,color]=catalog[site];
 let demo:ReactNode;
 if(site==="dating")demo=<Dating t={t}/>;
 else if(site==="booking")demo=<Booking t={t}/>;
 else if(site==="hiring")demo=<Hiring t={t}/>;
 else if(site==="billing")demo=<Plans t={t}/>;
 else if(site==="academy")demo=<Academy t={t}/>;
 else if(site==="rentals")demo=<Rentals t={t}/>;
 else if(site==="knowledge")demo=<Knowledge t={t}/>;
 else demo=<Board t={t} support={site==="support"}/>;
 const Icon=symbols[site];
 return <main data-product={site} className="lab" lang={local?"zh-TW":"en"} style={{"--accent":color} as CSSProperties}>
  <nav><a href="/#saas">{t("← 全部作品","← All demos")}</a><button className="quiet" onClick={()=>setChinese(!local)}>{local?"English":"繁體中文"}</button></nav>
  <small>{t(title,en)} / {t("互動示範","INTERACTIVE DEMO")}</small>
  <h1><Icon aria-hidden="true" size={32}/>{name}</h1>
  <p>{site!=="dating"&&t(catalog[site][3],catalog[site][4])}{site==="dating"&&t("18+ 虛構成人角色。","18+ fictional adults. ")}{site==="dating"&&t("聊天僅在本頁模擬，不儲存私訊。","Chat is simulated and messages are not stored.")}</p>
  <SampleWorkspace site={site} t={t}>{demo}</SampleWorkspace>
  <Insights site={site} zh={local}/>
 </main>
}

export function StationEntry({fallback}:{fallback:ReactNode}){
 const path=location.pathname.replace(/\/$/,"");
 const site=products.find(k=>path==="/saas/"+k);
 return site?<DemoSite site={site}/>:<>{fallback}</>;
}
