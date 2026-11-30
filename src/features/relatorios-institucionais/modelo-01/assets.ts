const assets=import.meta.glob('./assets/*.jpg',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export const asset=(name:string)=>assets[`./assets/${name}.jpg`];
