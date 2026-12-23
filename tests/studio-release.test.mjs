import test from 'node:test';
import assert from 'node:assert/strict';
import {models,buildProviderInput} from '../lib/models.ts';
import {providerCostUsd,quoteApiCredits} from '../lib/api-pricing.ts';
const ids=["alibaba/happy-wan-prime/text-to-video","alibaba/happy-wan-prime/image-to-video","meta/muse-video-2.0/text-to-video","meta/muse-video-2.0/reference-to-video","kling-video/v4.5-preview/text-to-video","kling-video/v4.5-preview/image-to-video","meta/muse-image-2.0/text-to-image"];
for(const id of ids)test(id,()=>{
 const m=models.find(x=>x.modelId===id);
 assert.ok(m?.apiVerified);
 const build=(params={})=>buildProviderInput(m,{prompt:"City",imageUrl:"https://example.com/city.png",...params});
 assert.ok(quoteApiCredits(id,build())>0);
 if(m.kind==='video'){
  assert.throws(()=>build({duration:m.maxDuration+1}));
  assert.throws(()=>build({duration:m.minDuration-1}));
  assert.throws(()=>build({duration:4.5}));
 }
 if(!id.includes('/text-'))assert.throws(()=>build({imageUrl:undefined}));
 if(id.includes('prime')){
  assert.equal(providerCostUsd(id,build({resolution:'4k',modelOptions:{dynamic_range:'hdr'}})),5*.531);
  assert.equal(providerCostUsd(id,build({resolution:'4k'})),5*.459);
  assert.throws(()=>build({resolution:'4k',prompt:'a'.repeat(20001)}));
 }
 if(id.includes('preview')){
  assert.equal(providerCostUsd(id,build({resolution:'480p'})),10*.049);
  assert.equal(providerCostUsd(id,build()),10*.197);
  assert.throws(()=>providerCostUsd(id,{...build(),draft:true}));
 }
});
test('Muse promotion expires in UTC',t=>{
 const clock=t.mock.method(Date,'now',()=>Date.UTC(2027,0,1)-1);
 const video=()=>providerCostUsd(ids[2],{duration:10,resolution:'720p'});
 const image=()=>providerCostUsd(ids[6],{resolution:'2k'});
 assert.equal(video(),.4);assert.equal(image(),.01);
 clock.mock.mockImplementation(()=>Date.UTC(2027,0,1));
 assert.equal(video(),.8);assert.equal(image(),.02);
});
