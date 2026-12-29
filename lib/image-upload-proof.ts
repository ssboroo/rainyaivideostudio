import {createHmac,timingSafeEqual} from "node:crypto";
import {env} from "./env";

// Proves allocation of this image upload to this session's user, not file contents.
function signature(userId:string,url:string,expires:number) {
 return createHmac("sha256",env.sessionSecret())
  .update(JSON.stringify(["ravs-image-upload-v1",userId,new URL(url).href,expires])).digest("base64url");
}
export function issueImageProof(userId:string,url:string){
 if(!userId||!url.startsWith("https://"))throw new Error("Зургийн холбоос буруу байна.");
 const expires=Date.now()+86400000;
 return expires+"."+signature(userId,url,expires);
}
export function ownsImageUpload(userId:string,url:unknown,proof:unknown){
 if(typeof url!=="string"||!url.startsWith("https://")||typeof proof!=="string"||!/^\d{13}\.[\w-]{43}$/.test(proof))return false;
 const [stamp,mac]=proof.split(".");
 if(Number(stamp)<=Date.now())return false;
 try{return timingSafeEqual(Buffer.from(signature(userId,url,Number(stamp))),Buffer.from(mac));}
 catch{return false;}
}
