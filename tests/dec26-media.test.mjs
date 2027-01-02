import {test} from 'node:test';
import assert from 'node:assert/strict';
import {models,buildProviderInput} from '../lib/models.ts';
import {providerCostUsd,quoteApiCredits} from '../lib/api-pricing.ts';
import {modelMode} from '../lib/model-guides.ts';
import {modelFamilyName} from '../lib/model-families.ts';
const model=id=>models.find(m=>m.modelId===id);
const imageUrl='https://example.org/start.png',last='https://example.org/end.png';
const prompt='Өнгийг шинэчилж хэлбэрийг хадгал';
for(const [id,n] of [['meta/muse-image-2.0/edit',10],['meta/muse-video-2.0/reference-to-video',20],['alibaba/happy-wan-prime/reference-to-video',50]]){
 test(id+' validates the whole ordered set before charging',()=>{
  const m=model(id),build=raw=>buildProviderInput(m,{prompt,...raw});
  assert.equal(m.maxReferences,n);
  const referenceUrls=Array.from({length:n-1},(_,i)=>'https://example.org/'+i+'.png');
  const input=build({imageUrl,referenceUrls});
  assert.deepEqual(input.image_urls,[imageUrl,...referenceUrls]);
  assert.ok(quoteApiCredits(id,input)>0);
  for(const raw of [{},{imageUrl,referenceUrls:[...referenceUrls,last]},{imageUrl,referenceUrls:['invalid']},{imageUrl,videoUrl:last},{imageUrl,modelOptions:{audio_urls:[last]}},{imageUrl:'https://user@example.org/x'}])assert.throws(()=>build(raw));
  assert.throws(()=>providerCostUsd(id,{...input,video_urls:[last]}));
  assert.throws(()=>providerCostUsd(id,{...input,image_urls:[]}));
 });
}
test('Muse edit is one image and uses dated per-image rates',t=>{
 const m=model('meta/muse-image-2.0/edit');
 assert.equal(m.kind,'image');assert.equal(modelMode(m),'Зураг засварлах');
 assert.equal(modelFamilyName(m),'Muse Image 2.0');
 const clock=t.mock.method(Date,'now',()=>Date.UTC(2026,11,26));
 const input=buildProviderInput(m,{prompt,imageUrl,referenceUrls:[last],aspectRatio:'4:5'});
 assert.equal(input.resolution,'2k');assert.equal(input.aspect_ratio,'4:5');
 assert.equal(providerCostUsd(m.modelId,input),.01);
 clock.mock.mockImplementation(()=>Date.UTC(2027,0,1));
 assert.equal(providerCostUsd(m.modelId,input),.02);
 assert.throws(()=>buildProviderInput(m,{imageUrl,prompt:' '}));
 assert.throws(()=>buildProviderInput(m,{imageUrl,prompt,resolution:'4k'}));
});
test('Happy Wan Prime references do not add video seconds',()=>{
 const m=model('alibaba/happy-wan-prime/reference-to-video');
 for(const [resolution,rate] of [['480p',.068],['720p',.14],['1080p',.28],['4k',.531]]){
  const input=buildProviderInput(m,{prompt,imageUrl,resolution,duration:45,modelOptions:{dynamic_range:'hdr'}});
  assert.equal(providerCostUsd(m.modelId,input),45*rate);
  assert.equal(input.dynamic_range,resolution==='4k'?'hdr':undefined);
 }
});
test('Kling last frame is optional, not an unchecked model option',()=>{
 const m=model('kling-video/v4.5-preview/image-to-video');
 const input=buildProviderInput(m,{imageUrl,referenceUrls:[last],resolution:'480p'});
 assert.equal(input.image_url,imageUrl);assert.equal(input.end_image_url,last);
 assert.equal(input.draft,true);assert.equal(providerCostUsd(m.modelId,input),10*.049);
 assert.equal(buildProviderInput(m,{imageUrl,modelOptions:{end_image_url:last}}).end_image_url,undefined);
 assert.throws(()=>buildProviderInput(m,{referenceUrls:[last]}));
 assert.throws(()=>buildProviderInput(m,{imageUrl,referenceUrls:[last,last]}));
 const text=model('kling-video/v4.5-preview/text-to-video');
 assert.equal(buildProviderInput(text,{prompt,aspectRatio:'9:16'}).aspect_ratio,'9:16');
 assert.throws(()=>buildProviderInput(text,{prompt,aspectRatio:'2:3'}));
});
test('no generic price or free-form draft route',()=>{
 for(const id of ['meta/muse-video-2.0/edit','meta/muse-video-2.0/extend','kling-video/v4.5-preview/finalize-draft']){
  if(id.endsWith("finalize-draft"))assert.ok(!model(id)?.apiVerified);
  assert.throws(()=>quoteApiCredits(id,{duration:10,resolution:'720p'}));
 }
});
for(const mode of ['edit','extend'])test('Muse clip '+mode,()=>{
 const m=model('meta/muse-video-2.0/'+mode);
 const raw={prompt,videoUrl:'https://example.org/movie.mp4',duration:4,aspectRatio:'9:16'};
 const input=buildProviderInput(m,raw);
 assert.equal(m.kind,'workflow');assert.equal(m.maxReferences,20);
 assert.equal(input.video_url,raw.videoUrl);
 assert.equal(input.aspect_ratio,mode==='extend'?undefined:'9:16');
 assert.equal(input.image_urls,undefined);
 assert.equal(buildProviderInput(m,{...raw,referenceUrls:Array(20).fill(imageUrl)}).image_urls.length,20);
 for(const bad of [{duration:3},{duration:31},{resolution:'1080p'},{videoUrl:''},{audioUrl:last},{imageUrl,referenceUrls:Array(20).fill(last)}])
  assert.throws(()=>buildProviderInput(m,{...raw,...bad}));
});
test('Muse video reference supports video alone or alongside 20 ordered images, never static pricing',()=>{
 const m=model('meta/muse-video-2.0/reference-to-video');
 const raw={prompt,videoUrl:'https://example.org/clip.mp4',clipToken:'checked-server-side'};
 const video=buildProviderInput(m,raw);
 assert.deepEqual(video.video_urls,[raw.videoUrl]);
 assert.equal(video.image_urls,undefined);
 const referenceUrls=Array.from({length:20},(_,i)=>'https://example.org/'+i+'.png');
 const mixed=buildProviderInput(m,{...raw,referenceUrls});
 assert.deepEqual(mixed.image_urls,referenceUrls);
 assert.deepEqual(mixed.video_urls,[raw.videoUrl]);
 assert.throws(()=>quoteApiCredits(m.modelId,mixed));
 assert.throws(()=>quoteApiCredits(m.modelId,video));
 const images=buildProviderInput(m,{prompt,referenceUrls});
 assert.equal(images.video_urls,undefined);
 assert.ok(quoteApiCredits(m.modelId,images)>0);
 for(const bad of [{imageUrl},{videoUrl:'http://example.org/clip.mp4'},{videoUrls:[raw.videoUrl]},
  {audioUrl:last},{modelOptions:{video_urls:[last]}},{clipToken:''}])
  assert.throws(()=>buildProviderInput(m,{...raw,referenceUrls,...bad}));
});

test('Muse preserves five video references and twenty images without exposing proofs',()=>{
 const m=model('meta/muse-video-2.0/reference-to-video');
 const videoUrls=Array.from({length:5},(_,i)=>'https://example.org/'+i+'.mp4');
 const referenceUrls=Array.from({length:20},(_,i)=>'https://example.org/'+i+'.jpg');
 const raw={prompt,referenceUrls,videoUrls,clipToken:videoUrls.map((_,i)=>'proof-'+i)};
 const input=buildProviderInput(m,raw);
 assert.deepEqual(input.video_urls,videoUrls);
 assert.deepEqual(input.image_urls,referenceUrls);
 assert.equal(input.clipToken,undefined);
 assert.throws(()=>quoteApiCredits(m.modelId,input));
 for(const bad of [{videoUrls:[]},{clipToken:'one'},{clipToken:raw.clipToken.slice(1)},
  {videoUrl:videoUrls[0]},{videoUrls:[...videoUrls,'https://example.org/6.mp4'],clipToken:[...raw.clipToken,'proof']},
  {videoUrls:videoUrls.with(0,videoUrls[1])},{videoUrls:videoUrls.with(0,'http://example.org/a.mp4')},
  {videoUrls:videoUrls.with(0,'https://u:p@example.org/a.mp4')},{modelOptions:{video_urls:videoUrls}}])
  assert.throws(()=>buildProviderInput(m,{...raw,...bad}));
 for(const mode of ['edit','extend'])assert.throws(()=>buildProviderInput(model('meta/muse-video-2.0/'+mode),raw));
});

test('MAGI-2 requires the first frame or a bounded image guide set',()=>{
 const frame=model('sand/magi-2/image-to-video'),refs=model('sand/magi-2/reference-to-video');
 const raw={imageUrl,referenceUrls:[last],generateAudio:false,modelOptions:{seed:0}};
 const pair=buildProviderInput(frame,raw);
 assert.equal(pair.end_image_url,last);assert.equal(pair.seed,0);
 assert.equal(pair.generate_audio,false);assert.equal(pair.duration,5);assert.equal(pair.prompt,undefined);
 assert.equal(modelFamilyName(frame),'MAGI-2');assert.equal(modelFamilyName(refs),'MAGI-2');
 assert.throws(()=>buildProviderInput(frame,{referenceUrls:[last]}));
 assert.throws(()=>buildProviderInput(frame,{imageUrl,referenceUrls:[last,last]}));
 assert.equal(buildProviderInput(refs,{referenceUrls:Array(10).fill(last)}).image_urls.length,10);
 assert.throws(()=>buildProviderInput(refs,{referenceUrls:Array(11).fill(last)}));
 for(const m of [frame,refs]){
  assert.throws(()=>quoteApiCredits(m.modelId,buildProviderInput(m,raw)));
  assert.throws(()=>buildProviderInput(m,{}));
  for(const bad of [{duration:31},{duration:3},{modelOptions:{seed:4294967296}},{resolution:'720p'},
    {videoUrl:last},{audioUrl:last},{imageUrl:'http://example.org/a.png'},{modelOptions:{end_image_url:last}}])
   assert.throws(()=>buildProviderInput(m,{...raw,...bad}));
 }
 const text=model('sand/magi-2/text-to-video');
 assert.equal(buildProviderInput(text,{prompt:'a'.repeat(15000),modelOptions:{seed:4294967295}}).seed,4294967295);
 assert.throws(()=>buildProviderInput(text,{prompt:'a'.repeat(15001)}));
});

test('Muse Extend keeps its source separate from up to five ordered references',()=>{
 const m=model('meta/muse-video-2.0/extend');
 const videoUrl='https://cdn.example.org/source.mp4';
 const videoUrls=Array.from({length:5},(_,i)=>'https://cdn.example.org/'+i+'.mp4');
 const clipToken=Array(6).fill('proof');
 const raw={prompt,videoUrl,videoUrls,clipToken,imageUrl};
 const out=buildProviderInput(m,raw);
 assert.equal(out.video_url,videoUrl);
 assert.deepEqual(out.video_urls,videoUrls);
 assert.deepEqual(out.image_urls,[imageUrl]);
 assert.equal(out.clipToken,undefined);
 assert.equal(buildProviderInput(m,{prompt,videoUrl}).video_urls,undefined);
 for(const bad of [{videoUrl:''},{videoUrl:'http://example.org/source.mp4'},
  {videoUrls:videoUrls.with(2,videoUrl)},{videoUrls:videoUrls.with(2,videoUrls[0])},
  {videoUrls:[...videoUrls,last],clipToken:[...clipToken,'proof']},
  {clipToken:clipToken.slice(1)},{modelOptions:{video_urls:videoUrls}},{audioUrls:[last]}])
   assert.throws(()=>buildProviderInput(m,{...raw,...bad}));
 assert.throws(()=>buildProviderInput(model('meta/muse-video-2.0/edit'),raw));
});
