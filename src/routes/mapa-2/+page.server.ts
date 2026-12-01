import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/** Prepara los datos o la redireccion de la pagina antes de renderizar su contenido. */
export const load: PageServerLoad = ({ url }) => {
    return redirect(308, '/mapa' + url.search);
};
