import type { RequestHandler } from './$types';

/** Atiende la peticion GET de esta ruta desde el servidor y devuelve su respuesta HTTP. */
export const GET: RequestHandler = ({ url }) => {
    return new Response(
        [
            'User-agent: *',
            'Disallow: /administrador',
            'Disallow: /organizador',
            'Disallow: /turista',
            `Sitemap: ${new URL('/sitemap.xml', url.origin)}`,
            '',
        ].join('\n'),
        { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
};
