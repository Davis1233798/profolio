"use client";
import React,{createContext,useContext,useEffect,useState,type ReactNode} from "react";
import type {Translate} from "./SaasMetric";

const profiles=["mia@example.test","kai@example.test"];
const Scope=createContext("");
const prefix="suite.samples.v1.";
const slot=prefix+"active";
function read(key:string){
 try{return localStorage.getItem(key)}catch{return null}
}
export function useSample<T>(key:string,initial:T|(()=>T)){
 const scope=useContext(Scope);
 const [value,update]=useState<T>(()=>{
  const saved=read(scope+key);
  if(saved!==null){
   try{return JSON.parse(saved) as T}catch{/* use fresh fixtures */}
  }
  return typeof initial==="function"?(initial as ()=>T)():initial;
 });
 const [failed,setFailed]=useState(false);
 useEffect(()=>{
  try{localStorage.setItem(scope+key,JSON.stringify(value));setFailed(false)}
  catch{setFailed(true)}
 },[scope,key,value]);
 useEffect(()=>{
  if(failed)window.dispatchEvent(new Event("suite-storage-error"));
 },[failed]);
 return [value,update] as const;
}

export function SampleWorkspace({site,t,children}:{site:string;t:Translate;children:ReactNode}){
 const [profile,setProfile]=useState("");
 const [version,reset]=useState(0);
 const [failed,warn]=useState(false);
 useEffect(()=>{
  function onError(){warn(true)}
  window.addEventListener("suite-storage-error",onError);
  const saved=read(slot);
  setProfile(saved&&profiles.includes(saved)?saved:profiles[0]);
  return ()=>window.removeEventListener("suite-storage-error",onError);
 },[]);
 const scope=prefix+profile+"."+site+".";
 function clear(){
  try{
   for(const key of Object.keys(localStorage))if(key.startsWith(scope))localStorage.removeItem(key);
   reset(v=>v+1);
  }catch{warn(true)}
 }
 return <>
  <div className="lab-row">
   <label>{t("測試帳號","Test account")} <select value={profile} disabled={!profile} onChange={e=>{
    setProfile(e.target.value);
    try{localStorage.setItem(slot,e.target.value)}catch{warn(true)}
   }}>{profiles.map(p=><option key={p}>{p}</option>)}</select></label>
   <button className="quiet" onClick={clear}>{t("重設本站示範","Reset this demo")}</button>
  </div>
  <small>{t("測試身分可自由切換。進度存在此瀏覽器，請勿輸入個資。","Switchable test profiles. Progress stays in this browser. Use sample data only.")}</small>
  {failed&&<p role="alert">{t("瀏覽器無法儲存，請勿依賴本次紀錄。","Browser storage unavailable. Changes may not persist.")}</p>}
  {profile&&<Scope.Provider key={scope+version} value={scope}><div className="lab-work">{children}</div></Scope.Provider>}
 </>;
}
