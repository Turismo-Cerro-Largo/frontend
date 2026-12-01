import type { LayoutServerLoad } from './$types';
import { consultar } from '#lib/server/turista.ts';
import type { Perfil } from '#lib/types/turista.ts';
/** Prepara los datos o la redireccion de el panel privado antes de renderizar su contenido. */
export const load: LayoutServerLoad = async ({ request, parent }) => {
    await parent();
    return { perfil: await consultar<Perfil>('turista/perfil', request) };
};
