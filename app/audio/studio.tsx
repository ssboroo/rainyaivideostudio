"use client";
import {useEffect,useRef,useState} from "react";
import {audioModels} from "@/lib/elevenlabs-models";
type Mode=keyof typeof audioModels;
type Voice={id:string;name:string};
export function AudioStudio(){
 const [mode,setMode]=useState<Mode>("speech"),[model,setModel]=useState<string>(audioModels.speech[0].id),[voice,setVoice]=useState(""),[voices,setVoices]=useState<Voice[]>([]),[text,setText]=useState(""),[duration,setDuration]=useState(10),[option,setOption]=useState(false),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[result,setResult]=useState("");
 const latest=useRef("");
 useEffect(()=>{let alive=true;fetch("/api/audio",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);if(alive){setReady(d.configured);setVoices(d.voices);setVoice(d.voices[0]?.id||"");}}).catch(e=>{if(alive)setError(e.message)});return()=>{alive=false;URL.revokeObjectURL(latest.current);};},[]);
 const choose=(m:Mode)=>{setMode(m);setModel(audioModels[m][0].id);setOption(false);setDuration(10);setError("");};
 async function generate(){
  if(busy||!window.confirm("ElevenLabs API баланснаас төлбөр гарна. Үүсгэх үү?"))return;
  setBusy(true);setError("");
  try{
   const r=await fetch("/api/audio",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({mode,model,voice,text,duration,loop:option,instrumental:option,confirmProviderCharge:true})});
   if(!r.ok)throw Error((await r.json()).error||"Үүсгэлт амжилтгүй");
   const blob=await r.blob();URL.revokeObjectURL(latest.current);latest.current=URL.createObjectURL(blob);setResult(latest.current);
  }catch(e){setError(e instanceof Error?e.message:"Холболтын алдаа");}finally{setBusy(false);}
 }
 return <section className="mcpHero" style={{maxWidth:880,margin:"24px auto"}}><div className="eyebrow">ELEVENLABS API · AUDIO LAB</div><h1>Киноны дууг бүтээ.</h1><p>Өгүүлэгчийн хоолой, киноны хөгжим, орчны эффект. Админ туршилтын горим — API баланснаас шууд төлөгдөнө, RAVS кредит ашиглахгүй.</p>
 <div style={{display:"flex",gap:10,flexWrap:"wrap",margin:"20px 0"}}>{([["speech","Voice-over"],["music","Music"],["sfx","Sound effects"]] as const).map(([m,label])=><button key={m} className="pill" disabled={busy} aria-pressed={mode===m} onClick={()=>choose(m)} style={{opacity:mode===m?1:.63}}>{label}</button>)}</div>
 <div style={{display:"grid",gap:14}}>
 <label>Загвар<select value={model} disabled={busy} onChange={e=>setModel(e.target.value)}>{audioModels[mode].map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
 {mode==="speech"?<label>Дуу хоолой<select value={voice} disabled={busy} onChange={e=>setVoice(e.target.value)}>{voices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>:<><label>Хугацаа (секунд)<input type="number" min={mode==="music"?3:1} max={mode==="music"?60:30} value={duration} disabled={busy} onChange={e=>setDuration(Number(e.target.value))}/></label><label><input type="checkbox" checked={option} disabled={busy} onChange={e=>setOption(e.target.checked)}/>{mode==="music"?"Зөвхөн ая":"Давтагдах эффект"}</label></>}
 <label>{mode==="speech"?"Уншуулах текст":"Prompt"}<textarea style={{width:"100%",minHeight:150}} value={text} maxLength={mode==="speech"?2000:1000} disabled={busy} onChange={e=>setText(e.target.value)} placeholder={mode==="speech"?"[whispers] Сайн байна уу...":"Cinematic rain ambience..."}/></label>
 <button className="pill" disabled={!ready||busy||!text.trim()||(mode==="speech"&&!voice)} onClick={generate}>{busy?"Үүсгэж байна…":"Аудио үүсгэх"}</button>
 {!ready&&<p>ElevenLabs API идэвхжүүлээгүй эсвэл холболт алдаатай байна.</p>}
 {error&&<p role="alert">{error}</p>}
 {result&&<div><audio controls src={result} style={{width:"100%"}}/><a className="pill" href={result} download="rainy-audio.mp3">MP3 татах</a></div>}
 </div></section>;
}
