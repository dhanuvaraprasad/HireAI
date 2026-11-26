export type Role = 'candidate' | 'recruiter' | 'admin';
export interface User { id:string; fullName:string; email:string; role:Role; headline?:string; location?:string; skills?:string[]; experienceLevel?:string; preferredTitles?:string[]; preferredLocations?:string[]; companyName?:string; companyWebsite?:string; companyDescription?:string; companyIndustry?:string; designation?:string; links?:Record<string,string>; status?:string; createdAt?:string }
let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
export const setAccessToken = (token: string | null) => { accessToken = token; };
export const getAccessToken = () => accessToken;
async function renew(): Promise<string|null> {
  if (!refreshPromise) refreshPromise = fetch('/api/v1/auth/refresh',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'}}).then(async r=>{if(!r.ok)return null;const payload=await r.json() as {data:{accessToken:string}};accessToken=payload.data.accessToken;return accessToken;}).catch(()=>null).finally(()=>{refreshPromise=null;});
  return refreshPromise;
}
export async function api<T>(path:string, options:RequestInit = {}):Promise<T>{
  const headers=new Headers(options.headers);if(!(options.body instanceof FormData)&&options.body)headers.set('Content-Type','application/json');if(accessToken)headers.set('Authorization',`Bearer ${accessToken}`);
  const send=()=>fetch(path.startsWith('/api/')?path:`/api/v1${path}`,{...options,headers,credentials:'include'});
  let response=await send();if(response.status===401&&!path.includes('/auth/')){const token=await renew();if(token){headers.set('Authorization',`Bearer ${token}`);response=await send();}}
  if(response.status===204)return undefined as T;
  const body=await response.json().catch(()=>({error:{message:'The server returned an unreadable response.'}})) as {data?:T;pagination?:unknown;unreadCount?:number;error?:{message?:string;code?:string}};
  if(!response.ok)throw new Error(body.error?.message??`Request failed (${response.status})`);
  if(Array.isArray(body.data))return body as T;
  if(body.data!==undefined)return body.data;
  return body as T;
}
export async function rawApi<T>(path:string, options:RequestInit = {}):Promise<{data:T;accessToken?:string}>{
 const headers=new Headers(options.headers);if(options.body)headers.set('Content-Type','application/json');const response=await fetch(`/api/v1${path}`,{...options,headers,credentials:'include'});const body=await response.json() as {data:T;accessToken?:string;error?:{message?:string}};if(!response.ok)throw new Error(body.error?.message??'Request failed');if(body.accessToken)setAccessToken(body.accessToken);return body;
}
