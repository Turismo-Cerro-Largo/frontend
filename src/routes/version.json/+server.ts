import { json } from '@sveltejs/kit';
import { VERCEL_GIT_COMMIT_SHA, VERCEL_URL } from '$app/env/private';

/** Atiende la peticion GET de esta ruta desde el servidor y devuelve su respuesta HTTP. */
export const GET = () => {
    return json(
        { commit: VERCEL_GIT_COMMIT_SHA, deployment: VERCEL_URL },
        {
            status: /^[a-f0-9]{40}$/.test(VERCEL_GIT_COMMIT_SHA) && VERCEL_URL ? 200 : 503,
            headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' },
        }
    );
};
