import test from 'node:test';
import assert from 'node:assert/strict';
import {curatedCreativeDemos as list,studioDemoHref,recentHiggsfieldIdeas} from '../lib/creative-demo-library.ts';
import {getModel,buildProviderInput} from '../lib/models.ts';
import {quoteApiCredits} from '../lib/api-pricing.ts';
test('every new idea has distinct playable media',()=>{
 assert.ok(list.length>=64);
 assert.equal(new Set(list.map(x=>x.videoUrl)).size,list.length);
 assert.equal(new Set(list.map(x=>x.id)).size,list.length);
 for(const idea of recentHiggsfieldIdeas)assert.ok(list.some(i=>i.id===idea.id),idea.id);
});
for(const item of list)test('template → studio: '+item.id,()=>{
 const q=new URL(studioDemoHref(item),'https://example.org').searchParams;
 assert.equal(q.get('template'),item.id);
 assert.equal(q.get('prompt'),item.prompt);
 assert.match(item.videoUrl,/^https:\/\/(cdn|static-public-media)\.higgsfield\.ai\/.+\.mp4$/);
 const model=getModel(q.get('model'));
 assert.ok(model?.apiVerified);
 assert.notEqual(model.kind,'image');
 const input=buildProviderInput(model,{prompt:item.prompt,aspectRatio:model.aspectRatios.includes(q.get('aspect'))?q.get('aspect'):model.aspectRatios[0],duration:Number(q.get('duration')),imageUrl:'https://example.org/user.jpg',videoUrl:model.supportsVideo?'https://example.org/user.mp4':''});
 assert.ok(!JSON.stringify(input).includes(item.videoUrl));
 if(!model.supportsVideo)assert.ok(quoteApiCredits(model.modelId,input)>0);
});
