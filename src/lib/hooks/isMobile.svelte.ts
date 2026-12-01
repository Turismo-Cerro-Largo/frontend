// #lib/hooks/isMobile.svelte.ts
import { browser } from '$app/env';

const instancias = new Map<number, { current: boolean }>();

/** Prepara un nuevo registro para el formulario de esta pantalla. */
function crear(breakpoint: number) {
    const mq = browser ? window.matchMedia(`(max-width: ${breakpoint}px)`) : null;
    let matches = $state(mq?.matches ?? false);

    mq?.addEventListener('change', (e) => {
        matches = e.matches;
    });

    return {
        get current() {
            return matches;
        },
    };
}

/** Comprueba si el ancho disponible corresponde al modo movil del componente. */
export function isMobile(breakpoint = 767) {
    let instancia = instancias.get(breakpoint);
    if (!instancia) {
        instancia = crear(breakpoint);
        instancias.set(breakpoint, instancia);
    }
    return instancia;
}
