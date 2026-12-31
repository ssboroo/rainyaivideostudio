import {wanClip,wanReference} from "./models.ts";

// USD per input second and per output second, from the reference, edit and extend API references.
export function wanClipPrice(id:string,input:Record<string,unknown>,source:number){
 if((!wanClip(id)&&!wanReference(id))||!Number.isFinite(source)||source<(wanReference(id)?0:1)||source>45)
  throw new Error("Эх видеоны хугацааг баталгаажуулна уу.");
 const edit=id.endsWith("/video-edit");
 const output=edit?source:input.duration;
 if(typeof output!=="number"||(edit?input.duration!==-1:!Number.isInteger(output)||output<2||output>45))
  throw new Error("Гаралтын хугацаа буруу байна.");
 const prime=id.startsWith("alibaba/happy-wan-prime/");
 const r=input.resolution;
 if(input.dynamic_range!==undefined&&(r!=="4k"||!["sdr","hdr"].includes(String(input.dynamic_range))))
  throw new Error("Гэрэлтэлтийн хүрээг зөвхөн 4K үед сонгоно.");
 const rates=prime
  ?r==="480p"?[.0408,.068]:r==="720p"?[.084,.14]:r==="1080p"?[.168,.28]:r==="4k"?[.279,input.dynamic_range==="hdr"?.531:.459]:null
  :r==="480p"?[.05,.05]:r==="720p"?[.10,.10]:r==="1080p"?[.20,.20]:null;
 if(!rates)throw new Error("Нягтралын үнэ баталгаажаагүй.");
 return {output,usd:source*rates[0]+output*rates[1]};
}
