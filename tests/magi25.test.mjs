import {test} from 'node:test';
import assert from 'node:assert/strict';
import {models,magi25,magiEstimate,buildProviderInput} from '../lib/models.ts';
import {quoteApiCredits} from '../lib/api-pricing.ts';
import {modelMode} from '../lib/model-guides.ts';
import {modelFamilyName} from '../lib/model-families.ts';
const byMode=mode=>models.find(m=>m.modelId==='sand/magi-2.5/'+mode);
const imageUrl='https://cdn.example.org/first.jpg',last='https://cdn.example.org/last.jpg';
const prompt='Нар жаргаж байна';
const clips=n=>({videoUrls:Array.from({length:n},(_,i)=>'https://cdn.example.org/'+i+'.mp4'),clipToken:Array.from({length:n},(_,i)=>'proof-'+i)});
test('all five MAGI-2.5 workflows use account pricing, distinct from legacy MAGI',()=>{
 const all=models.filter(m=>magi25(m.modelId));assert.equal(all.length,5);
 for(const m of all){
  assert.equal(modelFamilyName(m),'MAGI-2.5');assert.equal(magiEstimate(m.modelId,false),true);
  assert.throws(()=>quoteApiCredits(m.modelId,{duration:5,resolution:'1080p'}));
 }
 assert.equal(magiEstimate('sand/magi-2/text-to-video',false),false);
 assert.equal(magi25('sand/magi-2.5/unknown'),false);
});
test('MAGI-2.5 text and frames support adaptive aspect, 20k prompt and optional last frame',()=>{
 const text=byMode('text-to-video'),frame=byMode('image-to-video');
 const input=buildProviderInput(text,{prompt:'x'.repeat(20000),aspectRatio:'adaptive',duration:30,generateAudio:false,modelOptions:{seed:0}});
 assert.equal(input.aspect_ratio,'adaptive');assert.equal(input.seed,0);assert.equal(input.generate_audio,false);
 for(const bad of [{prompt:' '},{prompt:'x'.repeat(20001)},{duration:31},{duration:3},{resolution:'720p'},{modelOptions:{seed:-1}},{imageUrl}])
  assert.throws(()=>buildProviderInput(text,{prompt,...bad}));
 assert.equal(buildProviderInput(frame,{imageUrl,referenceUrls:[last]}).end_image_url,last);
 assert.throws(()=>buildProviderInput(frame,{referenceUrls:[last]}));
 assert.throws(()=>buildProviderInput(frame,{imageUrl,referenceUrls:[last,last]}));
});
test('MAGI-2.5 references accept 50 images and ten clips in stable order',()=>{
 const m=byMode('reference-to-video');
 const referenceUrls=Array.from({length:50},(_,i)=>'https://cdn.example.org/'+i+'.png');
 const raw={referenceUrls,...clips(10)};
 const result=buildProviderInput(m,raw);
 assert.deepEqual(result.video_urls,raw.videoUrls);assert.deepEqual(result.image_urls,referenceUrls);
 assert.equal(result.clipToken,undefined);assert.equal(result.prompt,undefined);
 for(const bad of [{prompt},{...raw,imageUrl},{...clips(11)},{imageUrl,modelOptions:{audio_urls:[last]}}])
  assert.throws(()=>buildProviderInput(m,bad));
});
test('MAGI-2.5 edit uses exactly one video, inferred duration and framing',()=>{
 const m=byMode('video-edit'),raw={prompt,...clips(1)};
 const result=buildProviderInput(m,raw);
 assert.deepEqual(result.video_urls,raw.videoUrls);
 assert.equal(result.duration,undefined);assert.equal(result.aspect_ratio,undefined);
 assert.equal(result.image_urls,undefined);
 for(const bad of [{duration:4},{aspectRatio:'16:9'},{...clips(2)},{prompt:' '}])assert.throws(()=>buildProviderInput(m,{...raw,...bad}));
 assert.throws(()=>buildProviderInput(m,{prompt,imageUrl}));
});
test('MAGI-2.5 extension preserves source first and requires an explicit direction',()=>{
 const m=byMode('video-extension'),raw={prompt,...clips(10)};
 assert.equal(modelMode(m),'Видео үргэлжлүүлэх');
 for(const extension_mode of ['backward','forward']){
  const result=buildProviderInput(m,{...raw,modelOptions:{extension_mode}});
  assert.equal(result.extension_mode,extension_mode);assert.deepEqual(result.video_urls,raw.videoUrls);
  assert.equal(result.duration,5);assert.equal(result.aspect_ratio,undefined);
 }
 assert.throws(()=>buildProviderInput(m,raw));
 assert.throws(()=>buildProviderInput(m,{...raw,modelOptions:{extension_mode:'other'}}));
 assert.throws(()=>buildProviderInput(m,{prompt,imageUrl,modelOptions:{extension_mode:'forward'}}));
});
