import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

// Si el usuario esta autenticado se lo dirije a su dashboard
/** Prepara los datos o la redireccion de la pagina antes de renderizar su contenido. */
export const load: LayoutServerLoad = ({ locals }) => {
    if (locals.cuenta) {
        redirect(
            303,
            { ADMINISTRADOR: '/administrador', ORGANIZADOR: '/organizador', TURISTA: '/' }[
                locals.cuenta.rol
            ] ?? '/'
        );
    }
};
