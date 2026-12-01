import { redirect } from '@sveltejs/kit';
/** Prepara los datos o la redireccion de la pagina antes de renderizar su contenido. */
export const load = ({ url }) => {
    return redirect(308, '/horarios-omnibus' + url.search);
};
