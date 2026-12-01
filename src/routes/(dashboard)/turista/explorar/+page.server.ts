import { redirect } from '@sveltejs/kit';
/** Prepara los datos o la redireccion de el panel privado antes de renderizar su contenido. */
export const load = ({ url }) => {
    return redirect(303, '/lugares' + url.search);
};
