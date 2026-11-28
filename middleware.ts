import { ipAddress } from '@vercel/functions';
import { next } from '@vercel/functions/middleware';

declare const process: { env: Record<string, string | undefined> };

export const config = { matcher: ['/api/auth/:path*'] };

export default async function middleware(request: Request) {
    if (request.method !== 'POST') return next();
    const secret = process.env.PROXY_IP_SECRET;
    const ip = ipAddress(request);
    if (!secret || secret.length < 32 || !ip) {
        return new Response('Servicio no disponible', { status: 503 });
    }
    const url = new URL(request.url);
    const timestamp = String(Date.now());
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}\n${ip}\n${request.method}\n${url.pathname}`));
    const headers = new Headers(request.headers);
    headers.set('x-cl360-ip', ip);
    headers.set('x-cl360-ip-time', timestamp);
    headers.set('x-cl360-ip-signature', Array.from(new Uint8Array(signature), b => b.toString(16).padStart(2, '0')).join(''));
    return next({ request: { headers } });
}
