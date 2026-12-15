import {notFound,redirect} from "next/navigation";
import {getSessionUser} from "@/lib/session";
import {Sidebar} from "@/components/sidebar";
import {AudioStudio} from "./studio";
export const dynamic="force-dynamic";
export const metadata={title:"RAINY Audio Studio",robots:{index:false,follow:false}};
export default async function Page(){
 const user=await getSessionUser();
 if(!user)redirect("/login");
 if(user.role!=="ADMIN")notFound();
 return <main className="shell"><Sidebar/><section className="content"><header className="topbar"><div><b>RAINY Audio Studio</b><span>ElevenLabs · Voice · Music · SFX</span></div></header><AudioStudio/></section></main>;
}
