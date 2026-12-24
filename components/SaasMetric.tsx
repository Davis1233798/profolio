"use client";
import React from "react";
import {LocalAdvice} from "./Insights";
export type Translate={ (zh:string,en:string):string; zh:boolean };
export function Metric({label,n,total,en,zh}:{label:string;n:number;total:number;en:string;zh:boolean}){
 return <><div className="lab-metric" aria-live="polite"><b>{label}</b><progress max={total||1} value={n}/><strong>{n} / {total}　{total?Math.round(100*n/total)+"%":"—"}</strong></div>{total>0&&<LocalAdvice key={n+"/"+total+zh} metric={en} matched={n} total={total} zh={zh}/>}</>
}

