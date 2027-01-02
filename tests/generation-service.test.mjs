import test from 'node:test';
import assert from 'node:assert/strict';
import { tsImport } from 'tsx/esm/api';
const { createGenerationService, publicGeneration } = await tsImport('../lib/generation-service.ts', {parentURL:import.meta.url});
const input = { modelSlug: 'seedance-2-5', prompt: 'A cinematic scene at sunset', duration: 5, resolution: '720p', aspectRatio: '16:9' };
function fixture() {
 const rows = []; const calls = { submits: 0, reserves: 0, refunds: 0 }; let credits = 10000;
 const db = { user: { findUnique: async()=>({id:'user-a',name:'User',credits}) }, generation: {
  findFirst: async({where})=>rows.find(row=>Object.entries(where).every(([key,value])=>row[key]===value))??null,
  updateMany:async({where,data})=>{const row=rows.find(row=>row.id===where.id&&row.userId===where.userId&&!where.status.notIn.includes(row.status));if(!row)return{count:0};Object.assign(row,data);return{count:1};},
  count: async()=>0, findMany:async({where})=>rows.filter(row=>row.userId===where.userId),
  update:async({where,data})=>{const row=rows.find(row=>row.id===where.id);Object.assign(row,data);return row;}
 }};
 const deps = { db, expireUserCredits:async()=>{}, env: { higgsfieldCredentials:()=> 'test-id:test-secret', generationRateLimit:()=>6 },
 reserveCredits:async(userId,cost,data)=>{calls.reserves++;credits-=cost;const row={...data,id:'g-'+rows.length,userId,createdAt:new Date(),completedAt:null,refunded:false,output:null};rows.push(row);return row;},
 refundGeneration:async(id)=>{calls.refunds++;const row=rows.find(row=>row.id===id);if(!row.refunded){credits+=row.costCredits;row.refunded=true;}return row;},
 markTerminalAndRefund:async(id,status,output)=>{const row=rows.find(row=>row.id===id);Object.assign(row,{status,output,completedAt:new Date()});if(status!=='COMPLETED')await deps.refundGeneration(id);return row;},
 submitGeneration:async()=>{calls.submits++;return {request_id:'provider-1',status_url:'https://api.higgsfield.ai/private-status'};},
 getGenerationStatus:async()=>({status:'completed',video:{url:'https://cdn.example/video.mp4'}}),cancelGeneration:async()=>({}) };
 return {service:createGenerationService(deps),deps,rows,calls};
}
test('all three Genjutsu models require user-bound source clip proof before reservation',async()=>{
 const {tsImport}=await import('tsx/esm/api');
 const {issueClipProof}=await tsImport('../lib/clip-proof.ts',{parentURL:import.meta.url});
 const old=process.env.SESSION_SECRET;process.env.SESSION_SECRET='testing-secret-0123456789-hmac-security-key';
 try{
  for(const slug of ['genjutsu-motion','genjutsu-object','genjutsu-restyle']){
   const f=fixture();
   const videoUrl='https://cdn.example.com/owned-clip.mp4';
   const input={
    modelSlug:slug,videoUrl,resolution:'720p',prompt:'Preserve the character',
    referenceUrls:['https://cdn.example.com/character.jpg'],
    presetId:'c2143317-f28d-4c3c-a0b8-39bd547e08a7',
    clipToken:issueClipProof('user-a',videoUrl,6),
   };
   const opts={idempotencyKey:'clip-'+slug+'-123456',maxCredits:10000};
   await assert.rejects(f.service.create('user-a',{...input,clipToken:'invalid'},opts),e=>e.status===422);
   assert.equal(f.calls.reserves,0,slug);
   const generated=await f.service.create('user-a',input,opts);
   assert.equal(generated.generation.modelSlug,slug);
   assert.equal(f.calls.reserves,1,slug);
   assert.equal(f.calls.submits,1,slug);
  }
 }finally{if(old===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=old;}
});
test('creation retries reuse the same own request and do not submit or bill twice',async()=>{
 const f=fixture();const opts={idempotencyKey:'request-123',maxCredits:10000};
 const first=await f.service.create('user-a',input,opts);const second=await f.service.create('user-a',input,opts);
 assert.equal(first.generation.id,second.generation.id);assert.equal(second.reused,true);assert.equal(f.calls.submits,1);assert.equal(f.calls.reserves,1);
 assert.equal('providerStatusUrl' in first.generation,false);
 await assert.rejects(f.service.create('user-a',{...input,prompt:'Different'},opts),error=>error.status===409);
});
test('credit ceiling and unavailable provider fail before reservation',async()=>{
 const f=fixture();await assert.rejects(f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:0}),error=>error.status===409);
 f.deps.env.higgsfieldCredentials=()=>'';
 await assert.rejects(f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000}),error=>error.status===503);
 assert.equal(f.calls.reserves,0);assert.equal(f.calls.submits,0);
});
test('status and cancellation are scoped to the authenticated user',async()=>{
 const f=fixture();const result=await f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000});
 await assert.rejects(f.service.get('user-b',result.generation.id),error=>error.status===404);
 await assert.rejects(f.service.cancel('user-b',result.generation.id),error=>error.status===404);
 const completed=await f.service.get('user-a',result.generation.id);assert.equal(completed.generation.status,'COMPLETED');assert.equal(completed.generation.media.url,'https://cdn.example/video.mp4');
});
test('provider failures settle and refund without exposing provider errors',async()=>{
 const f=fixture();f.deps.submitGeneration=async()=>{throw Object.assign(new Error('private credentials'),{status:422});};
 await assert.rejects(f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000}),error=>error.status===502&&!error.message.includes('private'));
 assert.equal(f.rows[0].status,'FAILED');assert.equal(f.rows[0].refunded,true);assert.equal(f.calls.refunds,1);
});
test('accepted submissions with persistence failures retain the charge and block resubmission',async()=>{
 const f=fixture();f.deps.db.generation.update=async()=>{throw new Error('Database offline');};
 await assert.rejects(f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000}),error=>error.status===503);
 assert.equal(f.calls.refunds,0);assert.equal(f.calls.submits,1);
 const retry=await f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000});assert.equal(retry.reused,true);assert.equal(f.calls.submits,1);
});
test('public failure summaries never expose credentials, unverified media, or success',()=>{
 const value=publicGeneration({id:'g',modelSlug:'seedance-2-5',kind:'video',status:'NSFW',costCredits:210,refunded:true,createdAt:new Date(),completedAt:null,output:{video:{url:'https://cdn.example/v.mp4'}},providerStatusUrl:'secret',error:{private:'secret'}});
 assert.equal(value.media,null);assert.equal(value.status,'NSFW');assert.equal(JSON.stringify(value).includes('secret'),false);
});
test('moderated and canceled provider states refund and never return a successful video',async()=>{
 for(const providerStatus of ['moderated','canceled']) {
  const f=fixture();const created=await f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000});
  f.deps.getGenerationStatus=async()=>({status:providerStatus,video:{url:'https://cdn.example/unapproved.mp4'}});
  const result=await f.service.get('user-a',created.generation.id);
  assert.equal(result.generation.status,providerStatus==='moderated'?'NSFW':'CANCELED');
  assert.equal(result.generation.refunded,true);assert.equal(result.generation.media,null);assert.equal(f.calls.refunds,1);
 }
});
test('pending submissions cannot be canceled and refunded while submit is in flight',async()=>{
 const f=fixture();const created=await f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000});
 f.rows[0].status='PENDING';f.rows[0].providerRequestId=null;
 await assert.rejects(f.service.cancel('user-a',created.generation.id),error=>error.status===409);
 assert.equal(f.calls.refunds,0);
});
test('timeouts, retryable server failures and missing IDs keep the charge without resubmission',async()=>{
 for(const status of [undefined,408,425,500,502]) {
  const f=fixture();f.deps.submitGeneration=async()=>{f.calls.submits++;throw Object.assign(new Error('private'),{status});};
  await assert.rejects(f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000}),error=>error.status===503);
  assert.equal(f.rows[0].status,'PENDING');assert.equal(f.calls.refunds,0);
  const retry=await f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000});assert.equal(retry.reused,true);assert.equal(f.calls.submits,1);assert.ok(retry.generation.warning);
 }
});
test('transient persistence failures retry only local writes, not the billable submission',async()=>{
 const f=fixture();const update=f.deps.db.generation.update;let attempts=0;
 f.deps.db.generation.update=async(args)=>{attempts++;if(attempts<3)throw new Error('temporary');return update(args);};
 const result=await f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000});
 assert.equal(attempts,3);assert.equal(f.calls.submits,1);assert.equal(f.calls.refunds,0);assert.equal(result.generation.status,'SUBMITTED');
});
test('old pending requests without a provider ID visibly require administrative reconciliation',()=>{
 const g={id:'g',modelSlug:'seedance-2-5',kind:'video',status:'PENDING',costCredits:210,refunded:false,createdAt:new Date(Date.now()-121000),completedAt:null,output:null,providerRequestId:null};
 assert.ok(publicGeneration(g).warning);assert.equal(publicGeneration({...g,providerRequestId:'known'}).warning,undefined);
});
test('a stale processing poll cannot overwrite a concurrently completed result',async()=>{
 const f=fixture();const created=await f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000});
 f.deps.getGenerationStatus=async()=>{Object.assign(f.rows[0],{status:'COMPLETED',output:{video:{url:'https://cdn.example/final.mp4'}},completedAt:new Date()});return{status:'processing'};};
 const result=await f.service.get('user-a',created.generation.id);
 assert.equal(result.generation.status,'COMPLETED');assert.equal(result.generation.media.url,'https://cdn.example/final.mp4');
});
test('definitive rejection retries only local settlement and failed refund recovers on status',async()=>{
 const f=fixture();f.deps.submitGeneration=async()=>{f.calls.submits++;throw Object.assign(new Error('rejected'),{status:422});};
 const update=f.deps.db.generation.update;let writes=0;
 f.deps.db.generation.update=async(args)=>{writes++;if(writes<3)throw new Error('temporary database failure');return update(args);};
 const refund=f.deps.refundGeneration;let refunds=0;
 f.deps.refundGeneration=async(id)=>{refunds++;if(refunds<=3)throw new Error('temporary refund failure');return refund(id);};
 await assert.rejects(f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000}),error=>error.status===503);
 assert.equal(writes,3);assert.equal(refunds,3);assert.equal(f.rows[0].status,'FAILED');assert.equal(f.rows[0].refunded,false);assert.equal(f.calls.submits,1);
 const result=await f.service.get('user-a',f.rows[0].id);assert.equal(result.generation.refunded,true);assert.equal(result.generation.status,'FAILED');assert.equal(f.calls.submits,1);
});
test('permanent refund failure reports pending settlement without claiming credits returned',async()=>{
 const f=fixture();const result=await f.service.create('user-a',input,{idempotencyKey:'request-123',maxCredits:10000});
 f.rows[0].status='FAILED';f.deps.refundGeneration=async()=>{throw new Error('offline');};
 const status=await f.service.get('user-a',result.generation.id);assert.equal(status.generation.refunded,false);assert.ok(status.warning);assert.equal(status.generation.media,null);
});
test('cancellation acknowledgement retains credits until provider cancellation is confirmed',async()=>{
 const f=fixture();const created=await f.service.create('user-a',input,{idempotencyKey:'cancel-123',maxCredits:10000});
 f.deps.getGenerationStatus=async()=>({status:'queued'});
 const accepted=await f.service.cancel('user-a',created.generation.id);
 assert.equal(accepted.generation.refunded,false);assert.equal(f.calls.refunds,0);assert.ok(accepted.warning);
 f.deps.getGenerationStatus=async()=>({status:'canceled'});
 const confirmed=await f.service.get('user-a',created.generation.id);
 assert.equal(confirmed.generation.status,'CANCELED');assert.equal(confirmed.generation.refunded,true);assert.equal(f.calls.refunds,1);
 await f.service.get('user-a',created.generation.id);assert.equal(f.calls.refunds,1);
});
test('completion racing cancellation keeps the delivered video charge',async()=>{
 const f=fixture();const created=await f.service.create('user-a',input,{idempotencyKey:'cancel-123',maxCredits:10000});
 const result=await f.service.cancel('user-a',created.generation.id);
 assert.equal(result.generation.status,'COMPLETED');assert.ok(result.generation.media);assert.equal(f.calls.refunds,0);
});

function withDraft(){
 const f=fixture(),id='123e4567-e89b-42d3-a456-426614174000';
 const output={status:'completed',request_id:id,expires_at:new Date(Date.now()+3600000).toISOString(),video:{url:'https://cdn.example/draft.mp4'}};
 const source={id:'draft1',kind:'video',userId:'user-a',status:'COMPLETED',refunded:false,createdAt:new Date(),
  modelId:'kling-video/v4.5-preview/text-to-video',modelSlug:'kling-video-v4-5-preview-text-to-video',
  input:{duration:5,draft:true,resolution:'480p'},prompt:'sky',providerRequestId:id,output};
 f.rows.push(source);
 f.deps.getGenerationStatus=async()=>output;
 return {...f,source};
}
test('Kling draft quotes separately, caps spending and replays the same final',async()=>{
 const {service,source,rows,calls}=withDraft();
 assert.equal(publicGeneration(source).canFinalize,true);
 assert.ok(!JSON.stringify(publicGeneration(source)).includes(source.providerRequestId));
 const {cost}=await service.finalize('user-a',source.id);
 assert.equal(cost,Math.ceil(.985*3900*1.9/(100000/12000)));
 await assert.rejects(service.finalize('user-a',source.id,cost-1),{status:409});
 await assert.rejects(service.finalize('user-b',source.id,cost),{status:404});
 assert.equal(calls.reserves,0);
 await service.finalize('user-a',source.id,cost);
 assert.deepEqual(rows[1].input,{draft_id:source.providerRequestId});
 assert.equal(rows[1].modelId,'kling-video/v4.5-preview/finalize-draft');
 assert.equal((await service.finalize('user-a',source.id,cost)).reused,true);
 assert.deepEqual(calls,{reserves:1,submits:1,refunds:0});
});
test('Kling rejects ineligible sources and stale provider state before reserve',async()=>{
 for(const change of [{refunded:true},{status:'FAILED'},{modelId:'other'},{input:{resolution:'1080p',duration:5,draft:false}},{output:null}]){
  const {service,source,calls}=withDraft();Object.assign(source,change);
  await assert.rejects(service.finalize('user-a',source.id,9000));assert.equal(calls.reserves,0);
 }
 for(const change of [{expires_at:null},{expires_at:'2026-01-01T00:00:00Z'},{request_id:'wrong'},{status:'queued'}]){
  const {service,deps,source,calls}=withDraft();deps.getGenerationStatus=async()=>({...source.output,...change});
  await assert.rejects(service.finalize('user-a',source.id,9000));assert.equal(calls.reserves,0);
 }
});
test('Kling definitive rejection refunds once',async()=>{
 const {service,deps,source,calls}=withDraft();
 deps.submitGeneration=async()=>{throw Object.assign(new Error(),{status:422});};
 await assert.rejects(service.finalize('user-a',source.id,9000),{status:502});
 assert.equal((await service.finalize('user-a',source.id,9000)).generation.refunded,true);
 assert.equal(calls.refunds,1);assert.equal(calls.reserves,1);
});
test('Muse requires ownership, fresh decimal USD and explicit spending cap',async()=>{
 const {issueClipProof}=await tsImport('../lib/clip-proof.ts',{parentURL:import.meta.url});
 const old=process.env.SESSION_SECRET;process.env.SESSION_SECRET='testing-secret-0123456789-hmac-security-key';
 try{
  for(const mode of ['edit','extend','reference-to-video']){
   const {service,deps,calls,rows}=fixture(),videoUrl='https://cdn.example.com/owned.mp4';
   const options={idempotencyKey:'muse-test-key',maxCredits:9000};
   const raw={modelSlug:'meta-muse-video-2-0-'+mode,videoUrl,prompt:'sky',duration:10};
   let estimates=0,quoted;
   deps.estimateMuse=async(id,input)=>{estimates++;quoted=input;return {usd:'1.00'};};
   for(const token of [undefined,issueClipProof('user-b',videoUrl,6),issueClipProof('user-a',videoUrl,3)]){
    await assert.rejects(service.create('user-a',{...raw,clipToken:token},options));
   }
   await assert.rejects(service.create('user-a',{...raw,clipToken:issueClipProof('user-a',videoUrl+'2',6)},options));
   assert.equal(estimates,0);
   raw.clipToken=issueClipProof('user-a',videoUrl,6);
   await assert.rejects(service.create('user-a',raw,{...options,maxCredits:1}),{status:409});
   const valid=deps.estimateMuse;
   for(const usd of [undefined,0,'0','1e-4','-1','NaN',1]){
    deps.estimateMuse=async()=>({usd});await assert.rejects(service.create('user-a',raw,options));
   }
   assert.equal(calls.reserves,0);
   deps.estimateMuse=valid;await service.create('user-a',raw,options);
   assert.equal(estimates,2);assert.deepEqual(rows[0].input,quoted);
   if(mode==='reference-to-video'){
    assert.deepEqual(quoted.video_urls,[videoUrl]);assert.equal(quoted.clipToken,undefined);
    assert.equal(quoted.video_url,undefined);assert.equal(quoted.image_urls,undefined);
    assert.equal((await service.create('user-a',raw,options)).reused,true);
    assert.equal(calls.submits,1);assert.equal(estimates,2);
   }
   assert.equal(rows[0].costCredits,Math.ceil(3900*1.9/(100000/12000)));
  }
 }finally{if(old===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=old;}
});

test('Muse checks each ordered video proof and their total before estimating or reserving',async()=>{
 const {issueClipProof}=await tsImport('../lib/clip-proof.ts',{parentURL:import.meta.url});
 const old=process.env.SESSION_SECRET;process.env.SESSION_SECRET='testing-secret-0123456789-hmac-security-key';
 try{
  const {service,deps,calls,rows}=fixture();
  const videoUrls=Array.from({length:5},(_,i)=>'https://cdn.example.org/'+i+'.mp4');
  const clipToken=videoUrls.map(url=>issueClipProof('user-a',url,6));
  const raw={modelSlug:'meta-muse-video-2-0-reference-to-video',prompt:'@Video1 to @Video5',videoUrls,clipToken,duration:10};
  const options={idempotencyKey:'multi-clip-001',maxCredits:9000};
  let estimates=0,quoted;
  deps.estimateMuse=async(id,input)=>{estimates++;quoted=input;return {usd:'0.40'};};
  for(const invalid of [clipToken.toReversed(),clipToken.with(3,issueClipProof('user-b',videoUrls[3],6)),
   clipToken.with(4,issueClipProof('user-a',videoUrls[4],6.01)),
   clipToken.with(2,issueClipProof('user-a',videoUrls[2],3.99))]){
   await assert.rejects(service.create('user-a',{...raw,clipToken:invalid},options));
  }
  assert.equal(estimates,0);assert.equal(calls.reserves,0);
  await assert.rejects(service.create('user-a',raw,{...options,maxCredits:1}),{status:409});
  assert.equal(calls.reserves,0);
  await service.create('user-a',raw,options);
  assert.equal(estimates,2);assert.equal(calls.submits,1);
  assert.deepEqual(quoted.video_urls,videoUrls);
  assert.deepEqual(quoted,rows[0].input);assert.equal(quoted.clipToken,undefined);
  assert.equal(quoted.duration,10);
  assert.equal((await service.create('user-a',raw,options)).reused,true);
  assert.equal(calls.reserves,1);
 }finally{if(old===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=old;}
});

test('MAGI-2 validates ordered image ownership and rechecks the estimate without sending proofs',async()=>{
 const {issueImageProof}=await tsImport('../lib/image-upload-proof.ts',{parentURL:import.meta.url});
 const old=process.env.SESSION_SECRET;process.env.SESSION_SECRET='testing-secret-0123456789-hmac-security-key';
 try{
  for(const mode of ['image','reference','text']){
   const {service,deps,calls,rows}=fixture();
   const urls=['https://cdn.example.com/1.jpg','https://cdn.example.com/2.jpg'];
   const imageProofs=urls.map(url=>issueImageProof('user-a',url));
   const raw={modelSlug:'sand-magi-2-'+mode+'-to-video',prompt:'sky',duration:10,
    ...(mode==='text'?{accountQuote:true}:{imageUrl:urls[0],referenceUrls:urls.slice(1),imageProofs})};
   const options={idempotencyKey:'magi-price-check',maxCredits:400};
   let estimated,usd='0.80',n=0;
   deps.estimateMagi=async(id,input)=>{n++;estimated=input;return {usd};};
   if(mode!=='text'){
    for(const proofs of [undefined,imageProofs.toReversed(),urls.map(url=>issueImageProof('user-b',url))])
     await assert.rejects(service.create('user-a',{...raw,imageProofs:proofs},options),{status:422});
   }
   assert.equal(n,0);
   await assert.rejects(service.create('user-a',raw,options),{status:409});
   usd='';await assert.rejects(service.create('user-a',raw,options),{status:422});
   assert.equal(calls.reserves,0);
   usd='0.40';await service.create('user-a',raw,options);
   assert.equal(rows[0].costCredits,Math.ceil(.4*3900*1.9/(100000/12000)));
   assert.equal(estimated.imageProofs,undefined);assert.deepEqual(estimated,rows[0].input);
   assert.equal(calls.submits,1);assert.equal(n,3);
  }
 }finally{if(old===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=old;}
});

test('Happy Wan validates clips, optional edit images, price floor, approval and replay',async()=>{
 const {issueClipProof,readClipProof}=await tsImport('../lib/clip-proof.ts',{parentURL:import.meta.url});
 const {issueImageProof}=await tsImport('../lib/image-upload-proof.ts',{parentURL:import.meta.url});
 const old=process.env.SESSION_SECRET;process.env.SESSION_SECRET='testing-secret-0123456789-hmac-security-key';
 try{
  const videoUrl='https://cdn.example.com/owned.mp4',imageUrl='https://cdn.example.com/owned.png';
  const clipToken=issueClipProof('user-a',videoUrl,45,45);
  assert.equal(readClipProof(clipToken,'user-a',videoUrl),null);
  assert.throws(()=>issueClipProof('user-a',videoUrl,45.1,45));
  for(const edit of [false,true]){
   const {service,deps,calls,rows}=fixture();
   const raw={modelSlug:edit?'alibaba-happy-wan-video-edit':'alibaba-happy-wan-prime-video-extend',
    videoUrl,clipToken,prompt:'follow the car',resolution:'480p',duration:edit?-1:5,
    ...(edit?{imageUrl,imageProofs:[issueImageProof('user-a',imageUrl)]}:{})};
   const options={idempotencyKey:'wan-owned-video',maxCredits:9000};
   let estimates=0,usd='0.01',quoted;
   deps.estimateWanClip=async(id,input)=>{estimates++;quoted=input;return {usd};};
   for(const bad of [{videoUrl:videoUrl+'?new=1'},{clipToken:issueClipProof('user-b',videoUrl,3)},{clipToken:undefined}])
    await assert.rejects(service.create('user-a',{...raw,...bad},options));
   if(edit)await assert.rejects(service.create('user-a',{...raw,imageProofs:[issueImageProof('user-b',imageUrl)]},options));
   assert.equal(estimates,0);
   await assert.rejects(service.create('user-a',raw,{...options,maxCredits:1}),{status:409});
   usd='';await assert.rejects(service.create('user-a',raw,options),{status:422});
   usd='11';await assert.rejects(service.create('user-a',raw,options),{status:409});
   assert.equal(calls.reserves,0);
   usd='0.01';await service.create('user-a',raw,options);
   assert.deepEqual(rows[0].input,quoted);
   assert.equal(quoted.duration,edit?-1:5);assert.equal(quoted.clipToken,undefined);assert.equal(quoted.imageProofs,undefined);
   const floor=edit?45*.05*2:45*.0408+5*.068;
   assert.equal(rows[0].costCredits,Math.ceil(floor*3900*1.9/(100000/12000)));
   assert.equal((await service.create('user-a',raw,options)).reused,true);
   assert.equal(calls.submits,1);assert.equal(calls.reserves,1);
  }
 }finally{if(old===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=old;}
});

test('Wan and MAGI references check every signed clip and image before quoting, preserve the approved cap and replay',async()=>{
 const {issueClipProof}=await tsImport('../lib/clip-proof.ts',{parentURL:import.meta.url});
 const {issueImageProof}=await tsImport('../lib/image-upload-proof.ts',{parentURL:import.meta.url});
 const old=process.env.SESSION_SECRET;process.env.SESSION_SECRET='testing-secret-0123456789-hmac-security-key';
 try{
  for(const [family,n,total] of [['alibaba-happy-wan',10,45],['alibaba-happy-wan-prime',10,45],['sand-magi-2',5,30]]){
   const {service,deps,calls,rows}=fixture(),magi=family.startsWith('sand');
   const imageUrl='https://cdn.example.org/guide.png';
   const videoUrls=Array.from({length:n},(_,i)=>'https://cdn.example.org/'+i+'.mp4');
   const clipToken=videoUrls.map(v=>issueClipProof('user-a',v,total/n,total));
   const raw={modelSlug:family+'-reference-to-video',prompt:'clouds',duration:5,resolution:'1080p',videoUrls,clipToken,
    imageUrl,imageProofs:[issueImageProof('user-a',imageUrl)]};
   const options={idempotencyKey:'ordered-reference-check',maxCredits:9900};
   let estimates=0,quoted,usd='0.40';
   deps[magi?'estimateMagi':'estimateWanClip']=async(id,input)=>{estimates++;quoted=input;return {usd};};
   for(const bad of [{imageProofs:[]},{imageProofs:[issueImageProof('user-b',imageUrl)]},
    {clipToken:clipToken.toReversed()},{clipToken:clipToken.with(1,issueClipProof('user-b',videoUrls[1],3))},
    {clipToken:clipToken.with(0,issueClipProof('user-a',videoUrls[0],total/n+.01))},
    {clipToken:clipToken.with(0,issueClipProof('user-a',videoUrls[0],magi?1.99:.99))}])
    await assert.rejects(service.create('user-a',{...raw,...bad},options));
   assert.equal(estimates,0);assert.equal(calls.reserves,0);
   await assert.rejects(service.create('user-a',raw,{...options,maxCredits:1}),{status:409});
   usd='';await assert.rejects(service.create('user-a',raw,options),{status:422});
   assert.equal(calls.reserves,0);
   usd='0.40';await service.create('user-a',raw,options);
   const floor=magi?.40:family.endsWith('prime')?45*.168+5*.28:45*.2+5*.2;
   assert.equal(rows[0].costCredits,Math.ceil(floor*3900*1.9/(100000/12000)));
   assert.deepEqual(quoted.video_urls,videoUrls);assert.deepEqual(quoted.image_urls,[imageUrl]);
   assert.deepEqual(quoted,rows[0].input);assert.equal(quoted.clipToken,undefined);assert.equal(quoted.imageProofs,undefined);
   assert.equal((await service.create('user-a',raw,options)).reused,true);
   assert.equal(calls.reserves,1);assert.equal(calls.submits,1);assert.equal(estimates,3);
  }
 }finally{if(old===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=old;}
});

test('video-only references omit empty image arrays and standard Wan accepts owned images alone',async()=>{
 const {issueClipProof}=await tsImport('../lib/clip-proof.ts',{parentURL:import.meta.url});
 const {issueImageProof}=await tsImport('../lib/image-upload-proof.ts',{parentURL:import.meta.url});
 const old=process.env.SESSION_SECRET;process.env.SESSION_SECRET='testing-secret-0123456789-hmac-security-key';
 try{
  for(const family of ['alibaba-happy-wan','alibaba-happy-wan-prime','sand-magi-2']){
   const {service,deps,calls,rows}=fixture();
   const videoUrl='https://cdn.example.org/guide.mp4',imageUrl='https://cdn.example.org/a.png';
   const modelSlug=family+'-reference-to-video';
   const magi=family==='sand-magi-2';
   deps[magi?'estimateMagi':'estimateWanClip']=async()=>({usd:'0.4'});
   await service.create('user-a',{modelSlug,prompt:magi?'':'sky',duration:5,resolution:magi?'1080p':'720p',
    videoUrls:[videoUrl],clipToken:[issueClipProof('user-a',videoUrl,magi?2:45,45)]},
    {idempotencyKey:'only-video',maxCredits:9500});
   assert.equal(calls.submits,1);assert.equal(rows[0].input.image_urls,undefined);
   assert.deepEqual(rows[0].input.video_urls,[videoUrl]);
   if(family==='alibaba-happy-wan'){
    await service.create('user-a',{modelSlug,prompt:'sky',imageUrl,imageProofs:[issueImageProof('user-a',imageUrl)]},
     {idempotencyKey:'only-image',maxCredits:9500});
    assert.equal(rows[1].input.video_urls,undefined);assert.deepEqual(rows[1].input.image_urls,[imageUrl]);
   }
  }
 }finally{if(old===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=old;}
});

test('MAGI-2.5 meters edits from the signed source and extensions from the new segment, with fresh account estimates',async()=>{
 const {issueClipProof}=await tsImport('../lib/clip-proof.ts',{parentURL:import.meta.url});
 const {issueImageProof}=await tsImport('../lib/image-upload-proof.ts',{parentURL:import.meta.url});
 const old=process.env.SESSION_SECRET;process.env.SESSION_SECRET='testing-secret-0123456789-hmac-security-key';
 try{
  for(const [mode,length,seconds] of [['video-edit',2,4],['video-edit',4.24,5],['video-extension',19,6],['reference-to-video',19,6]]){
   const {service,deps,rows,calls}=fixture();
   const urls=['https://cdn.example.org/source.mp4','https://cdn.example.org/guide.mp4'];
   const imageUrl='https://cdn.example.org/guide.jpg';
   const videoUrls=mode==='video-edit'?urls.slice(0,1):urls;
   const raw={modelSlug:'sand-magi-2-5-'+mode,prompt:'sky',videoUrls,imageUrl,
    imageProofs:[issueImageProof('user-a',imageUrl)],clipToken:videoUrls.map((url,i)=>issueClipProof('user-a',url,i?10:length)),
    ...(mode!=='video-edit'?{duration:6}:{}),...(mode==='video-extension'?{modelOptions:{extension_mode:'backward'}}:{})};
   const options={idempotencyKey:'magi-25-price',maxCredits:3000};
   let usd='0.10',quoted,n=0;
   deps.estimateMagi=async(id,input)=>{n++;quoted=input;return {usd,discount:{usd:'0.16'}};};
   for(const bad of [{clipToken:[]},{clipToken:raw.clipToken.with(0,issueClipProof('user-b',urls[0],length))},
     {clipToken:raw.clipToken.with(0,issueClipProof('user-a',urls[0],1.99))},
     {imageProofs:[issueImageProof('user-b',imageUrl)]}])
    await assert.rejects(service.create('user-a',{...raw,...bad},options));
   if(mode!=='video-edit')await assert.rejects(service.create('user-a',{...raw,clipToken:raw.clipToken.with(1,issueClipProof('user-a',urls[1],12))},options));
   assert.equal(n,0);
   usd='';await assert.rejects(service.create('user-a',raw,options),{status:422});
   usd='0.80';await assert.rejects(service.create('user-a',raw,{...options,maxCredits:250}),{status:409});
   assert.equal(calls.reserves,0);
   usd='0.10';await service.create('user-a',raw,options);
   assert.equal(rows[0].costCredits,Math.ceil(.04*seconds*3900*1.9/(100000/12000)));
   assert.deepEqual(quoted,rows[0].input);assert.equal(quoted.imageProofs,undefined);
   assert.equal(quoted.clipToken,undefined);assert.deepEqual(quoted.video_urls,videoUrls);
   assert.equal((await service.create('user-a',raw,options)).reused,true);
   assert.equal(calls.reserves,1);assert.equal(calls.submits,1);assert.equal(n,3);
  }
 }finally{if(old===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=old;}
});
test('MAGI-2.5 text always quotes the final account USD without subtracting savings twice',async()=>{
 const {service,deps,rows}=fixture();
 deps.estimateMagi=async()=>({usd:'0.40',discount:{usd:'0.20'}});
 await service.create('user-a',{modelSlug:'sand-magi-2-5-text-to-video',prompt:'sky',accountQuote:false},
  {idempotencyKey:'magi-25-text',maxCredits:1000});
 assert.equal(rows[0].costCredits,Math.ceil(.4*3900*1.9/(100000/12000)));
});

test('Muse extension binds proofs to source then references and checks all seconds before pricing',async()=>{
 const {issueClipProof}=await tsImport('../lib/clip-proof.ts',{parentURL:import.meta.url});
 const old=process.env.SESSION_SECRET;process.env.SESSION_SECRET='testing-secret-0123456789-hmac-security-key';
 try{
  const {service,deps,calls,rows}=fixture();
  const urls=Array.from({length:6},(_,i)=>'https://cdn.example.org/'+i+'.mp4');
  const clipToken=urls.map(url=>issueClipProof('user-a',url,5));
  const raw={modelSlug:'meta-muse-video-2-0-extend',prompt:'continue',videoUrl:urls[0],videoUrls:urls.slice(1),clipToken,duration:8};
  const options={idempotencyKey:'muse-extend-six',maxCredits:9000};
  const quotes=[];
  deps.estimateMuse=async(id,input)=>{quotes.push(input);return {usd:'1.10'};};
  for(const invalid of [clipToken.toReversed(),clipToken.with(0,issueClipProof('user-b',urls[0],5)),
    clipToken.with(5,issueClipProof('user-b',urls[5],5)),clipToken.with(1,issueClipProof('user-a',urls[1],3.99)),
    clipToken.with(0,issueClipProof('user-a',urls[0],5.01))])
   await assert.rejects(service.create('user-a',{...raw,clipToken:invalid},options));
  assert.equal(quotes.length,0);
  await assert.rejects(service.create('user-a',raw,{...options,maxCredits:1}),{status:409});
  assert.equal(calls.reserves,0);
  await service.create('user-a',raw,options);
  assert.equal(quotes.length,2);assert.equal(calls.submits,1);
  assert.deepEqual(quotes[1],rows[0].input);
  assert.equal(quotes[1].video_url,urls[0]);assert.deepEqual(quotes[1].video_urls,urls.slice(1));
  assert.equal(quotes[1].clipToken,undefined);assert.equal(quotes[1].duration,8);
 }finally{if(old===undefined)delete process.env.SESSION_SECRET;else process.env.SESSION_SECRET=old;}
});
