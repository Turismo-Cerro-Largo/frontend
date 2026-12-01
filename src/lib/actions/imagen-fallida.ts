/** Aplica la imagen alternativa sin generar un manejador HTML inline. */
export function imagenFallida(contenedor: HTMLElement) {
    /** Oculta el contenido y conserva el estado que corresponde a la interaccion. */
    function ocultar(evento: Event) {
        if (evento.target instanceof HTMLImageElement) {
            evento.target.style.display = 'none';
        }
    }
    contenedor.addEventListener('error', ocultar, true);
    for (const imagen of contenedor.querySelectorAll('img')) {
        if (imagen.complete && imagen.currentSrc && imagen.naturalWidth === 0) {
            imagen.style.display = 'none';
        }
    }
    return {
        destroy() {
            contenedor.removeEventListener('error', ocultar, true);
        },
    };
}
