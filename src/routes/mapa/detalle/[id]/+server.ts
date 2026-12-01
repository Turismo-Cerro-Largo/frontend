import { error, json } from '@sveltejs/kit';
import { consultar } from '#lib/server/turista.ts';
import type { DetalleLugar } from '#lib/types/turista.ts';
import type { RequestHandler } from './$types';

/** Atiende la peticion GET de esta ruta desde el servidor y devuelve su respuesta HTTP. */
export const GET: RequestHandler = async ({ params, request }) => {
    if (!/^\d+$/.test(params.id) || !Number.isSafeInteger(Number(params.id))) {
        error(404, 'Lugar no encontrado.');
    }

    return json(await consultar<DetalleLugar>(`lugares/${params.id}`, request));
};
