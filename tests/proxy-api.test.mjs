import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import middleware from '../middleware.ts';
import { origenApi } from '../src/lib/server/origen-api.ts';

test('SSR y proxy cambian juntos al modificar solamente API_URL', async () => {
    const anterior = process.env.API_URL;
    try {
        for (const origen of ['https://backend-a.example', 'https://backend-b.example']) {
            process.env.API_URL = origen;
            for (const ruta of ['/api/eventos?pagina=2', '/api/auth/check', '/api/archivos/publicos/foto.jpg']) {
                const respuesta = await middleware(new Request(`https://frontend.example${ruta}`, {
                    headers: { cookie: 'session=prueba', authorization: 'Bearer prueba' }
                }));
                assert.equal(respuesta.headers.get('x-middleware-rewrite'), `${origenApi(process.env.API_URL)}${ruta}`);
                assert.equal(respuesta.headers.get('x-middleware-request-cookie'), 'session=prueba');
                assert.equal(respuesta.headers.get('x-middleware-request-authorization'), 'Bearer prueba');
            }
        }
        const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url)));
        assert.deepEqual(config.proxy.matcher, ['/api/:path*']);
        assert.equal(config.rewrites, undefined);
    } finally {
        if (anterior === undefined) delete process.env.API_URL;
        else process.env.API_URL = anterior;
    }
});

test('login conserva la firma de IP y reemplaza las cabeceras falsificadas', async () => {
    const anterior = { ...process.env };
    try {
        process.env.API_URL = 'https://backend-b.example';
        process.env.PROXY_IP_SECRET = 'secreto-exclusivo-de-pruebas-123456789';
        const request = new Request('https://frontend.example/api/auth/login?origen=web', {
            method: 'POST', body: '{"email":"prueba@example.com"}',
            headers: { 'x-real-ip': '192.0.2.10', 'x-cl360-ip': 'falsa',
                'x-cl360-ip-time': '0', 'x-cl360-ip-signature': 'falsa',
                'content-type': 'application/json', cookie: 'state=oauth', origin: 'https://frontend.example' }
        });
        const respuesta = await middleware(request);
        assert.equal(respuesta.headers.get('x-middleware-rewrite'), 'https://backend-b.example/api/auth/login?origen=web');
        const ip = respuesta.headers.get('x-middleware-request-x-cl360-ip');
        const tiempo = respuesta.headers.get('x-middleware-request-x-cl360-ip-time');
        assert.equal(ip, '192.0.2.10');
        assert.equal(respuesta.headers.get('x-middleware-request-x-cl360-ip-signature'),
            createHmac('sha256', process.env.PROXY_IP_SECRET).update(`${tiempo}\n${ip}\nPOST\n/api/auth/login`).digest('hex'));
        assert.equal(respuesta.headers.get('x-middleware-request-origin'), 'https://frontend.example');
        assert.equal(respuesta.headers.get('x-middleware-request-cookie'), 'state=oauth');
        assert.equal(await request.text(), '{"email":"prueba@example.com"}');
    } finally {
        for (const key of ['API_URL', 'PROXY_IP_SECRET']) {
            if (anterior[key] === undefined) delete process.env[key]; else process.env[key] = anterior[key];
        }
    }
});

test('sin configuración válida falla cerrado y las peticiones normales no exigen clave de autenticación', async () => {
    const anterior = { ...process.env };
    try {
        for (const valor of ['', 'http://backend.example', 'https://usuario:clave@backend.example', 'https://backend.example/api', 'https://backend.example/?destino=otro']) {
            process.env.API_URL = valor;
            assert.throws(() => origenApi(valor));
            assert.equal((await middleware(new Request('https://frontend.example/api/eventos'))).status, 503);
        }
        process.env.API_URL = 'https://backend.example';
        delete process.env.PROXY_IP_SECRET;
        const respuesta = await middleware(new Request('https://frontend.example/api/eventos', {
            headers: { 'x-cl360-ip': 'falsa', 'x-cl360-ip-time': '0', 'x-cl360-ip-signature': 'falsa' }
        }));
        assert.equal(respuesta.headers.get('x-middleware-rewrite'), 'https://backend.example/api/eventos');
        assert.equal(respuesta.headers.has('x-middleware-request-x-cl360-ip'), false);
        assert.equal((await middleware(new Request('https://frontend.example/api/auth/login', { method: 'POST' }))).status, 503);
    } finally {
        for (const key of ['API_URL', 'PROXY_IP_SECRET']) {
            if (anterior[key] === undefined) delete process.env[key]; else process.env[key] = anterior[key];
        }
    }
});
