import test from 'node:test';
import assert from 'node:assert/strict';
import {models,buildProviderInput} from '../lib/models.ts';
import {providerCostUsd,quoteApiCredits} from '../lib/api-pricing.ts';
import {audioRequest,elevenFetch} from '../lib/elevenlabs.ts';
for(const [id,rate] of [
 ['alibaba/happy-wan/text-to-video',.20],['alibaba/happy-wan/image-to-video',.20],
 ['minimax/h3-highspeed/text-to-video',.06],['minimax/h3-highspeed/image-to-video',.06],
 ['sand/magi-2/text-to-video',.08],['kling-video/v4.0/text-to-video',.1879],['kling-video/v4.0-flash/text-to-video',.094]
])test(id,()=>{
 const m=models.find(x=>x.modelId===id);
 assert.ok(m?.apiVerified);
 const input=buildProviderInput(m,{prompt:'Cinematic scene',duration:5,imageUrl:'https://example.com/frame.png'});
 assert.equal(providerCostUsd(id,input),5*rate);
 assert.ok(quoteApiCredits(id,input)>0);
 assert.throws(()=>buildProviderInput(m,{prompt:'Scene',duration:46}));
 if(id.includes('image-to-video'))assert.throws(()=>buildProviderInput(m,{prompt:'Scene'}));
});
test('ElevenLabs model and mode validation',()=>{
 assert.deepEqual(audioRequest({mode:'speech',model:'eleven_v4',voice:'test123',text:'hello'}),{path:'/v1/text-to-speech/test123',body:{text:'hello',model_id:'eleven_v4'}});
 assert.equal(audioRequest({mode:'music',model:'music_v2_5',text:'piano',duration:15,instrumental:true}).body.music_length_ms,15000);
 assert.equal(audioRequest({mode:'sfx',model:'eleven_text_to_sound_v3',text:'rain',duration:5,loop:true}).body.loop,true);
 assert.throws(()=>audioRequest({mode:'speech',model:'eleven_v4',voice:'../secret',text:'hello'}));
 assert.throws(()=>audioRequest({mode:'music',model:'eleven_v4',text:'hi',duration:10}));
 assert.throws(()=>audioRequest({mode:'sfx',model:'eleven_text_to_sound_v3',text:'hi',duration:31}));
});
test('ElevenLabs calls fixed origin with key kept in request header',async()=>{
 process.env.ELEVENLABS_AUDIO_ENABLED='true';process.env.ELEVENLABS_API_KEY='test-key';
 try{
  await elevenFetch('/v1/music',{prompt:'music'},async(url,init)=>{
   assert.equal(url,'https://api.elevenlabs.io/v1/music');assert.equal(init.headers['xi-api-key'],'test-key');assert.equal(init.redirect,'error');
   return new Response('audio',{headers:{'Content-Type':'audio/mpeg'}});
  });
 }finally{delete process.env.ELEVENLABS_AUDIO_ENABLED;delete process.env.ELEVENLABS_API_KEY;}
});
