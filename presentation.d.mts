type K={canonicalId:string;categoryId:string;ko:string;order:number};
type T={ko:string;pronunciation:string;ja:string;romaji:string;aliases?:string[]};
type Policy={attacks:string[];techniques:string[];mapping:Record<string,{attack:string;tech:string;attackFilter:string}>};
export type Relation={id:number;from:string;to:string};
export const categoryOrder:string[];
export function createPresentation<A extends K>(data:{kata:A[];terms:T[]},policy:Policy):{of:(k:A)=>{attack:string;tech:string;attackFilter:string};techOf:(k:A)=>string;attackOf:(k:A)=>string;order:(rows:A[])=>A[];techniques:(rows:A[])=>string[];filter:(rows:A[],c:string,a:string,t:string)=>A[];groups:(rows:A[])=>{id:string;title:string;rows:A[]}[];orderExam:<E extends {canonicalId?:string|null}>(rows:E[])=>E[];relations:(pairs:string[][],q:string)=>Relation[];related:(label:string)=>A[]};
