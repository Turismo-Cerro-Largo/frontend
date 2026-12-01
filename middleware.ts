import { ipAddress } from '@vercel/functions';
import { rewrite } from '@vercel/functions/middleware';
import { origenApi } from './src/lib/server/origen-api.js';

declare const process: { env: Record<string, string | undefined> };

/** Reenvia la API al Worker y firma la IP de los POST de autenticacion con la clave privada compartida. */
export default async function middleware(request: Request) {
    let origen: string;
    try {
        origen = origenApi(process.env.API_URL);
    } catch {
        return new Response('Servicio no disponible', { status: 503 });
    }
    const url = new URL(request.url);
    const destino = new URL(origen);
    destino.pathname = url.pathname;
    destino.search = url.search;
    const headers = new Headers(request.headers);
    headers.delete('x-cl360-ip');
    headers.delete('x-cl360-ip-time');
    headers.delete('x-cl360-ip-signature');
    if (
        request.method !== 'POST' ||
        !(url.pathname === '/api/auth' || url.pathname.startsWith('/api/auth/'))
    ) {
        return rewrite(destino, { request: { headers } });
    }
    const secret = process.env.PROXY_IP_SECRET;
    const ip = ipAddress(request);
    if (!secret || secret.length < 32 || !ip) {
        return new Response('Servicio no disponible', { status: 503 });
    }
    const timestamp = String(Date.now());
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        encoder.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const signature = await crypto.subtle.sign(
        'HMAC',
        key,
        encoder.encode(`${timestamp}\n${ip}\n${request.method}\n${url.pathname}`)
    );
    headers.set('x-cl360-ip', ip);
    headers.set('x-cl360-ip-time', timestamp);
    headers.set(
        'x-cl360-ip-signature',
        Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, '0')).join('')
    );
    return rewrite(destino, { request: { headers } });
}
