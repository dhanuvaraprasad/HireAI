import { createContext,useContext,useEffect,useMemo,useState,type ReactNode } from 'react';
import { api,rawApi,setAccessToken,type User } from './lib/api.js';

type AuthValue={user:User|null;loading:boolean;login:(email:string,password:string)=>Promise<void>;register:(input:{fullName:string;email:string;password:string;role:'candidate'|'recruiter'})=>Promise<string|undefined>;logout:()=>Promise<void>;refreshUser:()=>Promise<void>};
const AuthContext=createContext<AuthValue|null>(null);
export function AuthProvider({children}:{children:ReactNode}){const[user,setUser]=useState<User|null>(null);const[loading,setLoading]=useState(true);
 const refreshUser=async()=>{const profile=await api<User>('/auth/me');setUser(profile);};
 useEffect(()=>{fetch('/api/v1/auth/refresh',{method:'POST',credentials:'include'}).then(async r=>{if(!r.ok)return;const body=await r.json() as {data:{accessToken:string;user:User}};setAccessToken(body.data.accessToken);setUser(body.data.user);}).catch(()=>undefined).finally(()=>setLoading(false));},[]);
 const value=useMemo<AuthValue>(()=>({user,loading,login:async(email,password)=>{const body=await rawApi<{user:User;accessToken:string}>('/auth/login',{method:'POST',body:JSON.stringify({email,password})});setAccessToken(body.data.accessToken);setUser(body.data.user);},register:async(input)=>{const body=await rawApi<{user:User;accessToken:string;verificationToken?:string}>('/auth/register',{method:'POST',body:JSON.stringify(input)});setAccessToken(body.data.accessToken);setUser(body.data.user);return body.data.verificationToken;},logout:async()=>{await api('/auth/logout',{method:'POST'}).catch(()=>undefined);setAccessToken(null);setUser(null);},refreshUser}),[user,loading]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error('useAuth must be used inside AuthProvider');return value;}
