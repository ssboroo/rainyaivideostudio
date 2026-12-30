import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wanClip,models,buildProviderInput} from '../lib/models.ts';
import {wanClipPrice} from '../lib/wan-clip-price.ts';
import {quoteApiCredits} from '../lib/api-pricing.ts';
import {validClipWindow} from '../lib/clip-media.ts';
const videoUrl='https://cdn.example.org/source.mp4',imageUrl='https://cdn.example.org/a.jpg';
const clips=models.filter(m=>wanClip(m.modelId));
test('the 45 second source limit is opt-in',()=>{
 assert.equal(clips.length,4);
 assert.equal(validClipWindow(7,52,45),true);
 assert.equal(validClipWindow(7,52),false);
 assert.equal(validClipWindow(7,52.01,45),false);
});
for(const m of clips)test(m.modelId+' keeps measured time separate from generated time',()=>{
 const edit=m.modelId.endsWith('/video-edit'),prime=m.modelId.includes('-prime');
 const raw={videoUrl,prompt:'Keep the framing',resolution:'720p'};
 const build=opts=>buildProviderInput(m,{...raw,...opts});
 const input=build({generateAudio:false});
 assert.equal(input.generate_audio,false);
 assert.equal(input.aspect_ratio,undefined);
 assert.equal(input.image_urls,undefined);
 assert.equal(input.duration,edit?-1:5);
 assert.throws(()=>quoteApiCredits(m.modelId,input));
 assert.throws(()=>build({videoUrl:''}));
 assert.throws(()=>build({prompt:''}));
 assert.throws(()=>build({audioUrl:videoUrl}));
 assert.throws(()=>build({duration:edit?1:46}));
 assert.throws(()=>build({duration:edit?3:1}));
 const {usd,output}=wanClipPrice(m.modelId,input,2.5);
 assert.equal(output,edit?2.5:5);
 assert.equal(usd,2.5*(prime?.084:.10)+output*(prime?.14:.10));
 assert.throws(()=>wanClipPrice(m.modelId,input,45.01));
 if(edit){
  assert.equal(build({referenceUrls:Array(50).fill(imageUrl)}).image_urls.length,50);
  assert.throws(()=>build({referenceUrls:Array(51).fill(imageUrl)}));
 }else{
  assert.throws(()=>build({imageUrl}));
  assert.equal(build({duration:45}).duration,45);
 }
 if(prime){
  for(const [range,rate] of [['sdr',.459],['hdr',.531]]){
   const four=build({resolution:'4k',modelOptions:{dynamic_range:range}});
   assert.equal(wanClipPrice(m.modelId,four,10).usd,10*.279+(edit?10:5)*rate);
  }
  assert.throws(()=>build({resolution:'4k',prompt:'a'.repeat(20001)}));
  assert.equal(build({modelOptions:{dynamic_range:'hdr'}}).dynamic_range,undefined);
 }else assert.throws(()=>build({resolution:'4k'}));
});
