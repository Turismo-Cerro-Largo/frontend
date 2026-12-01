import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

/** Prepara los datos o la redireccion de el panel privado antes de renderizar su contenido. */
export const load: LayoutServerLoad = ({ locals, url }) => {
    if (!locals.cuenta) {
        redirect(303, '/login');
    }

    if (
        url.pathname.split('/')[1] !==
        { ADMINISTRADOR: 'administrador', ORGANIZADOR: 'organizador', TURISTA: 'turista' }[
            locals.cuenta.rol
        ]
    ) {
        redirect(
            303,
            { ADMINISTRADOR: '/administrador', ORGANIZADOR: '/organizador', TURISTA: '/turista' }[
                locals.cuenta.rol
            ] ?? '/login'
        );
    }
};
