import { error, redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

/** Prepara los datos o la redireccion de el panel privado antes de renderizar su contenido. */
export const load: LayoutServerLoad = async ({ locals }) => {
    const cuenta = locals.cuenta;
    if (!cuenta) {
        error(401, 'Tenés que iniciar sesión.');
    }
    if (cuenta.rol !== 'ORGANIZADOR') {
        error(403, 'Acceso exclusivo para organizadores.');
    }
    if (cuenta.estado !== 'APROBADO') {
        redirect(303, '/organizador');
    }
    return {};
};
