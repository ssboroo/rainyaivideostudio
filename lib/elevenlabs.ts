// Server-only API adapter. No caller-controlled URLs or credentials.
import {audioModels} from "./elevenlabs-models.ts";
export {audioModels} from "./elevenlabs-models.ts";
export function audioRequest(raw:Record<string,unknown>){
 const mode=raw.mode;
 if(mode!=="speech"&&mode!=="sfx"&&mode!=="music")throw Error("Аудио төрлөө сонгоно уу.");
 const model=raw.model;
 if(!audioModels[mode].some(m=>m.id===model))throw Error("Загвар буруу байна.");
 const text=typeof raw.text==="string"?raw.text.trim():"";
 if(!text||text.length>(mode==="speech"?2000:1000))throw Error("Текстийн уртыг шалгана уу.");
 if(mode==="speech"){
  const voice=raw.voice;
  if(typeof voice!=="string"||! /^[A-Za-z0-9_-]{1,100}$/.test(voice))throw Error("Дуу хоолой сонгоно уу.");
  return {path:"/v1/text-to-speech/"+encodeURIComponent(voice),body:{text,model_id:model}};
 }
 const duration=raw.duration;
 if(typeof duration!=="number"||!Number.isInteger(duration)||duration< (mode==="music"?3:1)||duration>(mode==="music"?60:30))throw Error("Хугацаа буруу байна.");
 if(mode==="music")return {path:"/v1/music",body:{prompt:text,model_id:model,music_length_ms:duration*1000,force_instrumental:raw.instrumental===true}};
 return {path:"/v1/sound-generation",body:{text,model_id:model,duration_seconds:duration,loop:raw.loop===true}};
}
export function elevenReady(){return process.env.ELEVENLABS_AUDIO_ENABLED==="true"&&!!process.env.ELEVENLABS_API_KEY?.trim();}
export async function elevenFetch(path:string, body?:Record<string,unknown>, fetcher:typeof fetch=fetch){
 if(!elevenReady())throw Error("ElevenLabs холболт идэвхгүй байна.");
 return fetcher("https://api.elevenlabs.io"+path,{
  method:body?"POST":"GET",headers:{"xi-api-key":process.env.ELEVENLABS_API_KEY!.trim(),...(body?{"Content-Type":"application/json","Accept":"audio/mpeg"}:{"Accept":"application/json"})},
  body:body?JSON.stringify(body):undefined,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(120000)
 });
}
