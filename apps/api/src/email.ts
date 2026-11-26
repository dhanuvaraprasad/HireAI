import nodemailer from 'nodemailer';
import { env } from './config/env.js';

export function emailConfigured():boolean{return Boolean(env.EMAIL_HOST&&env.EMAIL_FROM);}
export async function sendAccountEmail(to:string,subject:string,text:string):Promise<void>{
 if(!emailConfigured())throw new Error('Email delivery is not configured. Set EMAIL_HOST and EMAIL_FROM.');
 const transporter=nodemailer.createTransport({host:env.EMAIL_HOST,port:env.EMAIL_PORT,secure:env.EMAIL_SECURE==='true',auth:env.EMAIL_USER?{user:env.EMAIL_USER,pass:env.EMAIL_PASSWORD}:undefined});
 await transporter.sendMail({from:env.EMAIL_FROM,to,subject,text});
}
