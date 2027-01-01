import {ensureLiveHiggsfieldTariffs,liveCatalogStatus} from "@/lib/higgsfield-live-feed";
import {quoteRefreshMs} from "@/lib/quote-window";
import {NextResponse} from "next/server";
import {estimateWanClip,estimateMagi,estimateMuse} from "@/lib/higgsfield";
import {needsWanEstimate,magiEstimate,needsMuseEstimate,getModel,buildProviderInput} from "@/lib/models";
import {quoteWanClip,quoteMagi,quoteMuse,quoteValidatedGeneration} from "@/lib/generation-credit-quote";
import {requireUser} from "@/lib/http";
import {boundedBody} from "@/lib/mcp-oauth";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store"};
/** Informational quote only. Never reserves credits or submits a provider job. */
export async function POST(request:Request){
 let raw:Record<string,unknown>;
 try {
  const content=await boundedBody(request,65536);
  const parsed=JSON.parse(content);
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))
   return NextResponse.json({error:"Үнийн тохиргоо буруу байна."},{status:400,headers});
  raw=parsed as Record<string,unknown>;
 }catch{return NextResponse.json({error:"Үнийн хүсэлт буруу байна."},{status:400,headers});}
 const model=getModel(typeof raw.modelSlug==="string"?raw.modelSlug:"");
 if(!model)return NextResponse.json({error:"Сонгосон загвар олдсонгүй."},{status:404,headers});
 try{
  const input=buildProviderInput(model,raw);
  const user=await requireUser();
  await ensureLiveHiggsfieldTariffs();
  const refreshAfterMs=quoteRefreshMs(model.modelId,Date.now());
  const quote=needsWanEstimate(model.modelId,input)
   ?await quoteWanClip(user?.id||null,model,input,raw,estimateWanClip)
   :magiEstimate(model.modelId,raw.accountQuote)
   ?await quoteMagi(user?.id||null,model,input,raw,estimateMagi)
   :needsMuseEstimate(model.modelId,input)?await quoteMuse(user?.id||null,model,input,raw.clipToken,estimateMuse):quoteValidatedGeneration(user?.id||null,model,input,raw.clipToken);
  return NextResponse.json({
   refreshAfterMs,modelSlug:model.slug,credits:quote.credits,pricingStatus:"confirmed",catalogRevision:liveCatalogStatus().revision,
   resolution:input.resolution||null,durationSeconds:input.duration===-1?quote.verifiedSourceSeconds:input.duration??quote.verifiedSourceSeconds??null,
   sourceSeconds:quote.verifiedSourceSeconds??null,
   billableSeconds:"billableSeconds" in quote?quote.billableSeconds:undefined,
   disclaimer:"Энэ нь одоогийн API-т суурилсан үнийн тооцоо. Үүсгэх товч дарахад сервер дахин шалгаж, зөвшөөрсөн кредитээс хэтрүүлэхгүй.",
  },{headers});
 }catch(error){
  const message=error instanceof Error?error.message:"Үнийн тооцоолол боломжгүй байна.";
  return NextResponse.json({error:message,pricingStatus:"unavailable"},{status:422,headers});
 }
}
