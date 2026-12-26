import {trendDemos} from "./trend-demos.ts";
import {videoShowcases} from "./video-showcase.ts";

/**
 * Mongolian ORIGINAL example prompts inspired by public official example
 * descriptions. They are NOT the unpublished/exact Higgsfield source prompts,
 * and copying them into RAVS does not reproduce a provider-only template.
 */
export type DemoCategory="effects"|"genjutsu"|"cinema"|"marketing"|"influencer";
export type CreativeDemo={
 id:string;title:string;description:string;category:DemoCategory;badge:string;
 videoUrl:string;poster:string;sourceUrl:string;modelSlug:string;prompt:string;
 use:string;isImported?:boolean;
};
const creativePrompts:Record<string,{prompt:string;modelSlug:string;category:DemoCategory}>={
 "eyes-in":{modelSlug:"seedance-2-5-image",category:"effects",prompt:"Монгол төрхтэй хүний нүүрний дунд кадраас эхэл. Камер нүдний хүүхэн хараа руу тасралтгүй, зөөлөн macro push-in хийнэ. Нүдний гэрэл, арьсны бодит бүтэц, харцын сэтгэл хөдлөл тодорно. Vertical 9:16, cinematic macro, smooth motion, нэг дүрийн төрхийг хадгал."},
 "world-morphing":{modelSlug:"seedance-2-5",category:"cinema",prompt:"Борооны дараах Улаанбаатарын гудамжаар камер урагш хөдөлнө. Замын нойтон асфальт аажмаар хөвдтэй ой болж хувирч, хөдөлгөөний хурд, харах өнцөг нэгэн жигд үргэлжилнэ. Seamless environment morph, volumetric light, cinematic 16:9."},
 "floating-fall":{modelSlug:"seedance-2-5-image",category:"cinema",prompt:"Монгол модель тайван зогсоно. Цаг хугацаа удааширч, дүр агаарт жингүй мэт хөвөн эргэлдэнэ. Хувцас, үс, гэрэлтүүлгийн физик хөдөлгөөн үнэмшилтэй, камер түүнийг зөөлөн дагана. Dreamy fashion film, 9:16, consistent face."},
 "studio-slide":{modelSlug:"kling-3-standard",category:"marketing",prompt:"Минимал хар студид байрлах бүтээгдэхүүнтэй кадр эхэлнэ. Камер огцом боловч цэвэр lateral slide хийнэ. Төгсгөлийн кадрт бүтээгдэхүүний хэлбэр, шошго, тусгал хэвээр үлдэнэ. Premium commercial, controlled motion, seamless transition, 9:16."},
 "high-flip":{modelSlug:"kling-3-standard",category:"effects",prompt:"Спортын хувцастай Монгол залуу дээвэр дээрээс акробатын үсрэлт хийнэ. Камер динамик доод өнцгөөс дагаж, агаарт эргэх хөдөлгөөнийг богино slow motion-оор харуулна. Realistic physics, stable anatomy, dynamic tracking, 9:16."},
 "cutout":{modelSlug:"seedance-2-5-image",category:"effects",prompt:"Эх зураг дахь дүрийн хэмжээг хадгалж, камерыг аажуухан ойртуул. Гол дүрийг цаасан коллаж маягаар тод ирмэгтэй салгаж, олон давхар өнгөт плакат давхарга руу хэмнэлтэй шилжүүл. Editorial cutout aesthetic, crisp graphic shapes."},
 "incline":{modelSlug:"seedance-2-5",category:"effects",prompt:"Хотын урт хонгилын камер жигд урагшилна. Орчны бүх шугам 30 градусаар налж, харин гол дүр тэнцвэрээ хадгалан алхана. Architecture perspective tilt, dramatic lens, seamless cinematic motion."},
 "act-natural":{modelSlug:"seedance-2-5-image",category:"influencer",prompt:"Нэг Монгол дүрийн нүүр, хувцас, арьсны бүтэц өөрчлөгдөхгүй. Кофе шопт найзтайгаа инээж ярин, гараараа жижиг хөдөлгөөн хийнэ. Natural handheld documentary movement, believable reactions, realistic daylight, 9:16."},
 "lacewalker":{modelSlug:"seedance-2-5-image",category:"effects",prompt:"Загварын тайзан дээр алхаж буй Монгол моделийн хөдөлгөөн даавууны торон хээ мэт уран дүрслэлд хувирна. Камер нэг тасралтгүй tracking shot, хувцас ба нүүрний тогтвортой байдал, art-fashion editorial, 9:16."},
 "street-colossus":{modelSlug:"seedance-2-5",category:"cinema",prompt:"Улаанбаатарын орчин үеийн өндөр барилгуудын дунд аварга хэмжээтэй фантастик дүр зогсоно. Хүмүүс алсаас харна. Камер доороос удаанаар дээш tilt хийнэ. Realistic city scale, correct perspective, cinematic wide shot, no text."},
 "selfception":{modelSlug:"seedance-2-5-image",category:"effects",prompt:"Гэрлийн студид нэг дүр өөрийнхөө ижил дүртэй зэрэгцэн гарч ирнэ. Камер дугуй замаар тойрч, бодит дүр ба тусгалуудтай давхар орон зайн дүрслэл үүсгэнэ. Surreal mirror recursion, stable face, one continuous shot."},
 "wild-ride":{modelSlug:"kling-3-standard",category:"cinema",prompt:"Монголын өргөн тал дээгүүр хурдан хөдөлж буй машин, камер түүний хажуугаас тогтвортой tracking хийнэ. Гэнэт overhead drone shot руу зөөлөн шилжинэ. Realistic dust, dynamic but readable action, 9:16 cinematic."},
 "smash-and-grab":{modelSlug:"seedance-2-5",category:"marketing",prompt:"Хар студид байрлах бүтээгдэхүүний савлагааны эргэн тойронд тунгалаг шил мэт график давхарга задран, камер бүтээгдэхүүн рүү хурдан ойртоно. Бүтээгдэхүүний шошго, хэлбэрийг өөрчлөхгүй. Impactful product reveal, 9:16."},
 "object-swap-1":{modelSlug:"genjutsu-object",category:"genjutsu",prompt:"Эх видеоны хөдөлгөөн, байрлал, камер болон хугацааг хадгал. Гол объектын материалыг минимал металл хувилбараар солиж, сүүдэр, тусгал, орчны гэрэлтэй тааруул. Бусад хэсгийг өөрчлөхгүй."},
 "object-swap-2":{modelSlug:"genjutsu-object",category:"genjutsu",prompt:"Бүжгийн хөдөлгөөнийг хэвээр хадгал. Дүрийн хувцсыг орчин үеийн Монгол загвартай editorial хувцсаар солино. Нүүр, гар, камерын хэмнэл, орчны гэрэлтүүлгийг өөрчлөхгүй."},
 "object-swap-3":{modelSlug:"genjutsu-object",category:"genjutsu",prompt:"Бүтээгдэхүүний бичлэгийн хөдөлгөөн, камер, арын дэвсгэрийг хадгал. Төвд байрлах бүтээгдэхүүнийг өөрийн жишиг зурган дахь бүтээгдэхүүнээр солих. Жинхэнэ шошгыг зохиомлоор бүү өөрчил."},
 "object-swap-4":{modelSlug:"genjutsu-object",category:"genjutsu",prompt:"Эх видеоны дүрийн хөдөлгөөн, гар болон орчны физикийг хадгалж, зөвхөн сонгосон объектыг шинэ төрхөөр солих. Realistic compositing, accurate occlusion, unchanged timing."},
 "object-swap-5":{modelSlug:"genjutsu-object",category:"genjutsu",prompt:"Нэг кадрт буй объектыг жишиг зургаар солих, камерын хөдөлгөөн, гэрэлтүүлэг, зургийн гүнийг хэвээр үлдээ. Объектын эргэн тойрны харагдах ирмэг цэвэр байх."},
 "motion-transfer-1":{modelSlug:"genjutsu-motion",category:"genjutsu",prompt:"Жишиг видеоны бүжгийн хэмнэл, хөдөлгөөний чиглэл, камерын замыг хадгал. Шинэ Монгол төрхтэй дүр дээр хөдөлгөөнийг шилжүүл. Дүрийн нүүр, биеийн харьцаа, гарын хөдөлгөөнийг бодитой хадгал."},
 "motion-transfer-2":{modelSlug:"genjutsu-motion",category:"genjutsu",prompt:"Эх клипийн динамик гар, биеийн хөдөлгөөнийг хадгалан шинэ орчин дахь дүр рүү motion transfer хий. Камерын хугацаа, хөдөлгөөний beat болон дүрийн байрлал тогтвортой байна."},
 "motion-transfer-3":{modelSlug:"genjutsu-motion",category:"genjutsu",prompt:"Эх хөдөлгөөнийг шинэ дүрд шилжүүлж, хөлийн хүрэлт, биеийн эргэлт, үсний инерцийг бодит мэт гарга. Original camera timing and clean cinematic tracking."},
 "genjutsu-showcase":{modelSlug:"genjutsu-motion",category:"genjutsu",prompt:"Эх видеоны хөдөлгөөн, камерын зам, хугацааг хадгал. Хөдөлгөөн шилжүүлэх жишиг дүрийн зураг нэмээд шинэ орчин, гэрэлтүүлэгт нэгэн жигд хувирга. Consistent character reference."},
 "product-ad":{modelSlug:"seedance-2-5-image",category:"marketing",prompt:"Өөрийн бүтээгдэхүүний бодит жишиг зургаас хар студид удаан эргэх бүтээгдэхүүний богино видео бүтээ. Бүтээгдэхүүний материал, лого, шошгыг өөрчлөхгүй. Нарийн rim light, цэвэр reflection, 9:16 social product ad composition."},
 "ai-character":{modelSlug:"seedance-2-5-image",category:"influencer",prompt:"Монгол төрхтэй нэг AI дүрийн нүүрний харьцаа, үс, хувцас, арьсны бүтэц тогтвортой. Цэвэр студийн гэрэлтэй нүүрний ойрын кадраас бүтэн бие харагдтал камер ухарна, realistic editorial styling."},
};
const showcaseLinks:Record<string,{modelSlug:string;prompt:string;category:DemoCategory}>={
 marketing:{modelSlug:"seedance-2-5-image",category:"marketing",prompt:creativePrompts["product-ad"].prompt},
 influencer:{modelSlug:"seedance-2-5-image",category:"influencer",prompt:creativePrompts["ai-character"].prompt},
 genjutsu:{modelSlug:"genjutsu-motion",category:"genjutsu",prompt:creativePrompts["genjutsu-showcase"].prompt},
 effects:{modelSlug:"seedance-2-5-image",category:"effects",prompt:creativePrompts["world-morphing"].prompt},
};
export function getCreativePrompt(id:string){return creativePrompts[id]||showcaseLinks[id]||{modelSlug:"seedance-2-5",category:"effects" as DemoCategory,prompt:"Өөрийн зураг эсвэл видеоны гол дүр, орчин, гэрэлтүүлэг, хөдөлгөөн, камерын замыг тодорхойлж, cinematic богино видео бүтээ. Stable identity, smooth transitions, 9:16."};}
const normalizedCategory=(c:string|undefined):DemoCategory=>{
 if(c==="genjutsu"||c==="marketing"||c==="influencer"||c==="cinema")return c;
 return "effects";
};
const originalDemos:CreativeDemo[]=[
 ...trendDemos.filter(d=>d.previewSrc).map(item=>{
   const info=getCreativePrompt(item.id);
   return{id:item.id,title:item.title,description:item.description,badge:item.badge,
    videoUrl:item.previewSrc,poster:item.poster,sourceUrl:item.official,category:info.category,
    modelSlug:info.modelSlug,prompt:info.prompt,use:item.use};
 }),
 ...videoShowcases.filter(item=>item.previewSrc).filter(item=>!trendDemos.some(trend=>trend.previewSrc===item.previewSrc)).map(item=>{
   const info=getCreativePrompt(item.id);
   return{id:"workflow-"+item.id,title:item.title,description:item.description,badge:item.subtitle,
    videoUrl:item.previewSrc!,poster:"",sourceUrl:item.officialHref,category:info.category,
    modelSlug:info.modelSlug,prompt:info.prompt,use:item.useCases.join(" · ")};
 })
];
export function studioDemoHref(item:Pick<CreativeDemo,"modelSlug"|"prompt">) {
 const options=templateSettings(item);
 return "/studio?model="+encodeURIComponent(item.modelSlug)+"&prompt="+encodeURIComponent(item.prompt)
   +"&aspect="+encodeURIComponent(options.aspect)+"&duration="+options.duration
   +("id" in item && typeof item.id==="string"?"&template="+encodeURIComponent(item.id):"");
}
export const recentHiggsfieldIdeas=[
 {id:"bullet-time",title:"Bullet Time",category:"effects" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Монгол модель агаарт хөдөлгөөнгүй мэт үсрэнэ. Камер дүрийн эргэн тойронд 180 градус хурдтай эргэж, үсний ширхэг, хувцас, орчны гэрэл нь бодит харагдана. Bullet-time fashion commercial, 9:16.",
  desc:"Higgsfield-ийн 2026 оны шинэ viral preset. RAVS дээр яг ижил эффект баталгаатай биш."},
 {id:"fallen-angel",title:"Fallen Angel",category:"cinema" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Манантай уулын оройд далавчтай уран зөгнөлт дүр зөөлөн газардана. Low-angle dolly-in, dramatic clouds, volumetric sunbeams, slow-motion cinematic look, 16:9.",
  desc:"2026 оны шинэ viral preset-ийн санаа. Жишээ бичлэгийг админ албан эх сурвалжаас зөвшөөрөлтэй импортолсны дараа тоглуулна."},
 {id:"agamemnon",title:"Agamemnon",category:"cinema" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Кино театрын том дэлгэцнээс эртний домгийн дайчин орчин үеийн бодит ертөнцөд алхаж гарч ирнэ. Epic cinematic theater reveal, dramatic low-angle tracking, realistic light spill, 16:9.",
  desc:"2026 оны албан ёсны шинэ viral preset: epic theater reveal."},
 {id:"cyclope",title:"Cyclope",category:"cinema" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Сонгодог сюрреал уран зургийн анхны бүтэц хадгалагдана. Дэлгэц хуваагдаж, дээд хэсэгт зураг доторх домгийн аварга дүр зөөлөн амилна. Living painting, realistic gallery texture, 9:16.",
  desc:"2026 оны албан ёсны living-painting preset."},
 {id:"pearl-earring",title:"Pearl Earring",category:"influencer" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Сувдан ээмэгтэй сонгодог хөргийн уур амьсгалыг хүндэтгэсэн редакцын видео. Доод талд уран зургийн жишиг, дээд талд Монгол модель зөөлөн эргэн харах, Renaissance studio lighting, split screen 9:16.",
  desc:"Сонгодог хөрөг зургийг амьдруулсан split-screen шинэ viral preset."},
 {id:"monet-muse",title:"Monet Muse",category:"cinema" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Импрессионист цэцэрлэгийн зургийн доор анхны зураг байрлана. Дээд хэсэгт цэцэг, усан мандал, хувцас аажмаар бодит видео болон амилна. Painterly cinematic transition, two-panel 9:16.",
  desc:"Living-painting төрлийн шинэ preset; хөдөлгөөнт жишээ баталгаажаагүй."},
 {id:"argus",title:"Argus",category:"cinema" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Грекийн домгийн дүрийг уран зургийн үзэсгэлэнгийн хэв маягаар, нэгэн жигд хөдөлгөөнтэй cinematic scene болгож харуул. Ancient myth inspired gallery, careful character framing, dramatic light, 16:9.",
  desc:"2026 оны домог ба сонгодог дүрслэл хосолсон шинэ preset."},
 {id:"lost-in-a-book",title:"Lost in a Book",category:"effects" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Номын хуудсыг эргүүлэхэд цаасны зургууд гурван хэмжээст ертөнц болж амилна. Монгол дүр номын ертөнц рүү алхаж орно. Paper-to-reality transition, cinematic detail, 9:16.",
  desc:"Шинэ viral preset-ийн нэр, албан эх сурвалжид тулгуурласан өөрийн зохиосон prompt."},
 {id:"dolphin-ride",title:"Dolphin Ride",category:"effects" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Нарлаг далайн мандал дээр уран зөгнөлт боловч гэрэл, усны хөдөлгөөн бодит мэт харагдах хөгжилтэй аялал. Дүр далайн гахайтай хамт аялах мэт кадр. Whimsical summer reel, 9:16.",
  desc:"2026 оны боломжгүй аялал/хошин видео чиглэлийн шинэ preset."},
 {id:"penguin-ride",title:"Penguin Ride",category:"effects" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Мөсөн талбай, цасан шуурга, хөгжилтэй сюрреал аялал. Монгол дүр аварга оцон шувуутай хамт мөсөн дээгүүр хөдлөнө. Playful surreal winter reel, consistent character, 9:16.",
  desc:"Шинэ impossible-rides вируслэг богино видео preset."},
 {id:"puffin-ride",title:"Puffin Ride",category:"effects" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Далайн эргийн хадан дээр өнгөлөг бахлуур шувуутай хамт үлгэрийн мэт аялж буй дүр. Камер хажуугаас motion tracking, бодит далайн манан, хошин cinematic Reel, 9:16.",
  desc:"2026 оны шинэ impossible-rides төрлийн албан preset."},
 {id:"skatedog",title:"Skatedog",category:"effects" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Хотын цэцэрлэгт хүрээлэнд дугуйт тэшүүрийн хошин аялал хийж буй нохой ба найзууд. Low tracking shot, crisp daylight, upbeat playful motion, 9:16.",
  desc:"Шинэ хошин хөдөлгөөнтэй viral preset."},
 {id:"pigeons",title:"Pigeons",category:"effects" as DemoCategory,official:"https://higgsfield.ai/effects",
  prompt:"Хотын талбайд эргэн тойронд нисэж буй тагтаануудын хөдөлгөөнтэй хосолсон загварын cinematic Reel. Камер моделийг тойрч, шувуудын нисэлтийн зам жигд, 9:16.",
  desc:"2026 оны шинэ viral preset; жишиг prompt нь RAINY-ийн өөрийн санаа."},
 {id:"urban-cuts",title:"Urban Cuts",category:"effects" as DemoCategory,official:"https://higgsfield.ai/apps/video-editing",
  prompt:"Хотын гудамжинд алхаж буй Монгол модель 4 өөр хувцастай beat-синхрон хурдан кадруудад солигдоно. Camera framing remains consistent, rhythmic transitions, editorial streetwear Reel.",
  desc:"Higgsfield Video Editing-ийн одоогийн бүтээгдэхүүний чиглэл."},
 {id:"product-asmr",title:"Product ASMR",category:"marketing" as DemoCategory,official:"https://higgsfield.ai/apps/ads-products",
  prompt:"Шилэн сүрчигний савны ultra macro кадр, усны дусал, тусгал, савлагааны материалын деталь. Slow controlled dolly, premium studio product ASMR visuals, 9:16.",
  desc:"Higgsfield Ads & Products-ийн бүтээгдэхүүний ASMR чиглэл."},
 {id:"recast",title:"Character Recast",category:"influencer" as DemoCategory,official:"https://higgsfield.ai/apps/camera-motion",
  prompt:"Эх видеоны хөдөлгөөн, камер, хэмнэлийг хадгалж шинэ Монгол төрхтэй дүрийн жишиг зураг ашиглан дүр соль. Stable face, correct hands and clean clothing.",
  desc:"Higgsfield Professional-ийн дүр солих workflow-ийн санаа."},
] as const;

const extraEffects:Record<string,[string,string]>={
 "burning-man": [
  "Галт тусгал",
  "Оройн гудамжинд гол дүрийн өмнө галаас бүтсэн ижил дүр тодорч хөдөлгөөнийг нь дагана"
 ],
 "melting": [
  "Шингэн тусгал",
  "Гялгар баримал аажмаар хайлж шалан дээр гэрэл ойлгосон өнгөт шалбааг болно"
 ],
 "boarding-pass": [
  "Аяллын эхлэл",
  "Онгоцны тасалбарыг камер руу ойртуулж, цонхны цаадах үүлэн дээгүүр нисэх кадрт шилжүүл"
 ],
 "monster-dab": [
  "Аварга зочин",
  "Хотын талбайд үүлнээс үлгэрийн аварга амьтан бууж ирээд бүжгийн хөгжилтэй хөдөлгөөн хийнэ"
 ],
 "lidar": [
  "Цэгэн орон зай",
  "Камер хазайхад гудамжны барилгууд гэрэлтсэн цэгэн тор болон хувирна"
 ],
 "architecture-wave": [
  "Барилгын давалгаа",
  "Гол дүр тайван алхах зуур хоёр талын барилгын фасад давалгаа мэт нугарна"
 ],
 "clones": [
  "Олон дүр",
  "Камерыг тогтвортой байрлуулж, гол дүрийн ижил хувилбаруудыг кадрын өөр хэсгүүдэд ээлжлэн алхуулах"
 ],
 "scrapbook-collage": [
  "Дурсамжийн эвлүүлэг",
  "Төв хөргийг тойрон цаасан хүрээтэй зургууд нэг нэгээр давхарлан гарна"
 ],
 "stop-world": [
  "Цаг зогсох мөч",
  "Орчин бүхэлдээ царцаж, ганц хүн хөдөлгөөнгүй олны дундуур алхана"
 ],
 "earth-zoom-exported": [
  "Сансраас хот руу",
  "Дэлхийн тойрог замаас үүл нэвтлэн Улаанбаатарын төв талбай хүртэл тасралтгүй ойрт"
 ],
 "comic": [
  "Зурагт түүх",
  "Хөдөлгөөн бүрийг тод хүрээтэй зурагт номын нүд болгон хувиргаж, дараагийн кадрт хурдан шилжүүл"
 ],
 "frozen-in-motion": [
  "Агаарт тогтсон агшин",
  "Үсэрсэн хүн агаарт тогтож, явган хүмүүс цаана нь хэвийн алхана"
 ],
 "infinite-clones": [
  "Төгсгөлгүй цуваа",
  "Өргөн кадрт нэг хүн ар араасаа олширч, алсад үргэлжлэх цуваа үүсгэнэ"
 ],
 "vanish": [
  "Алга болох",
  "Дүр гэнэт алга болж хувцас нь таталцлын дагуу газарт унана"
 ],
 "particles": [
  "Гэрэлт тоосонцор",
  "Бүтээгдэхүүнийг тойрон алтлаг гэрлийн ширхэгүүд дээш хөвж ирмэгийг гэрэлтүүлнэ"
 ],
 "mighty-fighter-exported": [
  "Манан дундах баатар",
  "Манант талд хуягт баатар эргэн харж, хуяг дээрх усны дусал гялалзана"
 ],
 "windows": [
  "Давхар цонх",
  "Хөргийн жижиг хэсгүүд өнгөт цонхонд нээгдэж давхарлаад нэг зураг болно"
 ],
 "canvas": [
  "Зотон зураг",
  "Багсны мөрөөр хөрөг тодорч, будгийн зузаан бүтэц хажуугийн гэрэлд харагдана"
 ],
 "fairytale-castle-exported": [
  "Үлгэрийн цайз",
  "Бүрэнхий талын тахир жимээр камер урагшилж алсад гэрэлт цайз, салют тодорно"
 ],
 "tracking": [
  "Хөдөлгөөний мөр",
  "Дүрийн гарын хөдөлгөөнийг нарийн цагаан шугам, цэг бүхий графикаар дагуул"
 ],
 "superstar": [
  "Цэнгэлдэхийн од",
  "Олон хүний гар утасны гэрлийн цаана аварга дэлгэц дээр гол дүрийн хөрөг гарна"
 ],
 "lsd": [
  "Өнгийн урсгал",
  "Хөргийг тойрон тод өнгийн долгионууд хөвж, хөдөлгөөний мөрийг будна"
 ],
 "blue-depth-exported": [
  "Усан хана",
  "Гудамжинд гүн цэнхэр усан хана тогтож, дотор нь загас удаанаар сэлнэ"
 ],
 "palette": [
  "Будгийн палитр",
  "Дүрсний өнгийг гар будгийн толбо болгон задалж дараагийн кадрт дахин нэгтгэ"
 ],
 "moonwalk-exported": [
  "Сарны аялал",
  "Сарны гадарга дээр аялагч хөнгөн үсрэн алхаж цаана нь дэлхий мандана"
 ]
};
const previews:Record<string,[string,string]>={
 "burning-man": [
  "https://cdn.higgsfield.ai/viral_hub/c370022d-d99a-4cff-bb35-9d73b7a3a95d.mp4",
  "https://cdn.higgsfield.ai/viral_hub/a1560137-597c-455a-be9e-9622cccf76a3.webp"
 ],
 "melting": [
  "https://cdn.higgsfield.ai/viral_hub/f661157c-af00-46f7-8b7c-6a7ae711ef98.mp4",
  "https://cdn.higgsfield.ai/viral_hub/6ecca888-1780-46ae-a86d-a05b69b2fe34.webp"
 ],
 "boarding-pass": [
  "https://cdn.higgsfield.ai/viral_hub/dcd67e05-0b1e-4475-9b6c-3f96e69c5384.mp4",
  "https://cdn.higgsfield.ai/viral_hub/45c263b5-7820-423c-97b5-c383e25e9ff9.webp"
 ],
 "monster-dab": [
  "https://cdn.higgsfield.ai/viral_hub/0ab0fb19-95df-44c7-9b92-6804122e02ff.mp4",
  "https://cdn.higgsfield.ai/viral_hub/afd75c6a-1880-4cc0-bab9-576c4d1e7ff1.webp"
 ],
 "lidar": [
  "https://cdn.higgsfield.ai/viral_hub/9a8e4804-9e49-4a3b-8087-021ba9b447cf.mp4",
  "https://cdn.higgsfield.ai/viral_hub/b703fc00-16e8-4036-acc2-6519ab82bf03.webp"
 ],
 "architecture-wave": [
  "https://cdn.higgsfield.ai/viral_hub/0cc7ac70-a981-406b-aac6-1d9fcc06e218.mp4",
  "https://cdn.higgsfield.ai/viral_hub/13b4a006-8897-46d0-a00a-bcf3a4851c0d.webp"
 ],
 "clones": [
  "https://cdn.higgsfield.ai/viral_hub/9cedf121-64a9-4eb9-88e9-608844ff1929.mp4",
  "https://cdn.higgsfield.ai/viral_hub/e56a428d-6795-49f2-a456-6457ce90b346.webp"
 ],
 "scrapbook-collage": [
  "https://cdn.higgsfield.ai/viral_hub/84f761d0-2033-417f-aee0-a2029cfb78fe.mp4",
  "https://cdn.higgsfield.ai/viral_hub/9a24d748-3552-4c01-ad2c-38d547feb16e.webp"
 ],
 "stop-world": [
  "https://cdn.higgsfield.ai/viral_hub/fd94af6b-adf5-4eb2-90f7-22e92e34bb5a.mp4",
  "https://cdn.higgsfield.ai/viral_hub/4421b2a7-66f8-474d-9019-da309ab8fd37.webp"
 ],
 "agamemnon": [
  "https://cdn.higgsfield.ai/viral_hub/99017935-54a8-4d3a-9fd6-445710265fac.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/0fdf936f-797b-4860-8b0d-474b06c27890.webp"
 ],
 "earth-zoom-exported": [
  "https://cdn.higgsfield.ai/viral_hub_preset/d1b7d148-46a1-4e57-b808-4af2e8c823f1.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/821f48ad-f4c6-4313-9300-7dc4abf5ffc3.webp"
 ],
 "fallen-angel": [
  "https://cdn.higgsfield.ai/viral_hub/67a78431-c90b-4aa5-95c4-9069da87a173.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/bf88335c-084a-498a-8e16-c1d8dbe23edc.webp"
 ],
 "bullet-time": [
  "https://cdn.higgsfield.ai/viral_hub/08dad223-9baf-4d51-a07d-07062cf392d9.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/30e317bf-1388-4988-858b-eaf8e3636671.webp"
 ],
 "comic": [
  "https://cdn.higgsfield.ai/mixed_media_preset/b2836797-7dc2-481c-8929-abc1ddbbb891.mp4",
  "https://cdn.higgsfield.ai/mixed_media_preset/94ca24cf-0bc5-48da-9d70-461b0b83d93a.webp"
 ],
 "cyclope": [
  "https://cdn.higgsfield.ai/viral_hub/0d976da5-3f6d-4322-96e0-d2c31818934f.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/09eae891-c6a4-45e9-b9e1-d47391372256.webp"
 ],
 "frozen-in-motion": [
  "https://cdn.higgsfield.ai/viral_hub/59c46689-f756-4843-b298-f34b9761187e.mp4",
  "https://cdn.higgsfield.ai/viral_hub/4bd4d456-d335-42da-b6ca-d0d8b8dffcea.webp"
 ],
 "infinite-clones": [
  "https://cdn.higgsfield.ai/viral_hub/04df3d28-67de-464a-9426-55568d4ee55c.mp4",
  "https://cdn.higgsfield.ai/viral_hub/a54ccc43-8866-4b56-89ba-35f199ab977f.webp"
 ],
 "vanish": [
  "https://cdn.higgsfield.ai/viral_hub/d63d47dd-d00f-42c8-9c45-9bddd3df7a38.mp4",
  "https://cdn.higgsfield.ai/viral_hub/a9944d26-47dc-463f-b4d6-446c371ae2f7.webp"
 ],
 "particles": [
  "https://cdn.higgsfield.ai/mixed_media_preset/27b85cfd-0747-4375-969f-b93eb9da19de.mp4",
  "https://cdn.higgsfield.ai/mixed_media_preset/8376156c-dd55-4321-b3af-5f808eb71b8f.webp"
 ],
 "mighty-fighter-exported": [
  "https://cdn.higgsfield.ai/viral_hub_preset/e68f7c19-0247-4832-9c7f-98807635b6bd.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/df011157-4e01-416f-ab0f-2fce85b7fd3e.webp"
 ],
 "windows": [
  "https://cdn.higgsfield.ai/viral_hub/a247a841-8eab-4021-b34a-50ae15dd289e.mp4",
  "https://cdn.higgsfield.ai/viral_hub/33fbee41-8c5b-4ac8-9c77-b65f25dad5a9.webp"
 ],
 "canvas": [
  "https://cdn.higgsfield.ai/mixed_media_preset/ecdb540e-d1d6-4562-b29f-0bafe2961cdf.mp4",
  "https://cdn.higgsfield.ai/mixed_media_preset/3792173a-6073-43ac-bffb-22cda9ffa9a0.webp"
 ],
 "pigeons": [
  "https://cdn.higgsfield.ai/viral_hub/95e80ebb-98d7-41d6-ad33-e81d405d9400.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/12f59342-3468-4dbf-8d4c-e6c28cedba35.webp"
 ],
 "fairytale-castle-exported": [
  "https://cdn.higgsfield.ai/viral_hub/1afef4f9-70ec-44ab-b8b3-8ba5c2c286fa.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/edf4cda5-ea89-43c0-a376-53f97d0905b8.webp"
 ],
 "tracking": [
  "https://cdn.higgsfield.ai/mixed_media_preset/c694ed05-d2b0-4850-a1e9-2b90dcee95d8.mp4",
  "https://cdn.higgsfield.ai/mixed_media_preset/e2ec7f9e-a599-4569-a1d7-4342da9479c3.webp"
 ],
 "superstar": [
  "https://cdn.higgsfield.ai/viral_hub/69352fc9-6a72-4197-b13d-969d906512ce.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/df7c908c-ca28-4161-ba3e-1118405cb742.webp"
 ],
 "pearl-earring": [
  "https://cdn.higgsfield.ai/viral_hub/1565d8db-fefe-4934-a7e5-1f3800df0419.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/00e18824-2297-42c3-bc92-e7cdba5e0f0e.webp"
 ],
 "lsd": [
  "https://cdn.higgsfield.ai/mixed_media_preset/f2163456-4099-4b1e-9f62-2d4953d2b7bf.mp4",
  "https://cdn.higgsfield.ai/mixed_media_preset/e4f288a5-8d1a-4844-8958-80d3176d4b95.webp"
 ],
 "skatedog": [
  "https://cdn.higgsfield.ai/viral_hub/15dce7ac-b95d-4829-849b-bd81d3940411.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/7f19a017-f0b6-4d73-ae97-34ac31ffdcdd.webp"
 ],
 "blue-depth-exported": [
  "https://cdn.higgsfield.ai/viral_hub_preset/429f29f6-8cfb-4a2d-8fde-3f3db4c8c658.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/218629b5-2e80-491d-9728-26f002cde57d.webp"
 ],
 "palette": [
  "https://cdn.higgsfield.ai/mixed_media_preset/26bed71d-7789-4a45-8d95-7c01f1474ca1.mp4",
  "https://cdn.higgsfield.ai/mixed_media_preset/08178a2a-f0bf-4f95-b5ae-8e48fc8015e0.webp"
 ],
 "moonwalk-exported": [
  "https://cdn.higgsfield.ai/viral_hub_preset/f67251d5-9830-4435-9feb-aa3b54515f30.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/910a617a-3448-4b37-97fa-1c3498942784.webp"
 ],
 "lost-in-a-book": [
  "https://cdn.higgsfield.ai/viral_hub/fc52785d-4f15-4835-a4a0-003aa7c8ac88.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/70bea515-8d6d-4259-bf4d-16e2ffa5b27e.webp"
 ],
 "puffin-ride": [
  "https://cdn.higgsfield.ai/viral_hub/4616788e-abf2-45fd-bbde-23a92100ef70.mp4",
  "https://cdn.higgsfield.ai/viral_hub/45b743df-efc2-4adb-a6f8-3b7307b6e56f.webp"
 ],
 "dolphin-ride": [
  "https://cdn.higgsfield.ai/viral_hub/b9e49ad8-6009-44cc-84c4-06cd3ea71e24.mp4",
  "https://cdn.higgsfield.ai/viral_hub/a3dcbc54-3e2c-4d20-9787-a38f2f4becaf.webp"
 ],
 "monet-muse": [
  "https://cdn.higgsfield.ai/viral_hub/c1782da6-1348-4f62-90a0-24c9ed57da91.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/2a172c8c-3e5c-4c91-adaf-8d06bc401e53.webp"
 ],
 "argus": [
  "https://cdn.higgsfield.ai/viral_hub/b69c6fa1-ca41-4c26-9237-f59682eb991f.mp4",
  "https://cdn.higgsfield.ai/viral_hub_preset/deb3c3bb-83d3-43f0-91d8-2386512fcb5d.webp"
 ],
 "penguin-ride": [
  "https://cdn.higgsfield.ai/viral_hub/b7ca03e3-5105-45e2-a674-f4e13d0f071c.mp4",
  "https://cdn.higgsfield.ai/viral_hub/136849ff-2aeb-4b69-b5ab-78d93d0df5c0.webp"
 ],
 "recast": [
  "https://cdn.higgsfield.ai/application_main/16af5e9e-270f-4b0f-b1c2-0c448c5d31ef.mp4",
  "https://cdn.higgsfield.ai/application_main/e184f451-2a79-443f-8e17-d7b24e0d2e21.webp"
 ],
 "urban-cuts": [
  "https://cdn.higgsfield.ai/application_main/57b32b6b-93e0-4d47-976a-e698b3e99933.mp4",
  "https://cdn.higgsfield.ai/application_main/95457a9a-e2e7-4c7f-a9b9-f0ef0e8ea38e.webp"
 ],
 "product-asmr": [
  "https://cdn.higgsfield.ai/application_main/dfe1b41b-2b58-4cf3-aa0d-fda4ebbaae19.mp4",
  "https://cdn.higgsfield.ai/application_main/0a7885d1-9584-4a31-b3eb-edc37b303ecb.webp"
 ]
};
const additions=Object.entries(previews).map(([id,[videoUrl,poster]]):CreativeDemo=>{
 const idea=recentHiggsfieldIdeas.find(i=>i.id===id);
 const [label,action]=extraEffects[id]||[];
 const prompt=idea?.prompt||action+". Гол дүрийн төрх, гэрлийн чиглэлийг хадгалж, хөдөлгөөнийг зөөлөн дуусга.";
 const app=["recast","product-asmr","urban-cuts"].includes(id);
 return {id,videoUrl,poster,title:idea?.title||label,prompt,description:action||prompt.split(". ")[0],
  sourceUrl:app?"https://higgsfield.ai/apps":"https://higgsfield.ai/effects/examples/"+id,
  category:idea?.category||(id==="particles"?"marketing":id.includes("exported")?"cinema":"effects"),
  modelSlug:id==="recast"?"genjutsu-motion":id==="product-asmr"?"bytedance-seedance-2-6-image-to-video":"bytedance-seedance-2-6-flash-text-to-video",
  badge:"ШИНЭ",use:idea?.title||label};
});
export const curatedCreativeDemos=[...originalDemos,...additions]
 .filter((item,index,all)=>all.findIndex(other=>other.videoUrl===item.videoUrl)===index);
export function templateSettings(item:Pick<CreativeDemo,"prompt"|"modelSlug">){
 const aspect=item.prompt.match(/\b(9:16|16:9|1:1)\b/)?.[1]||"9:16";
 return {aspect,duration:5};
}
export const categoryLabels:Record<DemoCategory,string>={effects:"Эффект",genjutsu:"Дүр солих",cinema:"Кино",marketing:"Зар",influencer:"Хөрөг"};
