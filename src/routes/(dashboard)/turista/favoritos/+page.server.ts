import { consultar } from '#lib/server/turista.ts';
import type { Favorito } from '#lib/types/turista.ts';
import type { PageServerLoad } from './$types';
/** Prepara los datos o la redireccion de el panel privado antes de renderizar su contenido. */
export const load: PageServerLoad = async ({ request, parent }) => {
    await parent();
    return consultar<{ favoritos: Favorito[] }>('turista/favoritos', request);
};
