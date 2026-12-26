"use client";
import {useEffect,useRef,useState} from "react";
import {ArrowRight,Bookmark,Check,LayoutGrid,Search,X} from "lucide-react";
import {categoryLabels,curatedCreativeDemos,templateSettings,type CreativeDemo} from "../lib/creative-demo-library";
import {DemoPlayer} from "./demo-player";
import "./template-picker.css";

const featured=["bullet-time","earth-zoom-exported","product-asmr","pearl-earring","floating-fall","eyes-in"];
const rank=(id:string)=>featured.includes(id)?featured.indexOf(id):featured.length;
const catalog=[...curatedCreativeDemos].sort((a,b)=>rank(a.id)-rank(b.id));
const savedKey="rainy.favorite-templates.v1";
export function TemplatePicker({onApply,disabled=false,create=false}:{onApply:(item:CreativeDemo)=>void;disabled?:boolean;create?:boolean}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [open,setOpen]=useState(false),[query,setQuery]=useState(""),[group,setGroup]=useState("all");
 const [selected,select]=useState(catalog[0]);
 const [saved,save]=useState<string[]>([]);
 const [draft,edit]=useState(selected.prompt);
 const [warning,warn]=useState("");
 useEffect(()=>{try{
 const ids:unknown=JSON.parse(localStorage.getItem(savedKey)||"[]");
 if(Array.isArray(ids))save(ids.filter(id=>typeof id==="string"));
 }catch{}},[]);
 function toggle(){
 const next=saved.includes(selected.id)?saved.filter(id=>id!==selected.id):[selected.id,...saved];
 save(next);
 try{localStorage.setItem(savedKey,JSON.stringify(next));}catch{warn("Энэ удаагийн сонголт зөвхөн цонх хаах хүртэл хадгалагдана.");}
 }
 function show(item:CreativeDemo){
 select(item);edit(item.prompt);setOpen(true);
 if(!dialog.current?.open)dialog.current?.showModal();
 }
 const items=catalog.filter(i=>(group==="all"||(group==="saved"?saved.includes(i.id):i.category===group))
  &&[i.title,i.prompt,i.id,i.use,categoryLabels[i.category]].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 const matches=items.some(item=>item.id===selected.id);
 const first=items[0];
 useEffect(()=>{if(first&&!matches){select(first);edit(first.prompt);}},[first,matches]);
 const favorite=saved.includes(selected.id);
 const motion=selected.modelSlug.startsWith("genjutsu");
 const needs=motion?"Эх бичлэг + зураг":(selected.modelSlug.endsWith("-image")||selected.modelSlug.endsWith("-image-to-video"))?"Эх зураг":"Бичвэр";
 return <div className="rainyPicker">
  <div className="rpBar"><button type="button" disabled={disabled} onClick={()=>show(selected)}><LayoutGrid size={16}/>Бэлэн загварууд <span>{catalog.length}</span></button><button type="button" disabled={disabled} onClick={()=>{setGroup("all");setQuery("");show(selected)}}>Бүгдийг үзэх <ArrowRight size={14}/></button></div>
  <div className="rpRail">{catalog.slice(0,6).map(item=><button key={item.id} type="button" disabled={disabled} onClick={()=>{setGroup("all");setQuery("");show(item)}}><img src={item.poster} alt=""/><span>{item.title}</span></button>)}</div>
  <dialog ref={dialog} className="rpWindow" aria-label="Видео загвар сонгох" onClose={()=>setOpen(false)}>
  {open&&<>
   <header><strong>Видео загварууд</strong><button aria-label="Хаах" type="button" onClick={()=>dialog.current?.close()}><X size={20}/></button></header>
   <div className="rpBody">
   <section className="rpBrowse">
    <label><Search size={16}/><input type="search" aria-label="Загвар хайх" placeholder="Нэр, хөдөлгөөнөөр хайх" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <nav>{Object.entries({all:"Бүгд",saved:"Хадгалсан",...categoryLabels}).map(([id,label])=><button key={id} type="button" aria-pressed={group===id} onClick={()=>setGroup(id)}>{label}</button>)}</nav>
    <div className="rpGrid">{items.map(item=><button key={item.id} type="button" aria-pressed={selected.id===item.id} onClick={()=>show(item)}>
     {item.poster?<img loading="lazy" src={item.poster} alt=""/>:<span>{categoryLabels[item.category]}</span>}
     <span>{item.title}</span>{saved.includes(item.id)&&<Bookmark size={15} fill="currentColor"/>}
    </button>)}
    {!items.length&&<button type="button" onClick={()=>{setQuery("");setGroup("all")}}>Илэрц алга · Бүгдийг үзэх</button>}</div>
   </section>
   {items.length>0?<section className="rpDetail">
    <DemoPlayer key={selected.id} src={selected.videoUrl} poster={selected.poster} source={selected.sourceUrl} title={selected.title}/>
    <div className="rpName"><strong>{selected.title}</strong><button type="button" title="Загвар хадгалах" aria-label="Загвар хадгалах" aria-pressed={favorite} onClick={toggle}>{favorite?<Check size={18}/>:<Bookmark size={18}/>}</button></div>
    <small>{create?"Санааны тайлбар":needs} · {create||needs==="Бичвэр"?templateSettings(selected).aspect:"Эх файлын харьцаа"} · <a href={selected.sourceUrl} target="_blank" rel="noopener noreferrer">Эх сурвалж ↗</a></small>
    <textarea maxLength={create?4000:2000} aria-label="Загварын тайлбар" value={draft} onChange={e=>edit(e.target.value)}/>
    <small>{warning||"Жишээ видеог хуулж илгээхгүй. Тайлбараа засаж, өөрийн материалаа ашиглаарай."}</small>
    <button type="button" disabled={disabled||!matches||!draft.trim()} className="rpApply" onClick={()=>{onApply({...selected,prompt:draft.trim()});dialog.current?.close()}}>Загвар ашиглах <ArrowRight size={17}/></button>
   </section>:<section className="rpDetail"><p>{group==="saved"?"Хадгалсан загвар олдсонгүй. Загварын нэрийн хажуугийн тэмдгээр хадгална.":"Өөр нэр эсвэл ангилал сонгоно уу."}</p></section>}
   </div>
  </>}
  </dialog>
 </div>
}
