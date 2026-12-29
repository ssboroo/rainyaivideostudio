import { NextResponse } from "next/server";
import { requireUser,jsonError } from "@/lib/http";
import { createSignedUpload } from "@/lib/higgsfield";
import { issueImageProof } from "@/lib/image-upload-proof";
const allowed=new Set(["image/png","image/jpeg","image/webp","video/mp4","audio/wav","audio/x-wav","image/gif"]);
export async function POST(req:Request){
 const user=await requireUser();
 if(!user)return jsonError("Нэвтэрнэ үү.",401);
 try{
  const b=await req.json();
  const type=String(b.contentType||"");
  if(!allowed.has(type))return jsonError("Дэмжигдээгүй файл төрөл.");
  const upload=await createSignedUpload(type);
  if(b.imageProof===true&&["image/png","image/jpeg","image/webp"].includes(type)&&typeof upload.public_url==="string")
   return NextResponse.json({...upload,imageProof:issueImageProof(user.id,upload.public_url)},{headers:{"Cache-Control":"no-store"}});
  return NextResponse.json(upload);
 }catch{return jsonError("Файл байршуулах холбоос үүсгэж чадсангүй.",502);}
}
