import {liveProviderCostUsd} from "./higgsfield-live-feed.ts";
import {ownsImageUpload} from "./image-upload-proof";
import {wanClipPrice} from "./wan-clip-price.ts";
import {magi25,magiSource,referenceLimits,needsWanEstimate,wanReference,magiModel,needsMuseEstimate,museExtend,museReference,seedClip,type RavsModel} from "./models.ts";
import {estimateCredits} from "./model-credit-estimate.ts";
import {readClipProof} from "./clip-proof.ts";
import {creditsForUsd,PricingUnavailableError} from "./api-pricing.ts";

/**
 * Single authoritative quote for BOTH /api/pricing/quote and paid generations.
 * The provider input must have already passed buildProviderInput's validation.
 */
export function quoteValidatedGeneration(
 userId:string|null, model:RavsModel, providerInput:Record<string,unknown>, clipToken?:unknown
):{credits:number;verifiedSourceSeconds?:number}{
 if(!model.apiVerified)throw new PricingUnavailableError(model.apiReason||"Моделийн API бэлэн биш.");
 let verifiedSourceSeconds:number|undefined;
 if(seedClip(model.modelId)||[
   "higgsfield/genjutsu/motion-transfer/v1.0",
   "higgsfield/genjutsu/restyle/v1.0",
   "higgsfield/genjutsu/object-swap/v1.0",
 ].includes(model.modelId)){
   const video=providerInput.video_url;
   if(typeof video!=="string"||!video)
     throw new PricingUnavailableError("Эх MP4-г 1–30 секунд тайрч бэлтгэнэ үү.");
   if(!userId)throw new PricingUnavailableError("Эх клипийн үнийг баталгаажуулахын тулд нэвтэрнэ үү.");
   const verified=readClipProof(clipToken,userId,video);
   if(verified===null)throw new PricingUnavailableError("Энэ клипийн баталгаа хүчингүй эсвэл хугацаа дууссан. Эх MP4-г дахин бэлтгэнэ үү.");
   if(seedClip(model.modelId)&&verified<4)throw new PricingUnavailableError("Seedance-д 4–30 секундийн клип бэлтгэнэ үү.");
   verifiedSourceSeconds=verified;
 }
 const ratedInput=verifiedSourceSeconds===undefined?providerInput:{...providerInput,__verifiedClipSeconds:verifiedSourceSeconds};
 const credits=estimateCredits(model,typeof providerInput.duration==="number"?providerInput.duration:undefined,ratedInput);
 if(!Number.isSafeInteger(credits)||credits<=0)
  throw new PricingUnavailableError("Энэ тохиргооны кредитийн үнэ баталгаажаагүй.");
 return {credits,verifiedSourceSeconds};
}

// Never price a draft using a duration supplied by the browser.
export function quoteFinalSeconds(seconds:number){
 if(!Number.isInteger(seconds)||seconds<3||seconds>45)throw new PricingUnavailableError("Нооргийн хугацаа буруу байна.");
 const live=liveProviderCostUsd("kling-video/v4.5-preview/finalize-draft",{duration:seconds,resolution:"1080p"});
 return creditsForUsd(live??seconds*.197);
}
// Never use client duration metadata. Every proof must match its URL in order.
function verifiedReferences(userId:string,id:string,input:Record<string,unknown>,token:unknown){
 const limits=referenceLimits(id);
 const extension=museExtend(id);
 const refs=input.video_urls;
 if(extension&&refs!==undefined&&!Array.isArray(refs))throw new PricingUnavailableError("Жишиг клипийн жагсаалт буруу байна.");
 const videos=extension?[input.video_url,...(Array.isArray(refs)?refs:[])]:refs;
 const proofs=Array.isArray(token)?token:[token];
 if(!limits||!Array.isArray(videos)||!videos.length||videos.length>limits.count||
    videos.length!==proofs.length||new Set(videos).size!==videos.length||
    (!extension&&input.video_url!==undefined)||input.audio_urls!==undefined)
  throw new PricingUnavailableError("Жишиг клип бүрийг тусад нь баталгаажуулна уу.");
 let seconds=0;
 for(const [i,video] of videos.entries()){
  const duration=readClipProof(proofs[i],userId,video,limits.total);
  if(duration===null||duration<limits.min)
   throw new PricingUnavailableError(`Өөрийн ${limits.min}–${limits.total} секундийн клипийг дахин бэлтгэнэ үү.`);
  seconds+=duration;
 }
 if(seconds>limits.total)throw new PricingUnavailableError(`Клипийн нийт хугацаа ${limits.total} секундээс хэтэрсэн байна.`);
 return seconds;
}
export async function quoteMuse(userId:string|null,model:RavsModel,input:Record<string,unknown>,token:unknown,
 estimate:(id:string,input:Record<string,unknown>)=>Promise<Record<string,unknown>>){
 if(!userId||!model.apiVerified||!needsMuseEstimate(model.modelId,input))throw new PricingUnavailableError("Нэвтэрч загвараа шалгана уу.");
 const reference=museReference(model.modelId)||museExtend(model.modelId);
 const seconds=reference?verifiedReferences(userId,model.modelId,input,token):readClipProof(token,userId,input.video_url);
 if(seconds===null||seconds<4||(!reference&&(input.video_urls!==undefined||input.audio_urls!==undefined)))
  throw new PricingUnavailableError("Өөрийн 4–30 секундийн эх клипийг дахин бэлтгэнэ үү.");
 return {credits:await accountCredits(model.modelId,input,estimate,seconds),verifiedSourceSeconds:seconds};
}

export async function quoteMagi(userId:string|null,model:RavsModel,input:Record<string,unknown>,raw:Record<string,unknown>,
 estimate:(id:string,input:Record<string,unknown>)=>Promise<Record<string,unknown>>):Promise<{credits:number;verifiedSourceSeconds?:number;billableSeconds?:number}>{
 if(!userId||!model.apiVerified||!magiModel(model.modelId))throw new PricingUnavailableError("Нэвтэрч загвараа шалгана уу.");
 const proofs=raw.imageProofs;
 const seconds=input.video_urls!==undefined?verifiedReferences(userId,model.modelId,input,raw.clipToken):undefined;
 const images=referenceLimits(model.modelId)?input.image_urls:[input.image_url,input.end_image_url].filter(Boolean);
 if(!model.modelId.endsWith("/text-to-video")&&!(seconds!==undefined&&images===undefined)&&(!Array.isArray(images)||!images.length||images.length>(model.maxReferences??0)||
   !Array.isArray(proofs)||proofs.length!==images.length||images.some((url,i)=>!ownsImageUpload(userId,url,proofs[i]))))
  throw new PricingUnavailableError("Өөрийн жишиг зургийг дахин байршуулна уу.");
 if(magi25(model.modelId)){
  if(magiSource(model.modelId)&&seconds===undefined)throw new PricingUnavailableError("Эх клип шаардлагатай.");
  const billed=model.modelId.endsWith("/video-edit")?Math.max(4,Math.ceil(seconds??0)):Number(input.duration);
  if(!Number.isInteger(billed)||billed<4||billed>30)throw new PricingUnavailableError("Тооцох хугацаа буруу байна.");
  // The account quote already includes any promotion. Never subtract discount.usd again.
  const credits=await accountCredits(model.modelId,input,estimate,seconds,{output:billed,usd:billed*.04});
  return {credits,verifiedSourceSeconds:seconds,billableSeconds:billed};
 }
 return {credits:await accountCredits(model.modelId,input,estimate,seconds),verifiedSourceSeconds:seconds};
}
export async function quoteWanClip(userId:string|null,model:RavsModel,input:Record<string,unknown>,raw:Record<string,unknown>,
 estimate:(id:string,input:Record<string,unknown>)=>Promise<Record<string,unknown>>){
 if(!userId||!model.apiVerified||!needsWanEstimate(model.modelId,input))throw new PricingUnavailableError("Нэвтэрч загвараа шалгана уу.");
 const reference=wanReference(model.modelId);
 const source=reference?(input.video_urls===undefined?0:verifiedReferences(userId,model.modelId,input,raw.clipToken))
  :readClipProof(raw.clipToken,userId,input.video_url,45);
 if(source===null)throw new PricingUnavailableError("Өөрийн эх клипийг дахин бэлтгэнэ үү.");
 const images=input.image_urls,proofs=raw.imageProofs;
 if(reference&&!source&&!images)throw new PricingUnavailableError("Жишиг зураг эсвэл клип сонгоно уу.");
 if(images!==undefined&&((!reference&&!model.modelId.endsWith("/video-edit"))||!Array.isArray(images)||!images.length||images.length>50||
    !Array.isArray(proofs)||proofs.length!==images.length||images.some((url,i)=>!ownsImageUpload(userId,url,proofs[i]))))
  throw new PricingUnavailableError("Жишиг зураг бүрийг өөрийн бүртгэлээр дахин байршуулна уу.");
 const price=wanClipPrice(model.modelId,input,source);
 const credits=await accountCredits(model.modelId,input,estimate,source,price);
 return {credits,verifiedSourceSeconds:source,outputSeconds:price.output};
}

async function accountCredits(id:string,input:Record<string,unknown>,
 estimate:(id:string,input:Record<string,unknown>)=>Promise<Record<string,unknown>>,seconds?:number,price?:{usd:number;output:number}){
 const live=liveProviderCostUsd(id,seconds===undefined?input:{...input,duration:price?.output??input.duration,__verifiedClipSeconds:seconds});
 try {
  if(process.env.RAVS_PRICING_HOLD==="true")throw new Error();
  const {usd}=await estimate(id,input);
  if(typeof usd!=="string"||!/^\d+(?:\.\d+)?$/.test(usd)||!(Number(usd)>0))throw new Error();
  return creditsForUsd(Math.max(Number(usd),live??0,price?.usd??0));
 }catch{throw new PricingUnavailableError("Үнийг баталгаажуулж чадсангүй. Кредит суутгаагүй.");}
}
