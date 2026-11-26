import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from './config/env.js';

const useS3 = Boolean(env.S3_BUCKET && env.S3_REGION);
const s3 = useS3 ? new S3Client({ region: env.S3_REGION, endpoint: env.S3_ENDPOINT, forcePathStyle: Boolean(env.S3_ENDPOINT), credentials: env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY ? { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY } : undefined }) : null;

export function makeStorageKey(userId: string, originalName: string): string {
  const ext = path.extname(originalName).toLowerCase() === '.pdf' ? '.pdf' : '';
  return `private/resumes/${userId}/${randomUUID()}${ext}`;
}
export async function putPrivateObject(key: string, data: Buffer): Promise<void> {
  if (s3 && env.S3_BUCKET) { await s3.send(new PutObjectCommand({ Bucket: env.S3_BUCKET, Key: key, Body: data, ContentType: 'application/pdf', ServerSideEncryption: 'AES256' })); return; }
  const target = path.resolve(env.UPLOAD_DIR, key); await mkdir(path.dirname(target), { recursive: true }); await writeFile(target, data, { mode: 0o600 });
}
export async function readPrivateObject(key: string): Promise<Buffer> {
  if (s3 && env.S3_BUCKET) { const response = await s3.send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key })); return Buffer.from(await response.Body!.transformToByteArray()); }
  return readFile(path.resolve(env.UPLOAD_DIR, key));
}
export async function removePrivateObject(key: string): Promise<void> {
  if (s3 && env.S3_BUCKET) { await s3.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key })); return; }
  try { await unlink(path.resolve(env.UPLOAD_DIR, key)); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
}
export async function signedPrivateUrl(key: string): Promise<string | null> {
  if (!s3 || !env.S3_BUCKET) return null;
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }), { expiresIn: 60 });
}
