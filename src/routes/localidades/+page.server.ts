import { consultar } from '#lib/server/turista.ts';
import type { LocalidadPublica } from '#lib/types/localidad.ts';
import type { PageServerLoad } from './$types';

/** Prepara los datos o la redireccion de la pagina antes de renderizar su contenido. */
export const load: PageServerLoad = async ({ request }) => {
    return {
        localidades: await consultar<LocalidadPublica[]>('localidades', request),
    };
};
