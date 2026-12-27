"use client";
import {useState} from "react";

export function KlingFinalize({generationId,reload}:{generationId:string;reload:()=>Promise<void>}){
 const [quote,setQuote]=useState<{seconds:number;cost:number}|null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function send(){
  if(busy)return;
  setBusy(true);
  setMessage("");
  try{
   const response=await fetch("/api/generations/finalize",{
    method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
    body:JSON.stringify(quote?{generationId,action:"confirm",maxCredits:quote.cost}:{generationId,action:"quote"})
   });
   const data=await response.json();
   if(!response.ok){setMessage(data.error||"Төлөвийг шалгана уу.");setQuote(null);return;}
   if(data.generation){
    setMessage(data.reused?"Өмнөх хүсэлтийг түүхээс шалгана уу.":"1080p хүсэлт бүртгэгдлээ.");
    setQuote(null);
    await reload();
   }else if(Number.isSafeInteger(data.cost)&&data.cost>0)setQuote(data);
   else setMessage("Үнэ баталгаажаагүй.");
  }catch{setQuote(null);setMessage("Холболт тасарлаа. Бүтээлийн түүхээ шалгана уу.");}
  finally{setBusy(false);}
 }
 return <div>
  {quote&&<p>1080p · {quote.seconds} сек. Нооргийн үнээс тусдаа төлбөртэй.</p>}
  <button type="button" disabled={busy} onClick={send}>{busy?"Түр хүлээнэ үү…":quote?quote.cost+" кредитээр эцэслэх":"1080p үнийг харах"}</button>
  {quote&&<button type="button" disabled={busy} onClick={()=>setQuote(null)}>Болих</button>}
  {message&&<p role="status">{message}</p>}
 </div>;
}
