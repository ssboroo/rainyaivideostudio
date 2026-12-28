import {liveProviderCostUsd} from "./higgsfield-live-feed.ts";
import {needsMuseEstimate,museReference,seedClip,type RavsModel} from "./models.ts";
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
export async function quoteMuse(userId:string|null,model:RavsModel,input:Record<string,unknown>,token:unknown,
 estimate:(id:string,input:Record<string,unknown>)=>Promise<Record<string,unknown>>){
 if(!userId||!model.apiVerified||!needsMuseEstimate(model.modelId,input))throw new PricingUnavailableError("Нэвтэрч загвараа шалгана уу.");
 const videos=input.video_urls;
 const reference=museReference(model.modelId);
 if(reference&&(!Array.isArray(videos)||videos.length!==1||input.video_url!==undefined||input.audio_urls!==undefined))
  throw new PricingUnavailableError("Нэг баталгаажсан жишиг видео сонгоно уу.");
 const seconds=readClipProof(token,userId,reference&&Array.isArray(videos)?videos[0]:input.video_url);
 if(seconds===null||seconds<4||seconds>30)throw new PricingUnavailableError("Өөрийн 4–30 секундийн эх клипийг дахин бэлтгэнэ үү.");
 const live=liveProviderCostUsd(model.modelId,{...input,__verifiedClipSeconds:seconds});
 try {
  if(process.env.RAVS_PRICING_HOLD==="true")throw new Error();
  const {usd}=await estimate(model.modelId,input);
  if(typeof usd!=="string"||!/^\d+(?:\.\d+)?$/.test(usd)||!(Number(usd)>0))throw new Error();
  return {credits:creditsForUsd(Math.max(Number(usd),live??0)),verifiedSourceSeconds:seconds};
 }catch{throw new PricingUnavailableError("Muse-ийн үнийг баталгаажуулж чадсангүй. Кредит суутгаагүй.");}
}
