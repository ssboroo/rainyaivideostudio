import {NextResponse} from "next/server";
import {requireAdmin} from "@/lib/http";
import {audioModels,audioRequest,elevenFetch,elevenReady} from "@/lib/elevenlabs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=180;
const headers={"Cache-Control":"no-store"};
const error=(message:string,status:number)=>NextResponse.json({error:message},{status,headers});
let running=false;
let lastRequest=0;
export async function GET(){
 if(!await requireAdmin())return error("Admin эрх шаардлагатай.",403);
 if(!elevenReady())return NextResponse.json({configured:false,models:audioModels,voices:[]},{headers});
 try{
  const result=await elevenFetch("/v2/voices?page_size=100");
  if(!result.ok)return error("ElevenLabs хоолойн жагсаалт авах боломжгүй.",502);
  const data=await result.json();
  const voices=(Array.isArray(data.voices)?data.voices:[]).filter((v:any)=>typeof v.voice_id==="string"&&typeof v.name==="string").map((v:any)=>({id:v.voice_id,name:v.name}));
  return NextResponse.json({configured:true,models:audioModels,voices},{headers});
 }catch{return error("ElevenLabs холболтыг шалгана уу.",502);}
}
export async function POST(req:Request){
 if(!await requireAdmin())return error("Admin эрх шаардлагатай.",403);
 if(!elevenReady())return error("ElevenLabs идэвхгүй байна.",503);
 if(running||Date.now()-lastRequest<5000)return error("Түр хүлээгээд дахин оролдоно уу.",429);
 let request;
 try{
  const raw=await req.json();
  if(!raw||typeof raw!=="object"||Array.isArray(raw)||raw.confirmProviderCharge!==true)return error("API төлбөрийг зөвшөөрнө үү.",400);
  request=audioRequest(raw);
 }catch(e){return error(e instanceof Error?e.message:"Оролт буруу байна.",400);}
 if(running||Date.now()-lastRequest<5000)return error("Түр хүлээгээд дахин оролдоно уу.",429);
 running=true;lastRequest=Date.now();
 try{
  const result=await elevenFetch(request.path,request.body);
  if(!result.ok)return error("ElevenLabs хүсэлтийг гүйцэтгэсэнгүй. Provider үлдэгдэл, model эрхээ шалгана уу.",502);
  if(!result.headers.get("content-type")?.startsWith("audio/"))return error("Аудио үр дүн ирсэнгүй.",502);
  const data=await result.arrayBuffer();
  if(!data.byteLength||data.byteLength>25*1024*1024)return error("Аудио файлын хэмжээ буруу.",502);
  return new Response(data,{headers:{...headers,"Content-Type":"audio/mpeg","Content-Disposition":'attachment; filename="rainy-audio.mp3"',"X-Content-Type-Options":"nosniff"}});
 }catch{return error("Холболт тасарлаа. Дахин илгээхээс өмнө ElevenLabs хэрэглээг шалгана уу.",502);}
 finally{running=false;}
}
