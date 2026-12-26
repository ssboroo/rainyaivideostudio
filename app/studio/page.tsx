import { redirect } from "next/navigation";import { getSessionUser } from "@/lib/session";import { Suspense } from "react";import { StudioClient } from "@/components/studio-client";
export const dynamic="force-dynamic";export default async function StudioPage({searchParams}:{searchParams:Promise<{template?:string|string[]}>}){
 if(!await getSessionUser()){
   const {template}=await searchParams;
   redirect(typeof template==="string"&&/^[a-z0-9-]{1,80}$/.test(template)?"/login?template="+template:"/login");
 }
 return <Suspense fallback={<div className="pageLoading">RAVS Studio ачаалж байна…</div>}><StudioClient/></Suspense>}
