/** Valida el origen compartido por SSR y el proxy antes de construir peticiones a la API. */
export function origenApi(value = '', desarrollo = false) {
    const origen = value?.trim() || (desarrollo ? 'http://127.0.0.1:4000' : '');
    if (!origen) {
        throw new Error('Falta configurar API_URL.');
    }
    const url = new URL(origen);
    if (
        (!desarrollo && url.protocol !== 'https:') ||
        !['http:', 'https:'].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.pathname !== '/' ||
        url.search ||
        url.hash
    ) {
        throw new Error('API_URL debe ser el origen del backend y usar HTTPS en producción.');
    }
    return url.origin;
}
