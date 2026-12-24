type Session={prompt:(text:string)=>Promise<string>;destroy:()=>void};
type Model={availability:(options:object)=>Promise<string>;create:(options:object)=>Promise<Session>};
const options={expectedInputs:[{type:"text",languages:["en"]}],expectedOutputs:[{type:"text",languages:["en"]}]};

export async function askNano(prompt:string,signal?:AbortSignal,allowDownload=false){
  const model=(window as Window & {LanguageModel?:Model}).LanguageModel;
  if(!model)throw Error("unavailable");
  const state=await model.availability(options);
  signal?.throwIfAborted();
  if(state==="downloadable"&&!allowDownload)throw Error("downloadable");
  if(!["available","downloadable","downloading"].includes(state))throw Error("unavailable");
  const session=await model.create({...options,signal});
  const cancel=()=>session.destroy();
  signal?.addEventListener("abort",cancel,{once:true});
  try{
    signal?.throwIfAborted();
    const answer=(await session.prompt(prompt)).trim();
    if(!answer)throw Error("empty");
    return answer;
  }finally{
    signal?.removeEventListener("abort",cancel);
    if(!signal?.aborted)session.destroy();
  }
}
