import type {Generation} from "@prisma/client";
export const finalModel = {slug:"kling-45-final",modelId:"kling-video/v4.5-preview/finalize-draft",kind:"video"} as const;

export function eligibleDraft(g:Generation, result:unknown=g.output) {
 const input=g.input as Record<string,unknown>|null;
 const out=result as Record<string,unknown>|null;
 const video=out?.video as Record<string,unknown>|undefined;
 const id=g.providerRequestId;
 if(g.kind!=="video"||g.status!=="COMPLETED"||g.refunded!==false||
    !["kling-video/v4.5-preview/text-to-video","kling-video/v4.5-preview/image-to-video"].includes(g.modelId)||
    input?.draft!==true||input.resolution!=="480p"||typeof input.duration!=="number"||
    !Number.isInteger(input.duration)||input.duration<3||input.duration>45||
    !id||!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)||
    out?.request_id!==id||out.status!=="completed"||typeof video?.url!=="string"||!video.url.startsWith("https://")||
    typeof out.expires_at!=="string"||!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(out.expires_at)||
    !(Date.parse(out.expires_at)>Date.now()))return null;
 return {id,seconds:input.duration};
}
