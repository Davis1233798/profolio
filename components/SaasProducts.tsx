"use client";
import React,{useState} from "react";
import {Metric,type Translate} from "./SaasMetric";
import {useSample} from "./SaasStore";

type Props={t:Translate};
const money=(amount:number)=>"NT$ "+amount.toLocaleString("en-US");

export function Hiring({t}:Props){
 const roles=[t("後端工程師","Backend engineer"),t("產品設計師","Product designer")];
 const steps=[t("初審","Screening"),t("面試","Interview"),t("錄取","Offer"),t("未錄取","Declined")];
 const [people,setPeople]=useSample("candidates",[
  {name:"Alex",role:0,stage:0,time:""},{name:"Taylor",role:1,stage:1,time:"14:30"},{name:"Morgan",role:0,stage:2,time:"10:30"}
 ]);
 const [filter,setFilter]=useState(-1);
 const visible=people.map((p,i)=>({...p,i})).filter(p=>filter<0||p.role===filter);
 return <>
  <h2>{t("招募流程","Hiring pipeline")}</h2>
  <form onSubmit={e=>{
   e.preventDefault();const form=e.currentTarget,data=new FormData(form);
   const name=String(data.get("alias")).trim();
   if(!name)return;
   const role=Number(data.get("role"));
   setPeople([...people,{name,role,stage:0,time:""}]);setFilter(role);form.reset();
  }}>
   <input name="alias" required maxLength={36} placeholder={t("應徵者代號","Candidate alias")} aria-label={t("應徵者代號","Candidate alias")}/>
   <select name="role" aria-label={t("應徵職位","Role")}>{roles.map((r,i)=><option key={i} value={i}>{r}</option>)}</select>
   <button>{t("新增應徵","Add application")}</button>
  </form>
  <div className="lab-actions">{[t("所有職缺","All roles"),...roles].map((r,i)=><button key={i} aria-pressed={filter===i-1} className={filter===i-1?"":"quiet"} onClick={()=>setFilter(i-1)}>{r}</button>)}</div>
  <div className="lab-board">{visible.map(({i,name,role,stage,time})=>{
   const change=(next:number,when=time)=>setPeople(people.map((p,index)=>index===i?{...p,stage:next,time:when}:p));
   return <article key={i}>
    <strong>{name}</strong>{roles[role]} · {steps[stage]}
    {stage===0&&<form onSubmit={e=>{e.preventDefault();change(1,String(new FormData(e.currentTarget).get("time")))}}>
     <label>{t("明日面試","Interview tomorrow")} <input name="time" type="time" required defaultValue="10:00"/></label>
     <button>{t("安排面試","Schedule interview")}</button>
    </form>}
    {stage===1&&<><b>{t("明日","Tomorrow")} {time} · Taipei</b><button onClick={()=>change(2)}>{t("確認錄取","Make offer")}</button></>}
    <button className="quiet" onClick={()=>stage<2?change(3):change(0,"")}>{stage<2?t("婉拒","Decline"):t("重新審核","Reopen")}</button>
   </article>
  })}</div>
  <Metric zh={t.zh} label={t("目前篩選的錄取率","Offer rate for visible roles")} en="Offers per application" n={visible.filter(p=>p.stage===2).length} total={visible.length}/>
 </>;
}

const plans=[{name:"Solo",price:390},{name:"Team",price:990},{name:"Studio",price:2490}];
type Invoice={plan:number;paid:boolean;kind:"start"|"renew"};
type Ledger={active:number;pending:number;attempts:Invoice[]};
export function Plans({t}:Props){
 const [ledger,save]=useSample<Ledger>("ledger",{active:-1,pending:-1,attempts:[]});
 const {active,pending,attempts}=ledger;
 const [failure,fail]=useState(false);
 const [choice,choose]=useState(0);
 const [confirm,cancel]=useState(false);
 const current=plans[active];
 const target=pending>=0?pending:active>=0?active:choice;
 const invoice=plans[target];
 function charge(){
  const item:Invoice={plan:target,paid:!failure,kind:current?"renew":"start"};
  save({active:failure?active:target,pending:failure?target:-1,attempts:[item,...attempts]});
  fail(false);cancel(false);
 }
 return <>
  <h2>{t("每月訂閱收入","Monthly recurring revenue")} · {money(current?.price??0)}</h2>
  <p>{t("測試付款，不會扣款或自動續訂。每次模擬續訂代表下一個月。","No real charge or automatic renewal. Each simulated renewal represents the next month.")}</p>
  <div className="lab-board">{plans.map((p,i)=><article key={p.name}><strong>{p.name}</strong>{money(p.price)} / {t("月","month")}
   <button disabled={!!current||pending>=0} className={target===i?"":"quiet"} aria-pressed={target===i} onClick={()=>choose(i)}>{active===i?t("使用中","Active"):target===i?t("已選擇","Selected"):t("選擇方案","Choose plan")}</button>
  </article>)}</div>
  <div className="lab-row"><label><input type="checkbox" checked={failure} onChange={e=>fail(e.target.checked)}/> {t("模擬扣款失敗","Simulate decline")}</label>
   <button onClick={charge}>{pending>=0?t("重試付款","Retry"):current?t("模擬續訂","Simulate renewal"):t("模擬付款","Simulate payment")} · {money(invoice.price)}</button>
   {(current||pending>=0)&&<button className="quiet" onClick={()=>cancel(!confirm)}>{confirm?t("返回","Back"):t("取消方案","Cancel plan")}</button>}
   {confirm&&<button onClick={()=>{save({...ledger,active:-1,pending:-1});cancel(false)}}>{t("確認取消","Confirm cancellation")}</button>}
  </div>
  <p role="status">{pending>=0?t("付款失敗，未入帳。","Payment declined. No charge recorded."):current?t("訂閱生效","Subscription active"):t("未訂閱","No subscription")}</p>
  <details open><summary>{t("模擬交易紀錄","Simulated payments")} · {attempts.length}</summary>
   {attempts.map((a,i)=><div className="lab-row" key={attempts.length-i}>#{attempts.length-i} · {plans[a.plan].name} · {a.kind==="renew"?t("續訂","Renewal"):t("首購","Initial")}<b>{a.paid?money(plans[a.plan].price):t("失敗，入帳 NT$ 0","Declined · NT$ 0")}</b></div>)}
  </details>
  <Metric zh={t.zh} label={t("收款成功率（含重試）","Payment success including retries")} en="Successful billing attempts" n={attempts.filter(a=>a.paid).length} total={attempts.length}/>
 </>;
}

export function Academy({t}:Props){
 const lessons=[
  [t("統一資料單位","Choose a unit"),t("同一訂單可有多筆退款，計算退款訂單率時每張訂單只算一次。","A sale can have multiple refunds. Count each refunded sale once."),t("同一筆訂單分兩次退款，計幾張？","Two refunds for one order. How many affected orders?"),["1","2","0"],0],
  [t("計算轉換率","Conversion rate"),t("轉換率是完成目標的人數除以符合條件的人數。","Divide conversions by the eligible population."),t("200 位訪客中 30 位下單，轉換率多少？","30 of 200 visitors purchased. What is the rate?"),["10%","15%","30%"],1],
  [t("檢查樣本","Check the sample"),t("比較兩組表現時，需先確認時間範圍與母體一致。","Check that periods and populations are comparable."),t("比較兩週成效應先核對什麼？","What should you verify first?"),[t("圖表色彩","Colors"),t("檔案名稱","File names"),t("統計口徑","Metric definitions")],2]
 ] as const;
 const [passed,finish]=useSample<number[]>("passed",[]);
 const [step,select]=useState(0);
 const [answer,mark]=useState(-1);
 const [title,text,question,options,correct]=lessons[step];
 function go(i:number){select(i);mark(-1)}
 return <>
  <h2>{t("營運數據入門","Operations analytics")}</h2>
  <div className="lab-actions">{lessons.map((l,i)=><button key={i} className={step===i?"":"quiet"} onClick={()=>go(i)}>{passed.includes(i)?"✓ ":""}{i+1}. {l[0]}</button>)}</div>
  <article><strong>{title}</strong><p>{text}</p><b>{question}</b>
   <div className="lab-actions">{options.map((opt,i)=><button key={i} className={answer===i?"":"quiet"} onClick={()=>{mark(i);if(i===correct&&!passed.includes(step))finish([...passed,step])}}>{opt}</button>)}</div>
   <p role="status">{answer<0?"":answer===correct?t("答對了，已完成本單元。","Correct. Lesson complete."):t("再讀一次上方說明，然後重試。","Review the lesson and retry.")}</p>
   {passed.includes(step)&&step<2&&<button onClick={()=>go(step+1)}>{t("下一單元","Next lesson")}</button>}
  </article>
  {passed.length===3&&<h3>{t("課程已完成 · 3 / 3","Course complete · 3 / 3")}</h3>}
  <Metric zh={t.zh} label={t("已通過單元","Lessons passed")} en="Lessons passed" n={passed.length} total={lessons.length}/>
 </>;
}

export function Rentals({t}:Props){
 const homes=[
  {district:t("西屯","Xitun"),price:12500,size:12},
  {district:t("南屯","Nantun"),price:18000,size:20},
  {district:t("北區","North District"),price:9000,size:8}
 ];
 const [budget,limit]=useState(20000);
 const [status,set]=useSample("units",[0,0,2]);
 const [saved,toggle]=useSample<number[]>("saved",[]);
 const [only,filter]=useState(false);
 const labels=[t("可看屋","Available"),t("已約明日看屋","Tour tomorrow"),t("已出租","Leased")];
 const list=homes.map((h,i)=>({...h,i})).filter(h=>h.price<=budget&&(!only||saved.includes(h.i)));
 return <>
  <h2>{t("台中租屋","Taichung rentals")} · {list.length}</h2>
  <div className="lab-actions"><label>{t("每月預算上限","Max rent")} <select value={budget} onChange={e=>limit(Number(e.target.value))}>{[10000,15000,20000].map(n=><option key={n} value={n}>{money(n)}</option>)}</select></label>
   <label><input type="checkbox" checked={only} onChange={e=>filter(e.target.checked)}/> {t("只看收藏","Saved only")}</label></div>
  {!list.length&&<p>{t("無符合物件，請調整篩選。","No matches. Adjust filters.")}</p>}
  <div className="lab-board">{list.map(({district,price,size,i})=>{
   const change=(next:number)=>set(status.map((s,j)=>j===i?next:s));
   return <article key={i}>
   <svg className="room" role="img" aria-label={t("空間示意圖","Room illustration")} viewBox="0 0 320 160">
    <rect width="320" height="160" fill={["#eee2d4","#d7e8e5","#e4ded6"][i]}/>
    <path d="M0 122h320v38H0z" fill="#ba9572"/>
    <path d="M25 20h106v83H25z" fill="#fdfaf0"/><path d="M31 26h94v71H31z" fill="#a6cfd6"/>
    <path d="M31 78l26-24 17 12 23-23 28 27v27H31Z" fill="#729f88"/>
    <path d="M78 24v75M30 56h96" stroke="white" strokeWidth="4"/>
    <ellipse cx="164" cy="142" rx="110" ry="12" fill="#e2c5a2"/>
    <rect x="89" y="82" width="164" height="48" rx="13" fill={["#9f583c","#326860","#53586b"][i]}/>
    <rect x="100" y="108" width="144" height="17" rx="7" fill="#ffffff55"/>
    <path d="M105 130v8m132-8v8M188 0v35" stroke="#493d32" strokeWidth="4"/>
    <path d="M164 45a24 19 0 0 1 48 0z" fill="#fffbed"/>
    <path d="M278 113q-29-36-7-48 18 6 9 43 1-38 22-32 4 20-24 37" fill="#43694d"/><path d="M266 106h29l-4 26h-21z" fill="#f4ede1"/>
   </svg><strong>{district} · {size} {t("坪","ping")}</strong><b>{money(price)} / {t("月","mo")}</b>
    {labels[status[i]]}{status[i]===1?" "+(10+i*2)+":00":""}
    <button className="quiet" aria-pressed={saved.includes(i)} onClick={()=>toggle(saved.includes(i)?saved.filter(j=>i!==j):[...saved,i])}>{saved.includes(i)?t("取消收藏","Unsave"):t("收藏","Save")}</button>
    <button onClick={()=>change((status[i]+1)%3)}>{[t("預約看屋","Book tour"),t("模擬簽約","Simulate lease"),t("模擬退租","End lease")][status[i]]}</button>
    {status[i]===1&&<button className="quiet" onClick={()=>change(0)}>{t("取消看屋","Cancel tour")}</button>}
   </article>
  })}</div>
  <Metric zh={t.zh} label={t("全部物件出租率","Total occupancy")} en="Occupied properties" n={status.filter(s=>s===2).length} total={homes.length}/>
 </>;
}
