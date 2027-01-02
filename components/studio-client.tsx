"use client";

import {TemplatePicker} from "./template-picker";
import {curatedCreativeDemos,templateSettings,type CreativeDemo} from "../lib/creative-demo-library";
import "./studio-refresh.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  Clapperboard,
  Image as ImageIcon,
  ImagePlus,
  LoaderCircle,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Upload,
  Video,
  WalletCards,
  WandSparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { ModelGuide } from "@/components/model-guide";
import { parameterLabel, parameterHelp, optionLabel, modelGuide, resolutionLabel, aspectLabel } from "@/lib/model-guides";
import { GenerationResult } from "@/components/generation-result";
import { generationAttempt, clearGenerationAttempt, type GenerationAttempt } from "@/lib/generation-attempt";
import { Sidebar } from "@/components/sidebar";
import { ModelFamilies } from "@/components/model-families";
import { modelFamilyName, modelVariantLabel } from "@/lib/model-families";
import { ModelExamples } from "@/components/model-examples";
import {KlingFinalize} from "./kling-finalize";
import {quoteDeadline} from "@/lib/quote-window";
import {magi25,magiSource,museExtend,wanClip,wanReference,referenceLimits,magiModel,museReference,museClip,seedClip} from "@/lib/models";
import { YouTubeGenjutsuSource } from "@/components/youtube-genjutsu-source";
import { EconomyModelChoices } from "@/components/economy-model-choices";
import { buildProviderInput, getModel, models, type ModelKind, type RavsModel } from "@/lib/models";
import {analyzeMongolianPrompt,enhanceMongolianPrompt} from "@/lib/mongolian-prompt";
import {getQwenMongolianAdvice,prepareQwenMongolianPrompt} from "@/lib/qwen-mongolian";

type User = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  credits: number;
};

type Generation = {
  canFinalize?: boolean;
  id: string;
  modelSlug: string;
  prompt: string;
  status: string;
  costCredits: number;
  media: { type: "image" | "video"; url: string } | null;
  warning?: string;
  message?: string;
  createdAt: string;
  refunded: boolean;
};

type ProviderHealth = "checking" | "ready" | "missing";

function surfaceLabel(kind: ModelKind | "all") {
  if (kind === "video") return "Видео";
  if (kind === "image") return "Зураг";
  if (kind === "workflow") return "Хөдөлгөөн / Засвар";
  return "Бүгд";
}

function quickPrompts(model: RavsModel) {
  return [modelGuide(model).prompt, model.kind === "image" ? "Зөөлөн студийн гэрэл, бодит бүтэц, цэвэр дэвсгэр" : "Камер зөөлөн ойртоно, нэг гол үйлдэл, байгалийн гэрэл"];
}

function statusText(status: string) {
  const map: Record<string, string> = {
    PENDING: "Хүлээж байна",
    SUBMITTED: "Дараалалд",
    PROCESSING: "Үүсгэж байна",
    COMPLETED: "Бэлэн",
    FAILED: "Алдаа",
    NSFW: "Агуулгын шүүлтүүр",
    CANCELED: "Цуцлагдсан",
  };
  return map[status] || status;
}

export function StudioClient() {
  const router = useRouter();
  const params = useSearchParams();


  const [surface, setSurface] = useState<ModelKind | "all">("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState((models.find(m=>m.modelId==="minimax/hailuo-2.3/standard/text-to-video") || models[0]).slug);
  const [mobileModels,showModels]=useState(false);
  const [prompt, setPrompt] = useState("");
  const mongolianPromptReview=useMemo(()=>analyzeMongolianPrompt(prompt),[prompt]);
  const isQwenModel=selected==="qwen-image-3"||selected==="qwen-image-3-edit";
  const qwenPurpose=selected==="qwen-image-3-edit"?"edit":"create";
  const qwenAdvice=useMemo(()=>getQwenMongolianAdvice(prompt,qwenPurpose),[prompt,qwenPurpose]);
  const qwenPrepared=useMemo(()=>prepareQwenMongolianPrompt(prompt,qwenPurpose),[prompt,qwenPurpose]);
  const [duration, setDuration] = useState(5);
  const [resolution, setResolution] = useState("720p");
  const [aspect, setAspect] = useState("9:16");
  const [audio, setAudio] = useState(true);
  const [imageUrl, setImageUrl] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [clipToken,setClipToken]=useState("");
  const [clipSeconds,setClipSeconds]=useState<number|null>(null);
  const [refs, setRefs] = useState<string[]>([]);
  const [modelOptions,setModelOptions]=useState<Record<string,unknown>>({});
  const [presetId, setPresetId] = useState("");
  const [presets, setPresets] = useState<Array<{ id: string; name: string }>>([]);
  const [user, setUser] = useState<User | null>(null);
  const [history, setHistory] = useState<Generation[]>([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [presetError, setPresetError] = useState("");
  const [message, setMessage] = useState("");
  const [providerHealth, setProviderHealth] = useState<ProviderHealth>("checking");
  const submitLock = useRef(false);
  const attempt = useRef<GenerationAttempt | null>(null);

  const model = getModel(selected) || models[0];
  const [useReferenceVideo,setReferenceVideo]=useState(false);
  const [clips,setClips]=useState<{url:string;seconds:number;proof:string}[]>([]);
  const [clipRevision,setClipRevision]=useState(0);
  const totalSeconds=clips.reduce((sum,c)=>sum+c.seconds,0);
  const referenceMode=referenceLimits(model.modelId);
  const isMagi25=magi25(model.modelId);
  const museExtension=museExtend(model.modelId);
  const sourceRequired=magiSource(model.modelId)||museExtension;
  const magiEdit=sourceRequired&&model.modelId.endsWith("/video-edit");
  const extending=sourceRequired&&!magiEdit&&!museExtension;
  const direction=modelOptions.extension_mode==="backward"?"backward":"forward";
  const providerOptions=extending?{...modelOptions,extension_mode:direction}:modelOptions;
  const multi=!!referenceMode&&(sourceRequired||useReferenceVideo);
  const wanRefs=wanReference(model.modelId);
  const wanPrice=wanRefs&&(multi||model.modelId==="alibaba/happy-wan/reference-to-video");
  const museSource=museClip(model.modelId)||(museReference(model.modelId)&&multi);
  const magi=magiModel(model.modelId);
  const wan=wanClip(model.modelId);
  const wanEdit=wan&&model.modelId.endsWith("/video-edit");
  const outputDuration=magiEdit?undefined:wanEdit?-1:duration;
  const explicitQuote=museSource||magi||wan||wanPrice;
  const [imageProofs,setImageProofs]=useState<Record<string,string>>({});
  const mediaFields=magi||wan||wanPrice?{accountQuote:true,imageProofs:[imageUrl,...refs].filter(Boolean).map(url=>imageProofs[url])}:{};
  const remaining=referenceMode?Math.floor((referenceMode.total-totalSeconds)*1000)/1000:0;
  const clipFields=museExtension?{
    videoUrl:clips[0]?.url??"",
    videoUrls:clips.length>1?clips.slice(1).map(c=>c.url):undefined,
    clipToken:clips.length>1?clips.map(c=>c.proof):clips[0]?.proof
  }:multi?{videoUrl:"",videoUrls:clips.map(c=>c.url),clipToken:clips.map(c=>c.proof)}:{videoUrl,clipToken};
  function updateClips(next:typeof clips){
    setClips(next);requestPrice(null);setConfirmedQuote(null);
  }
  const seedSource=seedClip(model.modelId);
  const lastFrame=model.supportsMultipleReferences&&model.parameters?.some(f=>f.name==="end_image_url")&&(magi||model.modelId.startsWith("bytedance/seedance-2.6/")||model.modelId.startsWith("kling-video/v4.5-preview/"));
  const refLimit=lastFrame?1:(model.maxReferences||16)-(imageUrl?1:0);
  const clipGenjutsu = ["genjutsu-motion","genjutsu-object","genjutsu-restyle"].includes(model.slug)||seedSource||museSource||wan||multi;
  const clipPending = clipGenjutsu && (multi?!clips.length:(!videoUrl || clipSeconds===null || !clipToken));
  const apiNotReady = !model.apiVerified;
  // The price shown to the customer must be computed by the SAME backend code
  // that reserves credits, using the SAME complete model input.
  const quoteInput={modelSlug:selected,prompt,duration:outputDuration,resolution,aspectRatio:aspect,
    generateAudio:audio,imageUrl,...clipFields,...mediaFields,referenceUrls:refs,presetId,modelOptions:providerOptions};
  const quoteKey=JSON.stringify(quoteInput);
  const [confirmedQuote,setConfirmedQuote]=useState<{key:string;credits:number;error:string;deadline?:number}|null>(null);
  const [priceRequest,requestPrice]=useState<{key:string}|null>(null);
  const [priceRevision,refreshPrices]=useState(0);
  const quoteCurrent=confirmedQuote?.key===quoteKey;
  function invalidatePrice(){
    setConfirmedQuote(null);
    requestPrice(null);
    refreshPrices(value=>value+1);
  }
  useEffect(()=>{
    if(!quoteCurrent||!confirmedQuote.deadline)return;
    const deadline=confirmedQuote.deadline;
    let timer:ReturnType<typeof setTimeout>;
    function check(){
      clearTimeout(timer);
      const remaining=deadline-Date.now();
      if(remaining>0){timer=setTimeout(check,Math.min(remaining,2147483647));return;}
      invalidatePrice();
    }
    check();
    document.addEventListener("visibilitychange",check);
    window.addEventListener("pageshow",check);
    return ()=>{
      clearTimeout(timer);
      document.removeEventListener("visibilitychange",check);
      window.removeEventListener("pageshow",check);
    };
  },[quoteCurrent,confirmedQuote]);
  const cost=quoteCurrent?confirmedQuote.credits:0;
  const pricingError=quoteCurrent?confirmedQuote.error:"";
  const pricingPending=!apiNotReady&&!clipPending&&!quoteCurrent;
  useEffect(()=>{
    if(apiNotReady||clipPending||explicitQuote&&priceRequest?.key!==quoteKey)return;
    const controller=new AbortController();
    const handle=setTimeout(async()=>{
      try{
        const started=Date.now();
        const response=await fetch("/api/pricing/quote",{
          method:"POST",headers:{"content-type":"application/json"},
          credentials:"same-origin",cache:"no-store",body:quoteKey,signal:controller.signal,
        });
        const result=await response.json();
        if(controller.signal.aborted)return;
        if(!response.ok || !Number.isSafeInteger(result.credits) || result.credits<=0)
          setConfirmedQuote({key:quoteKey,credits:0,error:result.error||"Тохиргооны үнэ баталгаажаагүй. Кредит суутгахгүй."});
        else {
          const deadline=quoteDeadline(started,result.refreshAfterMs);
          if(deadline!==undefined&&Date.now()>=deadline){invalidatePrice();return;}
          setConfirmedQuote({key:quoteKey,credits:result.credits,error:"",deadline});
        }
      }catch{
        if(!controller.signal.aborted)
          setConfirmedQuote({key:quoteKey,credits:0,error:"Серверийн үнийг шалгаж чадсангүй. Кредит суутгахгүй."});
      }
    },350);
    return()=>{clearTimeout(handle);controller.abort();};
  },[quoteKey,apiNotReady,clipPending,explicitQuote,priceRequest,priceRevision]);
  const group = params.get("group");
  const linkedTemplate=curatedCreativeDemos.find(item=>item.id===params.get("template"));
  const [chosen,setChosen]=useState<CreativeDemo|undefined>();

  const visibleModels = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return models.filter((item) => {
      if (group && item.group !== group) return false;
      if (surface !== "all" && item.kind !== surface) return false;
      if (!needle) return true;
      return [item.name, modelFamilyName(item), modelVariantLabel(item), item.maker, item.group, item.badge, item.description]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [group, search, surface]);

  useEffect(() => {

    const queryModel = params.get("model")||linkedTemplate?.modelSlug;
    const querySurface = params.get("surface");
    if (queryModel && getModel(queryModel)) setSelected(queryModel);
    else if (group) {
      const first = models.find((item) => item.group === group && item.modelId === "minimax/hailuo-2.3/standard/text-to-video") || models.find((item) => item.group === group);
      if (first) setSelected(first.slug);
    }
    if (querySurface === "video" || querySurface === "image" || querySurface === "workflow") setSurface(querySurface);
  }, [group, params.get("model"), params.get("surface"),linkedTemplate]);

  useEffect(()=>{const queryPrompt=params.get("prompt")||linkedTemplate?.prompt;if(queryPrompt)setPrompt(queryPrompt);if(linkedTemplate)setChosen(linkedTemplate);},[params.get("prompt"),linkedTemplate]);
  useEffect(()=>{try{const imported=sessionStorage.getItem("rainy_director_scene_prompt");if(!params.has("prompt")&&!linkedTemplate&&imported&&imported.length<=3000){setPrompt(imported);sessionStorage.removeItem("rainy_director_scene_prompt");}}catch{}},[]);

  useEffect(() => {
    const requestedDuration = params.has("duration") ? Number(params.get("duration")) : Number(model.parameters?.find(f=>f.name==="duration")?.default || model.minDuration || 5);
    const safeDuration = Number.isInteger(requestedDuration) && model.minDuration && model.maxDuration
      ? Math.max(model.minDuration, Math.min(requestedDuration, model.maxDuration))
      : model.minDuration || 5;
    const requestedAspect = params.get("aspect")||(linkedTemplate?templateSettings(linkedTemplate).aspect:null);
    setDuration(model.durationOptions?.includes(safeDuration)===false ? model.durationOptions[0] : safeDuration);
    setResolution(params.get("resolution") && model.resolutions.includes(params.get("resolution")!) ? params.get("resolution")! : model.resolutions[0]);
    setAudio(Boolean(model.parameters?.find(f=>f.name==="generate_audio")?.default ?? (model.parameters?.find(f=>f.name==="sound")?.default !== "off" && model.parameters?.find(f=>f.name==="keep_original_sound")?.default !== "no")));
    setAspect(requestedAspect && model.aspectRatios.includes(requestedAspect) ? requestedAspect : model.aspectRatios[0]);
    setModelOptions({});
  }, [selected, params.get("duration"), params.get("aspect"), params.get("resolution"),linkedTemplate]);
  useEffect(()=>{
    setImageUrl("");
    setImageProofs({});
    setReferenceVideo(false);setClips([]);
    requestPrice(null);
    setVideoUrl("");
    setClipToken("");
    setClipSeconds(null);
    setRefs([]);
    setPresetId("");
    setPresets([]);
    setPresetError("");
    setMessage("");
    const abort=new AbortController();
    if (model.slug === "genjutsu-restyle" || model.modelId.startsWith("marketing-studio/image")) {
      const presetKind = model.slug === "genjutsu-restyle" ? "restyle" : "marketing";
      fetch("/api/catalog/presets?kind="+presetKind,{signal:abort.signal})
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => { if(abort.signal.aborted)return;const items=Array.isArray(data?.items)?data.items:[];setPresets(items);if(!items.length)setPresetError("Хэв маягийн жагсаалт түр боломжгүй байна. Өөр хэрэгсэл сонгоорой."); })
        .catch(() => {if(!abort.signal.aborted)setPresetError("Хэв маяг ачаалж чадсангүй.");});
    }
    return ()=>abort.abort();
  }, [selected]);

  async function load() {
    setHistoryLoading(true); setLoadError("");
    try {
      const me = await fetch("/api/auth/me", {cache:"no-store"});
      if(!me.ok) throw new Error("Бүртгэлийн мэдээлэл ачаалж чадсангүй.");
      const meData = await me.json();
      if(!meData.user){router.replace("/login");return;}
      setUser(meData.user);
      const response = await fetch("/api/generations", {cache:"no-store"});
      if(!response.ok)throw new Error("Бүтээлийн түүх ачаалж чадсангүй. Дахин оролдоно уу.");
      const data = await response.json();setHistory(data.generations || []);
      setUser(current=>current?{...current,credits:data.user?.credits??current.credits}:current);
    } catch(e) {setLoadError(e instanceof Error?e.message:"Сүлжээний холболтоо шалгана уу.");}
    finally {setHistoryLoading(false);}
  }

  useEffect(() => {
    void load();
    fetch("/api/health", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setProviderHealth(data?.configuration?.higgsfield ? "ready" : "missing"))
      .catch(() => setProviderHealth("missing"));
  }, []);

  useEffect(() => {
    const active = history.filter((item) => !["COMPLETED", "FAILED", "NSFW", "CANCELED"].includes(item.status) || (["FAILED", "NSFW", "CANCELED"].includes(item.status) && !item.refunded));
    if (!active.length) return;
    let polling=false;
    const timer = window.setInterval(async () => {
      if(polling)return;polling=true;
      try {
      for (const item of active) {
        const response = await fetch("/api/generations/" + item.id, { cache: "no-store" });
        if (!response.ok) continue;
        const data = await response.json();
        setHistory((current) => current.map((entry) => (entry.id === item.id ? data.generation : entry)));
        if(data.warning)setMessage(data.warning);
        if (data.credits !== undefined) {
          setUser((current) => (current ? { ...current, credits: data.credits } : current));
        }
      }
      } catch { setMessage("Холболт тасарлаа. Бүтээлээ дахин шалгана уу."); } finally {polling=false;}
    }, 4500);
    return () => window.clearInterval(timer);
  }, [history.map((item) => item.id + item.status + item.refunded).join("|")]);

  async function upload(file: File, kind: "image" | "video" | "ref") {
    if(uploading)return;
    if(magi&&file.size>=30000000)throw new Error("MAGI-2 зураг бүр 30 МБ-аас бага байна.");
    if(kind==="ref"&&refs.length>=refLimit)throw new Error("Зургийн дээд хязгаарт хүрсэн байна.");
    const allowed=["image/png","image/jpeg","image/webp","video/mp4"];
    if(!allowed.includes(file.type))throw new Error("PNG, JPG, WebP зураг эсвэл MP4 видео оруулна уу.");
    if(kind!=="video"&&!file.type.startsWith("image/"))throw new Error("Зураг оруулна уу.");
    if(kind==="video"&&file.type!=="video/mp4")throw new Error("MP4 видео оруулна уу.");
    setUploading(true);
    try {
    if(isMagi25&&lastFrame){
      const frame=await createImageBitmap(file);
      const valid=[frame.width,frame.height].every(size=>size>=16&&size<=10000);
      frame.close();
      if(!valid)throw new Error("Кадрын өргөн, өндөр тус бүр 16–10,000 пиксел байна.");
    }
    setMessage("Жишиг файл байршуулж байна…");
    if (file.size > 200 * 1024 * 1024) throw new Error("Файл 200MB-аас бага байна.");
    const signed = await fetch("/api/uploads/sign", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ contentType: file.type, imageProof:magi||wanEdit||wanRefs }),
    });
    const signedData = await signed.json();
    if (!signed.ok) throw new Error(signedData.error || "Upload sign алдаа");

    const uploaded = await fetch(signedData.upload_url, {
      method: "PUT",
      headers: signedData.upload_headers || {},
      body: file,
      credentials: "omit",
    });
    if (!uploaded.ok) throw new Error("Reference upload амжилтгүй.");

    const publicUrl = signedData.public_url;
    if(typeof publicUrl!=="string"||!publicUrl.startsWith("https://"))throw new Error("Файлын холбоос буруу байна.");
    if(magi||wanEdit||wanRefs){
      const proof=signedData.imageProof;
      if(typeof proof!=="string")throw new Error("Зургийн эзэмшлийг баталгаажуулж чадсангүй.");
      setImageProofs(current=>({...current,[publicUrl]:proof}));
    }
    if (kind === "image") setImageUrl(publicUrl);
    else if (kind === "video") { setVideoUrl(publicUrl); setClipToken(""); setClipSeconds(null); }
    else {
      const max = model.maxReferences || 16;
      setRefs((current) => [...current, publicUrl].slice(0, max));
    }
    setMessage("Жишиг файл бэлэн.");
    } finally {setUploading(false);}
  }

  const hasInput = Boolean(model.slug==="ai-influencer" || prompt.trim() || imageUrl || videoUrl || (multi&&clips.length) || refs.length || Object.values(modelOptions).some(value=>value!==undefined&&value!==null&&value!==""));
  let inputError="";
  try {buildProviderInput(model,quoteInput);}catch(e){inputError=e instanceof Error?e.message:"Оролтоо шалгана уу.";}
  const canSubmit = !busy && !uploading && !clipPending && !!model.apiVerified && hasInput && !inputError && !pricingPending && !pricingError && cost>0 && !!user && user.credits>=cost && providerHealth==="ready";

  async function submit() {
    if (!user || !canSubmit || submitLock.current) return;
    if(confirmedQuote?.deadline&&Date.now()>=confirmedQuote.deadline){
      invalidatePrice();setMessage("Тариф шинэчлэгдлээ. Шинэ үнийг шалгаад дахин зөвшөөрнө үү.");return;
    }
    submitLock.current = true;
    setBusy(true);
    setMessage("");
    try {
      const input = { modelSlug: selected, prompt, duration:outputDuration, resolution, aspectRatio: aspect, generateAudio: audio, imageUrl, ...clipFields, ...mediaFields, referenceUrls: refs, presetId, modelOptions:providerOptions };
      let storage: Storage | undefined;
      try { storage = window.sessionStorage; } catch { /* In-memory retry ID remains available. */ }
      attempt.current = await generationAttempt(user.id, JSON.stringify(input), attempt.current, storage);
      const response = await fetch("/api/generations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...input, idempotencyKey: attempt.current.key, maxCredits: cost }),
      });
      const data = await response.json();
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if(response.status===409)invalidatePrice();
      if (!response.ok) throw new Error(data.error || "Үүсгэлт эхлүүлж чадсангүй.");
      setHistory((current) => [data.generation, ...current.filter(item => item.id !== data.generation.id)]);
      setUser((current) => (current ? { ...current, credits: data.credits } : current));
      setMessage(data.generation.warning || data.generation.message || "Хүсэлт бүртгэгдлээ. Доорх бүтээлийн түүхээс төлөвөө шалгана уу.");
      if (data.generation.status !== "PENDING") { clearGenerationAttempt(user.id, storage); attempt.current = null; }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Алдаа гарлаа.");
      await load();
    } finally {
      submitLock.current = false;
      setBusy(false);
    }
  }

  async function cancel(id: string) {
    try {const r=await fetch("/api/generations/"+id,{method:"DELETE"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Цуцалж чадсангүй.");setMessage(d.warning||d.generation?.message||"Хүсэлтийн төлөв шинэчлэгдлээ.");await load();}catch(e){setMessage(e instanceof Error?e.message:"Цуцалж чадсангүй.");}
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");router.refresh();
  }

  function applyTemplate(item:CreativeDemo){
    if(uploading||busy)return;
    const target=getModel(item.modelSlug);
    if(!target?.apiVerified){setMessage("Энэ загвар түр боломжгүй байна.");return;}
    const {aspect,duration}=templateSettings(item);
    setSurface("all");setSearch("");showModels(false);
    setPrompt(item.prompt);setChosen(item);setSelected(target.slug);
    setAspect(target.aspectRatios.includes(aspect)?aspect:target.aspectRatios[0]);
    setDuration(target.durationOptions?.[0]??duration);
    setResolution(target.resolutions[0]);setModelOptions({});setMessage("");
    const next=new URLSearchParams({model:target.slug,aspect,duration:String(duration)});
    router.replace("/studio?"+next.toString(),{scroll:false});
    requestAnimationFrame(()=>document.getElementById("studio-brief")?.focus());
  }
  const activeTemplate=chosen?.modelSlug===selected?chosen:undefined;
  function chooseModel(slug: string) {
    if(uploading||busy)return;
    setChosen(undefined);showModels(false);
    setSelected(slug);
    const next = new URLSearchParams(params.toString());
    next.set("model", slug);
    next.delete("group");next.delete("template");next.delete("prompt");
    router.replace("/studio?" + next.toString(), { scroll: false });
  }

  return (
    <main className="shell studioShell">
      <Sidebar />
      <section className="content studioContent">
        <header className="topbar">
          <div className="topBrand">
            <b>RAVS Studio</b>
            <span>Видео · Зураг · Засвар</span>
          </div>
          <div className="topActions">
            <span className={"providerDot " + providerHealth}>
              <i />
              {providerHealth === "ready" ? "Холболт тохируулсан" : providerHealth === "checking" ? "Үйлчилгээ шалгаж байна" : "Үйлчилгээ бэлтгэгдэж байна"}
            </span>
            <a href="/billing" className="creditPill"><WalletCards size={15} />{user?.credits ?? 0} кредит</a>
            <button className="ghost" onClick={logout}>Гарах</button>
          </div>
        </header>

        <div className="studioV2">
          <aside className={"modelBrowser"+(mobileModels?" expanded":"")}>
            <button className="rpModelToggle" type="button" aria-expanded={mobileModels} onClick={()=>showModels(v=>!v)}><span>{model.name}</span><b>{mobileModels?"Хураах":"Загвар солих"}</b></button>
            <div className="browserHeader">
              <b>Загварууд</b>
              <span>{visibleModels.length}</span>
            </div>
            <label className="modelSearch">
              <Search size={14} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Загвар хайх" />
            </label>
            <div className="surfaceTabs">
              {(["all", "video", "image", "workflow"] as const).map((item) => (
                <button key={item} className={surface === item ? "active" : ""} onClick={() => setSurface(item)}>
                  {surfaceLabel(item)}
                </button>
              ))}
            </div>
            <div className="modelList">
              <ModelFamilies items={visibleModels} selected={selected} expand={Boolean(search.trim())} renderModel={(item) => (
                <button
                  key={item.slug}
                  onClick={() => chooseModel(item.slug)}
                  className={"modelItem " + (selected === item.slug ? "active" : "")}
                >
                  <div>
                    <b>{modelVariantLabel(item)}</b>
                    <small>{item.apiVerified ? resolutionLabel(item) : "Параметр нягталж байна"}</small>
                  </div>
                  <span>{selected===item.slug?"Сонгосон":item.apiVerified?"":"Түр хүлээгдэж байна"}</span>
                </button>
              )}/>
              {!visibleModels.length && <div className="browserEmpty">Тохирох загвар олдсонгүй.</div>}
            </div>
          </aside>

          <section className="creativeWorkspace">
            <div className="workspaceTop">
              <div>
                <div className="modelCrumb"><span>{model.group}</span><ChevronRight size={12} /><span>{model.maker || model.provider}</span></div>
                <h1>{model.name}</h1>
                <p>{model.description}</p>
              </div>
              <div className="estimateBadge"><span>Кредитийн тооцоо</span><b>{apiNotReady ? "API бэлэн биш" : clipPending ? "Клип бэлтгэнэ үү" : explicitQuote&&priceRequest?.key!==quoteKey ? "Үнэ шалгана уу" : pricingPending ? "Сервер үнэ бодож байна…" : pricingError ? "Үнэ баталгаажаагүй" : `${cost.toLocaleString("mn-MN")} кредит`}</b></div>
            </div>

            <TemplatePicker disabled={busy||uploading} onApply={applyTemplate}/>
            <div className="composerPanel">
              <div className="composerMode">
                <div><b>{activeTemplate?.title||"Бүтээлийн тайлбар"}</b><small>{activeTemplate?(referenceMode?"Жишиг зураг эсвэл клип сонгоно уу.":model.supportsVideo?"Эх видео, жишиг зургаа оруулна уу":model.supportsImage?"Эх зургаа оруулна уу":"Тайлбарыг өөрийн санаанд тохируулна уу"):model.capabilities?.join(" · ")}</small></div>
                <a className="outlineIcon" href="#studio-settings" aria-label="Үүсгэлтийн тохиргоо"><SlidersHorizontal size={15}/></a>
              </div>

              <textarea
                id="studio-brief" aria-label="Бүтээлийн тайлбар" value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder={isQwenModel
                  ? qwenPurpose==="edit"
                    ? "Монгол хэлээр: Зөвхөн арын дэвсгэрийг ... болгон өөрчил. Нүүр, хувцас, бүтээгдэхүүний шошгыг хэвээр үлдээ..."
                    : "Монгол хэлээр: Гол дүр, үйлдэл, орчин, гэрэл, хэв маяг, өнгө, хүсэхгүй зүйлийг тодорхой бич..."
                  : model.requiresPrompt === false
                    ? "Тайлбар нэмэх эсвэл шаардлагатай жишиг материалаа оруул…"
                    : "Гол дүр → үйлдэл → камер → гэрэл → орчин. Санаагаа тодорхой бич…"}
              />

              {isQwenModel && <div style={{padding:"12px 14px",border:"1px solid #56504a",borderRadius:12,marginTop:10,marginBottom:10,display:"grid",gap:9}} aria-label="Qwen Монгол prompt зөвлөх">
                <b>Qwen · Монгол хэлний тайлбарын зөвлөх</b>
                <small>Монгол хэлээр шууд бичээрэй. RAINY таны эх текстийг хэвээр хадгалж, танигдсан дүрслэл ба хориглосон өөрчлөлтүүдэд англи техникийн заавар нэг хүсэлтээр нэмж дамжуулна. Тусдаа орчуулгын API, нэмэлт генераци шаардахгүй.</small>
                {qwenAdvice.isMongolian && <>
                  {!!qwenAdvice.recognized.length&&<small><b>Таньсан утга:</b> {qwenAdvice.recognized.join(" · ")}</small>}
                  <div style={{display:"grid",gap:4}}><b style={{fontSize:13}}>Үр дүнг сайжруулах Монгол зөвлөгөө</b>
                    {qwenAdvice.suggestions.map(item=><small key={item}>• {item}</small>)}
                  </div>
                  <small>{qwenAdvice.note}</small>
                  <details><summary style={{cursor:"pointer"}}>Qwen API-д очих prompt-ыг шалгах</summary>
                    <pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontSize:12,marginTop:8,maxHeight:250,overflow:"auto"}}>{qwenPrepared}</pre>
                  </details>
                </>}
                {!qwenAdvice.isMongolian && <small>Монгол тайлбараа бичмэгц систем утга, дутуу мэдээлэл болон Qwen-д дамжих зааврыг харуулна.</small>}
              </div>}

              {!isQwenModel && mongolianPromptReview.isMongolian && <div style={{padding:"12px 14px",border:"1px solid #56504a",borderRadius:12,marginTop:10,marginBottom:10,display:"grid",gap:7}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}>
                  <b>Монгол prompt · утга ба хориглосон өөрчлөлтийн шалгалт</b>
                  <button type="button" onClick={()=>{
                    const improved=enhanceMongolianPrompt(prompt);
                    if(improved===prompt){setMessage("Текст өмнө нь боловсруулагдсан эсвэл урт байна. Эх зааврыг хэвээр хадгаллаа.");return;}
                    setPrompt(improved);setMessage("Монгол зааврын англи тайлбаруудыг prompt дээр нэмж бэлтгэлээ. Гадаад API дуудсангүй; үүсгэхээс өмнө шалгана уу.");
                  }} style={{padding:"8px 12px",border:"1px solid #aaa",borderRadius:9}}>
                    Монгол зааврыг бататгах · 0 API
                  </button>
                </div>
                {!!mongolianPromptReview.hints.length&&<small>Танигдсан дүрслэл: {mongolianPromptReview.hints.join(" · ")}</small>}
                {!!mongolianPromptReview.constraints.length&&<small>Заавал хадгалах нөхцөл: {mongolianPromptReview.constraints.join(" · ")}</small>}
                <small>Энэ нь дүрэмд суурилсан бэлтгэл: дурын Монгол өгүүлбэрийг AI шиг бүрэн орчуулж ойлгохгүй. Хавсаргасан reference, эх prompt, provider-ийн preview-г заавал нягтална.</small>
              </div>}
              <div className="quickPromptRow">
                {quickPrompts(model).map((item,index) => (
                  <button key={item} onClick={() => setPrompt((current) => current ? current + ", " + item : item)}>
                    <Sparkles size={12} /> {index===0?"Жишээ тайлбар ашиглах":"Бодит гэрэл, хөдөлгөөн нэмэх"}
                  </button>
                ))}
              </div>

              <div className="referenceStrip">
                {model.supportsImage && (
                  <label className={"referenceSlot " + (imageUrl ? "filled" : "")}>
                    <ImagePlus size={17} />
                    <span>{imageUrl ? "Эх зураг бэлэн" : "Эх зураг"}</span>
                    <input
                      type="file"
                      disabled={uploading || providerHealth!=="ready" || (!imageUrl && refs.length>=(model.maxReferences||16))}
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(event) => event.target.files?.[0] && upload(event.target.files[0], "image").catch((error) => setMessage(error.message))}
                    />
                  </label>
                )}
                {model.supportsVideo && !referenceMode && !clipGenjutsu && (
                  <label className={"referenceSlot " + (videoUrl ? "filled" : "")}>
                    <Video size={17} />
                    <span>{videoUrl ? "Эх видео бэлэн" : "Эх видео"}</span>
                    <input
                      type="file"
                      disabled={uploading || providerHealth!=="ready"}
                      accept="video/mp4"
                      onChange={(event) => event.target.files?.[0] && upload(event.target.files[0], "video").catch((error) => setMessage(error.message))}
                    />
                  </label>
                )}
                {model.supportsMultipleReferences && (
                  <label className="referenceSlot">
                    <Upload size={17} />
                    <span>{lastFrame?(refs.length?"Төгсгөлийн кадр бэлэн":"Төгсгөлийн кадр · сонголтоор"):"Жишиг зураг "+refs.length+"/"+refLimit}</span>
                    <input
                      type="file"
                      disabled={uploading || providerHealth!=="ready" || refs.length>=refLimit}
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(event) => {const file=event.target.files?.[0];event.target.value="";if(file)void upload(file,"ref").catch((error)=>setMessage(error.message));}}
                    />
                  </label>
                )}
                {!model.supportsImage && !model.supportsVideo && !model.supportsMultipleReferences && (
                  <div className="referenceHint"><WandSparkles size={16} /> Тайлбараас бүтээх загвар</div>
                )}
              </div>

              {referenceMode&&<div className="serviceState">
                {!sourceRequired&&<label><input type="checkbox" checked={useReferenceVideo} disabled={uploading||busy}
                  onChange={event=>{
                    setReferenceVideo(event.target.checked);setClips([]);setVideoUrl("");setClipSeconds(null);setClipToken("");
                    requestPrice(null);setConfirmedQuote(null);
                  }}/> Жишиг видео нэмэх</label>}
                {museExtension?<p>Эхний клипийг сунгана. Дараа нь 5 хүртэл жишиг клип нэмж болно. Эх клипийн харьцаа хадгалагдаж, зөвхөн шинэ хэсэг гарна.</p>:sourceRequired?<p>{magiEdit?"Нэг эх клип сонгоно.":"Эхний клипийг сунгана. Дараагийн 9 хүртэлх клипийг жишиг болгон ашиглана."} Хүсвэл 50 хүртэл зураг нэмнэ.</p>:<p>{referenceMode.count} хүртэл клипийг дангаар нь эсвэл {model.maxReferences} хүртэл зурагтай хослуулж болно. {museReference(model.modelId)&&"Тайлбартаа @Video1, @Image1 гэж заагаарай."}</p>}
                {multi&&<>
                  <p role="status">{clips.length}/{referenceMode.count} клип · {Number(totalSeconds.toFixed(3))}/{referenceMode.total} сек · Клип бүр {referenceMode.min} секундээс багагүй байна.</p>
                  {clips.map((clip,i)=><div key={clip.url} style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                    <video src={clip.url} controls playsInline preload="metadata" width={112} aria-label={sourceRequired&&i===0?"Эх клип":`Жишиг видео ${museExtension?i:i+1}`}/>
                    <span>{sourceRequired&&i===0?"Эх клип":museExtension?`Жишиг ${i}`:`@Video${i+1}`} · {clip.seconds} сек</span>
                    {i>0&&<button type="button" className="ghost" disabled={busy||uploading} onClick={()=>{
                      const next=[...clips];[next[i-1],next[i]]=[next[i],next[i-1]];updateClips(next);
                    }}>Урагшлуулах</button>}
                    <button type="button" className="ghost" disabled={busy||uploading} onClick={()=>updateClips(clips.filter((_,j)=>i!==j))}>Хасах</button>
                  </div>)}
                  {!magiEdit&&(clips.length>=referenceMode.count||remaining<referenceMode.min)&&<p>Нэмэхийн тулд нэг клип хасна уу.</p>}
                </>}
              </div>}
              {wanPrice&&<div className="serviceState">
                <p>Эх клипүүд {Number(totalSeconds.toFixed(3))} сек · Үүсгэх видео {duration} сек. Хоёр хугацааг тусад нь тооцно.</p>
                <p>Үнэ шалгахад тайлбар болон файлын холбоосыг Higgsfield-д илгээнэ. Кредит суутгахгүй.</p>
                <button type="button" className="ytClipToGenjutsu" disabled={clipPending||busy||uploading||!!inputError}
                  onClick={()=>{setConfirmedQuote(null);requestPrice({key:quoteKey});}}>Happy Wan · Үнэ шалгах</button>
              </div>}
              {wan&&<div className="serviceState">
                <p>{wanEdit?"Засварлах хэсгээ тайлбарлана уу. Хүсвэл 50 хүртэл жишиг зураг нэмж болно.":"Шинэ хэсгийг 2–45 секундээр сонгоно уу."}</p>
                <p>Эх клип болон гаралтын хугацааг тусад нь тооцно. {clipSeconds!==null&&<b>Эх клип {clipSeconds} сек · {wanEdit?"Засвар":"Сунгалт"} {wanEdit?clipSeconds:duration} сек</b>}</p>
                <p>Үнэ шалгахад тайлбар, файлын холбоосыг Higgsfield-д илгээнэ. Кредит суутгахгүй.</p>
                <button type="button" className="ytClipToGenjutsu" disabled={clipPending||busy||uploading||!!inputError}
                  onClick={()=>{setConfirmedQuote(null);requestPrice({key:quoteKey});}}>Happy Wan · Үнэ шалгах</button>
              </div>}
              {magi&&<div className="serviceState">
                {extending&&<>
                  <label>Шинэ хэсгийн байрлал
                    <select value={direction} disabled={busy} onChange={e=>setModelOptions(o=>({...o,extension_mode:e.target.value}))}>
                      <option value="forward">Төгсгөлд үргэлжлүүлэх</option>
                      <option value="backward">Эхэнд нэмэх</option>
                    </select>
                  </label>
                  <p>Зөвхөн {duration} секундийн шинэ хэсгийг үүсгэж, тэр хугацаагаар төлбөр тооцно. {direction==="backward"?"Эх видеоны өмнө залгана.":"Эх видеоны дараа залгана."}</p>
                </>}
                {magiEdit&&<p>Эх клипийн хугацаа, харьцааг хадгална. {clips.length>0&&<b>Төлбөр тооцох хугацаа {Math.max(4,Math.ceil(totalSeconds))} сек</b>}</p>}
                {!sourceRequired&&<p>{lastFrame?"Эхний зураг заавал, сүүлийн кадр сонголтоор.":model.supportsImage?"Жишиг зураг эсвэл клип сонгоно уу.":"Үүсгэх видеогоо тайлбарлана уу."} 1080p · 4–30 секунд.</p>}
                <p>Үнэ шалгахад тайлбар болон сонгосон файлын холбоосыг Higgsfield-д илгээнэ. Кредит суутгахгүй.</p>
                <button type="button" className="ytClipToGenjutsu" disabled={clipPending||uploading||busy||!!inputError}
                  onClick={()=>{setConfirmedQuote(null);requestPrice({key:quoteKey});}}>{isMagi25?"MAGI-2.5":"MAGI-2"} · Үнэ шалгах</button>
              </div>}
              {museSource&&<div className="serviceState">
                <p>{museExtension?"Нэмэх хэсгийн хөдөлгөөн, үйл явдлыг тайлбарлана уу.":referenceMode?"Жишиг видеоны хөдөлгөөнөөс юуг ашиглахаа бичээрэй.":model.modelId.endsWith("/extend")?"Харьцаа эх видеотой адил байна. Зөвхөн шинэ хэсэг гарна.":"Эх видеоны өөрчлөх хэсгийг тайлбарлана уу."} 4–30 секундийн клип, 20 хүртэл жишиг зураг ашиглана.</p>
                <p>Үнэ шалгахад тайлбар, файлын холбоосыг Higgsfield-д илгээнэ. Кредит суутгахгүй.</p>
                <button type="button" className="ytClipToGenjutsu" disabled={clipPending||!prompt.trim()||uploading}
                  onClick={()=>{setConfirmedQuote(null);requestPrice({key:quoteKey});}}>Muse · Үнэ шалгах</button>
              </div>}
              {seedSource&&<p className="serviceState">{model.modelId.endsWith("/video-edit")?"Эх клипийн секундийг дээш тоймлож үнэ тооцно.":"Зөвхөн нэмж сунгасан секундээр үнэ тооцно."} 4–30 секундийн эх клип бэлтгэнэ үү.</p>}
              {clipGenjutsu && model.apiVerified && (!multi||(referenceMode&&clips.length<referenceMode.count&&remaining>=referenceMode.min)) &&(
                <YouTubeGenjutsuSource key={selected+":"+clipRevision} wan={wan||wanRefs} magi={magi} magi25={isMagi25} seedance={seedSource} muse={museSource}
                  minSeconds={referenceMode?.min??(wan||model.slug==="genjutsu-motion"?1:4)} maxSeconds={multi?remaining:wan?45:30}
                  onPrepared={(url,seconds,proof)=>{
                    if(multi){
                      if(!referenceMode||clips.length>=referenceMode.count||seconds<referenceMode.min||totalSeconds+seconds>referenceMode.total||clips.some(c=>c.url===url)){
                        setMessage("Клип давхардсан эсвэл зөвшөөрсөн хугацаанаас хэтэрлээ. Богино хэсэг сонгоно уу.");return;
                      }
                      updateClips([...clips,{url,seconds,proof}]);setClipRevision(v=>v+1);setMessage("");return;
                    }
                    setVideoUrl(url);setClipSeconds(seconds);setClipToken(proof);setMessage("Эх видео бэлэн.");}}
                  onSourceChange={()=>{setVideoUrl("");setClipToken("");setClipSeconds(null);}}
                  onProcessing={setUploading}
                />
              )}
              {clipGenjutsu && videoUrl && !clipToken && <p className="serviceState" role="status">Энэ эх видео үүсгэлтэд бэлэн болоогүй. Эх MP4-гээ дээрх хэсгээр тайрч хугацааг серверээр баталгаажуулна уу.</p>}
              {clipGenjutsu && !multi && !wan && !seedSource && !museSource && model.slug!=="genjutsu-motion" && <p className="serviceState" role="status">Энэ Genjutsu хувилбарт хамгийн багадаа 4 секундын эх видео шаардлагатай. {model.slug==="genjutsu-object"?"1–8 жишиг зураг оруулна уу.":"Одоогийн хэв маягийн preset сонгоно уу."}</p>}
              {presetError&&<p className="serviceState" role="status">{presetError}</p>}
              {model.modelId.startsWith("kling-video/v4.5-preview/")&&<p className="serviceState">{resolution==="480p"?"480p ноорог үүсгэнэ. 1080p хувилбарын үнэ ороогүй.":"1080p видео шууд үүсгэнэ. Нооргийн төлбөр нэмэгдэхгүй."}</p>}
              <div className="inputPreview">{[imageUrl,...refs].filter(Boolean).map((url,index)=><div key={url+index}><img src={url} alt={`Жишиг зураг ${index+1}`}/><button aria-label="Жишиг зураг хасах" onClick={()=>imageUrl===url?setImageUrl(""):setRefs(current=>current.filter(value=>value!==url))}><X size={12}/></button></div>)}{videoUrl&&<button className="ghost" onClick={()=>{setVideoUrl("");setClipToken("");setClipSeconds(null);}}><Video size={14}/> Жишиг видео хасах</button>}</div>
              {presets.length > 0 && (
                <select className="fullSelect" value={presetId} onChange={(event) => setPresetId(event.target.value)}>
                  <option value="">{model.slug === "genjutsu-restyle"?"Видео хэв маяг сонгох":"Зарын хэв маяг · сайжруулалтын горимд"}</option>
                  {presets.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                </select>
              )}

              {apiNotReady&&<p className="serviceState" role="status">{model.name} одоогоор баталгаажсан API холболтгүй тул үүсгэлт хаалттай. Кредит зарцуулахгүй. {model.group==="Genjutsu"&&<Link href="/studio?model=genjutsu-motion">Genjutsu Motion Transfer сонгох →</Link>}</p>}
              <details className="modelExtraSettings"><summary>Нэмэлт тохиргоо</summary><div className="modelApiFields">{(model.parameters||[]).filter(f=>!(extending&&f.name==="extension_mode")&&!(lastFrame&&f.name==="end_image_url")&&(f.name!=="dynamic_range"||resolution==="4k")&&!["prompt","duration","resolution","aspect_ratio","image_url","video_url","image_urls","video_urls","reference_urls","first_frame_url","start_image_url","generate_audio","sound","keep_original_sound","preset_id"].includes(f.name)).map(f=><label key={f.name}><span>{parameterLabel(f.name)}{f.required?" *":""}</span><small>{parameterHelp(f)}</small>{f.options?<select value={String(modelOptions[f.name]??f.default??"")} onChange={e=>setModelOptions(o=>({...o,[f.name]:e.target.value===""?undefined:/integer|number/.test(f.type)?Number(e.target.value):e.target.value}))}>{f.default===undefined&&<option value="">Үндсэн горим</option>}{f.options.map(v=><option value={v} key={v}>{optionLabel(v)}</option>)}</select>:f.type.includes("boolean")?<input type="checkbox" checked={Boolean(modelOptions[f.name]??f.default)} onChange={e=>setModelOptions(o=>({...o,[f.name]:e.target.checked}))}/>:f.type.includes("array")||f.type.includes("object")?<textarea placeholder={f.type.includes("object")?"{}":"[]"} aria-label={parameterLabel(f.name)} onChange={e=>{try{const value=JSON.parse(e.target.value||"null");setModelOptions(o=>({...o,[f.name]:value}));}catch{setModelOptions(o=>({...o,[f.name]:e.target.value}));}}}/>:<input type={/integer|number/.test(f.type)?"number":"text"} min={f.minimum} max={f.maximum} maxLength={f.maxLength} value={String(modelOptions[f.name]??f.default??"")} onChange={e=>setModelOptions(o=>({...o,[f.name]:e.target.value===""?undefined:/integer|number/.test(f.type)?Number(e.target.value):e.target.value}))}/>}</label> )}</div></details>
              <div className="composerBottom">
                <div className="inlineSettings" id="studio-settings">
                  {model.minDuration && model.maxDuration && (
                    <label>
                      <span>{wan||extending?"Нэмэх хугацаа":"Хугацаа"}</span>
                      <select value={duration} onChange={(event) => setDuration(Number(event.target.value))}>
                        {(model.durationOptions||Array.from({ length: model.maxDuration - model.minDuration + 1 }, (_, index) => model.minDuration! + index))
                          .map((value) => <option value={value} key={value}>{value} сек</option>)}
                      </select>
                    </label>
                  )}
                  {model.parameters?.some(f=>f.name==="resolution")&&<label>
                    <span>Нягтаршил</span>
                    <select value={resolution} onChange={(event) => setResolution(event.target.value)}>
                      {model.resolutions.map((item) => <option value={item} key={item}>{optionLabel(item)}</option>)}
                    </select>
                  </label>}
                  {model.parameters?.some(f=>f.name==="aspect_ratio")&&<label>
                    <span>Кадрын харьцаа</span>
                    <select value={aspect} onChange={(event) => setAspect(event.target.value)}>
                      {model.aspectRatios.map((item) => <option value={item} key={item}>{optionLabel(item)}</option>)}
                    </select>
                  </label>}
                  {model.supportsAudio && (
                    <label className="audioToggle">
                      <span>Дуу</span>
                      <input type="checkbox" checked={audio} onChange={(event) => setAudio(event.target.checked)} />
                    </label>
                  )}
                </div>

                <button className="generateButton" disabled={!canSubmit} onClick={submit}>
                  {busy ? <LoaderCircle className="spin" size={17} /> : <ArrowUp size={17} />}
                  <span>{busy ? "Илгээж байна" : "Үүсгэх"}</span>
                  <b>{apiNotReady ? "API баталгаажаагүй" : clipPending ? "Клип шаардлагатай" : explicitQuote&&priceRequest?.key!==quoteKey ? "Үнэ шалгана уу" : pricingPending ? "Үнэ шалгаж байна…" : pricingError ? "Үнэ баталгаажаагүй" : `${cost.toLocaleString("mn-MN")} кредит`}</b>
                </button>
              </div>

              {!pricingError && !pricingPending && cost>0 && <p className="serviceState">{model.kind === "video" ? (cost<=300 ? "Хэмнэлттэй" : cost<=800 ? "Стандарт" : "Премиум") : "Зураг / Workflow"} · Нэг бүтээл {cost.toLocaleString()} кредит{user ? ` · Үлдэгдлээр ${Math.floor(user.credits/cost)} бүтээл` : ""}. Үнэ сонгосон тохиргооноос хамаарна.</p>}
              {model.kind === "video" && model.modelId.endsWith("/text-to-video") && model.apiVerified && !clipPending && !pricingPending && !pricingError && cost>0 &&
                <EconomyModelChoices
                  modelSlug={model.slug} currentCredits={cost} duration={duration}
                  resolution={resolution} aspectRatio={aspect} generateAudio={audio} prompt={prompt}
                />}
              {quoteCurrent&&confirmedQuote.deadline&&cost>0&&<p className="serviceState">2027 оны 1-р сарын 1-ний 08:00 цагт (Улаанбаатар) үнийг дахин шалгана. Автоматаар кредит суутгахгүй.</p>}
              {inputError&&hasInput&&<p className="serviceState">{inputError}</p>}
              {providerHealth==="missing"&&<div className="accountNotice"><Sparkles size={20}/><div>Үүсгэх үйлчилгээ бэлтгэгдэж байна. Одоогоор жишээ үзэж, санаа болон тохиргоогоо бэлдээрэй. <Link href="/video-guide">Гарын авлага үзэх →</Link></div></div>}
              {pricingError&&<p className="serviceState" role="alert">{pricingError} {model.group==="Genjutsu" && <Link href="/studio?model=genjutsu-motion">Motion Transfer сонгох →</Link>}</p>}
              {user&&cost>0&&user.credits<cost&&<p className="serviceState">Энэ бүтээлд {cost} кредит хэрэгтэй. Таны үлдэгдэл {user.credits}. <Link href="/billing">Кредитийн багц үзэх →</Link></p>}
              {message && <div className={"studioMessage " + (message.includes("алдаа") || message.includes("дутуу") ? "error" : "")}>{message}</div>}
            </div>

            <ModelGuide model={model} compact/>
            <section className="modelInfoStrip">
              <div><small>ОРОЛТ</small><b>{sourceRequired?"Эх клип + тайлбар":referenceMode?(magi?"Зураг эсвэл видео":"Зураг эсвэл видео + тайлбар"):<>{model.supportsVideo ? "Видео + " : ""}{model.supportsImage || model.supportsMultipleReferences ? "Зураг + " : ""}Тайлбар</>}</b></div>
              <div><small>ГАРАЛТ</small><b>{model.kind === "image" ? "Зураг" : "Видео"}</b></div>
              <div><small>ХЭМЖЭЭ</small><b>{resolutionLabel(model)}</b></div>
              <div><small>БҮТЭЭЛҮҮД</small><b>Хувийн түүх</b></div>
            </section>

            <ModelExamples model={model} onUsePrompt={setPrompt} />
            <section id="generations" className="generationSection">
              <div className="historyHead">
                <div><small>ТҮҮХ</small><h2>Миний бүтээлүүд</h2></div>
                <button className="ghost" onClick={load}><RefreshCw size={14} /> Шинэчлэх</button>
              </div>

              <div className="generationMasonry">
                {history.map((item) => {
                  const media = item.status === "COMPLETED" ? item.media : null;
                  const itemModel = getModel(item.modelSlug);
                  const active = !["COMPLETED", "FAILED", "NSFW", "CANCELED"].includes(item.status);
                  return (
                    <article className="generationCard" key={item.id}>
                      <div className="generationMedia">
                        {media?.type === "video" ? (
                          <GenerationResult type="video" url={media.url}/>
                        ) : media?.type === "image" ? (
                          <GenerationResult type="image" url={media.url}/>
                        ) : (
                          <div className="generationPlaceholder">
                            {active ? <LoaderCircle className="spin" /> : <Square />}
                            <span>{statusText(item.status)}</span>
                          </div>
                        )}
                        <span className={"statusBadge " + item.status.toLowerCase()}>{statusText(item.status)}</span>
                        {media && (
                          <div className="mediaActions">
                            <a href={media.url} target="_blank" rel="noreferrer" aria-label="Open result"><ImageIcon size={14} /></a>
                            <a href={media.url} download aria-label="Download result"><ArrowDownToLine size={14} /></a>
                          </div>
                        )}
                      </div>
                      <div className="generationMeta">
                        <div><b>{itemModel?.name || (item.modelSlug==="kling-45-final"?"Kling 4.5 · 1080p":item.modelSlug)}</b><span>{item.costCredits} кредит</span></div>
                        <p>{item.prompt || "Жишиг файлаар бүтээсэн"}</p>
                        {item.warning && <p className="formError" role="status">{item.warning}</p>}
                        {item.status==="FAILED"&&<p className="generationError">Үүсгэлт амжилтгүй боллоо. {item.refunded ? "Кредитийн буцаалт бүртгэгдсэн." : "Кредитийн буцаалтыг шалгаж байна."}</p>}
                        {item.status==="COMPLETED"&&!media&&<p className="generationError">Үр дүнгийн холбоос олдсонгүй. Дахин шинэчилж шалгана уу.</p>}
                        <small>{new Date(item.createdAt).toLocaleString("mn-MN")}</small>
                        <div className="generationFooter">
                          {item.canFinalize&&<KlingFinalize generationId={item.id} reload={load}/>}
                          {item.status === "SUBMITTED" && <button onClick={() => cancel(item.id)}><X size={12} /> Цуцлах</button>}
                          {item.refunded && <span className="refund"><CheckCircle2 size={12} /> Кредитийн буцаалт бүртгэгдсэн</span>}
                        </div>
                      </div>
                    </article>
                  );
                })}
                {loadError&&<div className="formError" role="alert">{loadError} <button className="ghost" onClick={load}>Дахин оролдох</button></div>}
                {historyLoading&&<div className="screenEmpty" role="status"><LoaderCircle className="spin"/><p>Бүтээлийн түүхийг ачаалж байна…</p></div>}
                {!historyLoading&&!loadError&&!history.length && (
                  <div className="screenEmpty">

                    <Sparkles size={20} />
                    <h3>Эхний бүтээлээ үүсгээрэй</h3>
                    <p>Эхний бүтээл хүртэл дараах алхмыг дагаарай.</p><div className="guideSteps"><div><Clapperboard/><h3>1. Хэрэгсэл сонго</h3><p>Видео, зураг эсвэл хөдөлгөөн хувиргах хэрэгслээс сонго.</p></div><div><ImagePlus/><h3>2. Санаагаа оруул</h3><p>Санаагаа тайлбарлах эсвэл жишиг файл оруулж, хэмжээ ба хугацаагаа тохируул.</p></div><div><ArrowDownToLine/><h3>3. Үүсгээд тат</h3><p>Бэлэн бүтээлээ эндээс тоглуулж, нээж, татаж авна. Гадаад файлын хадгалалтын хугацаа хязгаартай тул татаж хадгалаарай.</p></div></div><Link className="ghost" href="/video-guide">Видео гарын авлага →</Link>
                  </div>
                )}
              </div>
            </section>
          </section>

          <aside className="contextRail">
            <div className="contextCard">
              <small>MODEL</small>
              <h3>{model.name}</h3>
              <p>{model.description}</p>
              <div className="contextTags">{model.capabilities?.map((item) => <span key={item}>{item}</span>)}</div>
            </div>
            <div className="contextCard">
              <small>CHECKLIST</small>
              <ul className="checkList">
                <li className={hasInput ? "done" : ""}><i /> Тайлбар эсвэл жишиг</li>
                <li className={user && cost>0 && !pricingPending && user.credits >= cost ? "done" : ""}><i /> {explicitQuote&&priceRequest?.key!==quoteKey?"Үнэ шалгана уу":pricingPending?"Үнийг шалгаж байна":cost.toLocaleString("mn-MN")} кредит</li>
                <li className={providerHealth === "ready" ? "done" : ""}><i /> Үүсгэх үйлчилгээ</li>
              </ul>
            </div>
            <div className="contextCard helperCard">
              <WandSparkles size={18} />
              <b>Тайлбар бичих зөвлөгөө</b>
              <p>Дүр → үйлдэл → камер → гэрэл → орчин → хэв маяг гэсэн дарааллаар тайлбарла. Qwen-д Англи эсвэл Хятад тайлбар зөвлөсөн.</p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
