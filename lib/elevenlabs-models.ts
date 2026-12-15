export const speechModels = [
  {id:"eleven_v4",label:"Eleven v4 · Expressive"},
  {id:"eleven_v4_turbo",label:"Eleven v4 Turbo"},
  {id:"eleven_v3",label:"Eleven v3"},
  {id:"eleven_multilingual_v2",label:"Multilingual v2"},
  {id:"eleven_flash_v2_5",label:"Flash v2.5"},
] as const;
export const audioModels = {speech:speechModels,sfx:[{id:"eleven_text_to_sound_v3",label:"Sound Effects v3"}],music:[{id:"music_v2_5",label:"Music v2.5"},{id:"music_v2",label:"Music v2"}]} as const;
