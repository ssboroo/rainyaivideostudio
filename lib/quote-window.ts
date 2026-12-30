// Keep the browser's refresh deadline aligned with the existing server cutoff.
const offerStart=Date.UTC(2026,11,22);
const offerEnd=Date.UTC(2027,0,1);
export const museOfferActive=(now:number)=>now>=offerStart&&now<offerEnd;

export function quoteRefreshMs(id:string,now:number){
 if(!museOfferActive(now))return undefined;
 if(!/^(meta\/muse-(image|video)-2\.0|sand\/magi-2)\//.test(id))return undefined;
 return offerEnd-now;
}

// Use the time the request started, so latency cannot extend a displayed offer.
export function quoteDeadline(started:number,refreshAfterMs:unknown){
 if(typeof refreshAfterMs!=="number"||!Number.isSafeInteger(refreshAfterMs)||refreshAfterMs<0)return undefined;
 return started+refreshAfterMs;
}
