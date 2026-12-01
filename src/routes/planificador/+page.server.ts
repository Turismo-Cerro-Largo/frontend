import { redirect } from '@sveltejs/kit';
/** Prepara los datos o la redireccion de la pagina antes de renderizar su contenido. */
export const load = ({ url }: { url: URL }) => {
    return redirect(307, `/eventos${url.search}`);
};
