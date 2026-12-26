import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tsImport} from 'tsx/esm/api';
import {models,buildProviderInput} from '../lib/models.ts';
import {providerCostUsd,quoteApiCredits} from '../lib/api-pricing.ts';
import {modelFamilyName} from '../lib/model-families.ts';
const {quoteValidatedGeneration}=await tsImport('../lib/generation-credit-quote.ts',{parentURL:import.meta.url});
const {issueClipProof}=await tsImport('../lib/clip-proof.ts',{parentURL:import.meta.url});
const imageUrl='https://example.org/a.png',videoUrl='https://example.org/clip.mp4',prompt='Цастай тал';
for(const flash of [false,true]){
 const prefix='bytedance/seedance-2.6/'+(flash?'flash/':'');
 for(const mode of ['image-to-video','text-to-video','reference-to-video','video-edit','video-extend']){
  test(prefix+mode,()=>{
   const id=prefix+mode,m=models.find(x=>x.modelId===id);
   assert.ok(m?.apiVerified);
   assert.equal(modelFamilyName(m),'Seedance 2.6'+(flash?' Flash':''));
   const clip=mode.startsWith('video-');
   const build=(options={})=>buildProviderInput(m,{prompt,videoUrl:clip?videoUrl:'',imageUrl:clip?'':imageUrl,duration:7,...options});
   if(mode!=="text-to-video")assert.throws(()=>build({modelOptions:{video_urls:[videoUrl]}}));
   if(clip)assert.throws(()=>build({videoUrl:''}));
   if(mode==='reference-to-video'){
    assert.throws(()=>build({imageUrl:''}));
    assert.throws(()=>build({videoUrl}));
    assert.throws(()=>build({referenceUrls:Array(flash?10:30).fill(imageUrl)}));
   }
   if(mode==='image-to-video'){
    assert.equal(build({referenceUrls:[imageUrl]}).end_image_url,imageUrl);
    assert.throws(()=>build({imageUrl:''}));
   }
   if(mode!=='video-edit')for(const duration of [3,4.9,31])assert.throws(()=>build({duration}));
   if(flash)assert.throws(()=>build({resolution:'4k'}));
   for(const resolution of m.resolutions){
    const input=build({resolution,modelOptions:{__verifiedClipSeconds:1}});
    assert.equal(input.__verifiedClipSeconds,undefined);
    assert.equal(input.video_urls,undefined);
    if(clip){
     assert.throws(()=>quoteApiCredits(id,input));
     assert.equal(input.image_urls,undefined);
     assert.equal(input.duration,mode==='video-edit'?undefined:7);
    }
    const index=['720p','1080p','4k'].indexOf(resolution);
    const rate=(flash?[.12,.24]:clip?[.3264,.7858,1.2309]:[.2647,.6518,1.1052])[index];
    const rated=clip?{...input,__verifiedClipSeconds:4.12}:input;
    assert.equal(providerCostUsd(id,rated),rate*(mode==='video-edit'?5:7));
    assert.ok(quoteApiCredits(id,rated)>0);
   }
  });
 }
}
test('edit and extension require proof bound to owner, exact source and measured length',()=>{
 const old=process.env.SESSION_SECRET;
 process.env.SESSION_SECRET='test-only-clip-source-'.repeat(3);
 try{
  for(const m of models.filter(x=>/^bytedance\/seedance-2\.6\/(flash\/)?video-/.test(x.modelId))){
   const input=buildProviderInput(m,{videoUrl,prompt,duration:12});
   const token=issueClipProof('owner',videoUrl,6.15);
   for(const invalid of [null,issueClipProof('stranger',videoUrl,6),issueClipProof('owner',videoUrl+'2',6),issueClipProof('owner',videoUrl,3.99)])
    assert.throws(()=>quoteValidatedGeneration('owner',m,input,invalid));
   const cost=quoteValidatedGeneration('owner',m,input,token);
   assert.equal(cost.verifiedSourceSeconds,6.15);
   assert.equal(cost.credits,quoteApiCredits(m.modelId,{...input,__verifiedClipSeconds:6.15}));
   assert.equal(input.__verifiedClipSeconds,undefined);
  }
 }finally{if(old===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=old;}
});
