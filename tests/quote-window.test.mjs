import assert from 'node:assert/strict';
import test from 'node:test';
import {quoteRefreshMs,quoteDeadline} from '../lib/quote-window.ts';
import {quoteApiCredits} from '../lib/api-pricing.ts';

test('Muse quotes expire before the new rate can be approved using a stale tab',t=>{
 const cutoff=Date.parse('2027-01-01T08:00:00+08:00');
 const now=t.mock.method(Date,'now',()=>cutoff-1);
 const image='meta/muse-image-2.0/edit',video='meta/muse-video-2.0/text-to-video';
 const photo={image_urls:['https://cdn.example.org/a.jpg'],resolution:'2k'};
 const clip={duration:5,resolution:'720p'};
 const old=[quoteApiCredits(image,photo),quoteApiCredits(video,clip)];
 for(const id of [image,video,'meta/muse-video-2.0/extend','sand/magi-2/reference-to-video']){
  assert.equal(quoteRefreshMs(id,cutoff-1),1);
  assert.equal(quoteDeadline(500,quoteRefreshMs(id,cutoff-1)),501);
  assert.equal(quoteRefreshMs(id,cutoff),undefined);
 }
 now.mock.mockImplementation(()=>cutoff);
 assert.ok(quoteApiCredits(image,photo)>old[0]);assert.ok(quoteApiCredits(video,clip)>old[1]);
 assert.equal(quoteRefreshMs('kling-video/v4.5-preview/text-to-video',cutoff-1),undefined);
 assert.equal(quoteDeadline(500,undefined),undefined);
 assert.equal(quoteDeadline(500,0),500);
});
