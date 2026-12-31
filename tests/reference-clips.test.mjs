import {test} from 'node:test';
import assert from 'node:assert/strict';
import {models,buildProviderInput,referenceLimits,needsWanEstimate} from '../lib/models.ts';
import {quoteApiCredits} from '../lib/api-pricing.ts';
import {wanClipPrice} from '../lib/wan-clip-price.ts';

const imageUrl='https://example.org/a.jpg';
for(const [family,count,min,total,images] of [
 ['alibaba/happy-wan',10,1,45,50],['alibaba/happy-wan-prime',10,1,45,50],
 ['sand/magi-2',5,2,30,10],['meta/muse-video-2.0',5,4,30,20]
])test(family+' reference limits, order and price isolation',()=>{
 const id=family+'/reference-to-video',model=models.find(m=>m.modelId===id);
 assert.deepEqual(referenceLimits(id),{count,min,total});
 assert.equal(model.maxReferences,images);
 assert.ok(model.supportsVideo&&model.apiVerified);
 const videoUrls=Array.from({length:count},(_,i)=>'https://example.org/'+i+'.mp4');
 const clipToken=videoUrls.map((_,i)=>'server-proof-'+i);
 const raw={prompt:'Follow the camera',videoUrls,clipToken};
 const build=overrides=>buildProviderInput(model,{...raw,...overrides});
 const video=build({});
 assert.deepEqual(video.video_urls,videoUrls);
 assert.equal(video.image_urls,undefined);
 assert.equal(video.clipToken,undefined);
 const referenceUrls=Array.from({length:images},(_,i)=>'https://example.org/'+i+'.png');
 const mixed=build({referenceUrls});
 assert.deepEqual(mixed.image_urls,referenceUrls);
 assert.deepEqual(mixed.video_urls,videoUrls);
 assert.throws(()=>quoteApiCredits(id,mixed));
 for(const bad of [{videoUrls:[...videoUrls,'https://example.org/last.mp4'],clipToken:[...clipToken,'extra']},
  {videoUrl:videoUrls[0]},{videoUrls:videoUrls.with(1,videoUrls[0])},{clipToken:clipToken.slice(1)},
  {videoUrls:videoUrls.with(1,'http://example.org/a.mp4')},{referenceUrls,imageUrl},{audioUrls:['x']}])
  assert.throws(()=>build(bad));
 assert.throws(()=>buildProviderInput(model,{prompt:'missing media'}));
 if(family.startsWith('alibaba')){
  const still=buildProviderInput(model,{prompt:'sky',imageUrl});
  assert.equal(still.video_urls,undefined);
  assert.equal(needsWanEstimate(id,mixed),true);
  assert.equal(needsWanEstimate(id,still),family==='alibaba/happy-wan');
  if(family.endsWith('prime')){
   const hdr=build({resolution:'4k',duration:20,modelOptions:{dynamic_range:'hdr'}});
   assert.equal(wanClipPrice(id,hdr,45).usd,45*.279+20*.531);
   assert.ok(quoteApiCredits(id,still)>0);
  }else{
   assert.equal(wanClipPrice(id,still,0).usd,5*.2);
   assert.throws(()=>quoteApiCredits(id,still));
   assert.throws(()=>build({resolution:'4k'}));
  }
 }
});
