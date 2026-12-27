import {requireUser} from "@/lib/http";
import {boundedBody} from "@/lib/mcp-oauth";
import {finalizeUserDraft,GenerationServiceError} from "@/lib/generation-service";
const headers={"Cache-Control":"no-store"};
export async function POST(request:Request){
 const user=await requireUser();
 if(!user)return Response.json({error:"Нэвтэрнэ үү."},{status:401,headers});
 const invalid=()=>Response.json({error:"Нооргийн хүсэлт буруу байна."},{status:400,headers});
 let body;
 try{body=JSON.parse(await boundedBody(request,2048));}catch{return invalid();}
 if(!body||typeof body.generationId!=="string"||!body.generationId||body.generationId.length>128)return invalid();
 const confirm=body.action==="confirm";
 if(confirm?Object.keys(body).length!==3||!Number.isSafeInteger(body.maxCredits)||body.maxCredits<=0:
   body.action!=="quote"||Object.keys(body).length!==2)return invalid();
 try{
  return Response.json(await finalizeUserDraft(user.id,body.generationId,confirm?body.maxCredits:undefined),{headers});
 }catch(error){
  if(error instanceof GenerationServiceError)return Response.json({error:error.message},{status:error.status,headers});
  return Response.json({error:"Үйлчилгээ түр боломжгүй. Бүтээлийн түүхээ шалгана уу."},{status:503,headers});
 }
}
