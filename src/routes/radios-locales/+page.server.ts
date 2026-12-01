import { dev } from '$app/env';
import { radiosDeCerroLargo } from '#lib/server/radios.ts';
import type { PageServerLoad } from './$types';

/** Prepara los datos o la redireccion de la pagina antes de renderizar su contenido. */
export const load: PageServerLoad = async ({ fetch, url }) => {
    return {
        radios: await radiosDeCerroLargo(fetch),
        canonical: new URL('/radios-locales', dev ? url.origin : 'https://cerrolargo360.vercel.app')
            .href,
    };
};
