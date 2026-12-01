import { dev } from '$app/env';
import * as env from '$app/env/private';
import { origenApi } from './origen-api.js';

/** Obtiene el destino privado de la API desde la configuracion del servidor. */
export function backendUrl() {
    return origenApi(env.API_URL, dev);
}
