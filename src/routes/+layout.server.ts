import type { LayoutServerLoad } from './$types';
/** Prepara los datos o la redireccion de la pagina antes de renderizar su contenido. */
export const load: LayoutServerLoad = ({ locals }) => {
    return { cuenta: locals.cuenta };
};
