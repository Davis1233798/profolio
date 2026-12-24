export async function POST(request:Request) {
  const offline=()=>Response.json({available:false},{status:503});
  const origin=process.env.STATION_API_ORIGIN;
  if(!origin)return offline();
  try{
    const url=new URL("/api/ai/sample",origin);
    if(url.protocol!=="https:"&&!(url.protocol==="http:"&&(["127.0.0.1","localhost","[::1]"].includes(url.hostname)||url.host==="station:8095")))return offline();
    const {task,locale}=await request.json() as {task:string;locale:string};
    if(!["analysis","guide","support"].includes(task)||!["en","zh-TW"].includes(locale))return Response.json({}, {status:400});
    const response=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({task,locale}),redirect:"error",signal:AbortSignal.timeout(26000)});
    if(!response.ok)return offline();
    const {data}=await response.json() as {data:{answer:string}};
    return Response.json({answer:data.answer},{headers:{"Cache-Control":"no-store"}});
  }catch{return offline()}
}
