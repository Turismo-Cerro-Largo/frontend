type Opciones = {
    avanzar: () => void;
    pausada: () => boolean;
    total: number;
    reducirMovimiento: () => void;
};

/**
 * Coordina la rotacion del carrusel y la pausa por interaccion, visibilidad o
 * movimiento reducido.
 */
export function rotacionCarrusel(nodo: HTMLElement, opciones: Opciones) {
    let visible = typeof IntersectionObserver === 'undefined';
    let encima = false;
    let tocando = false;
    let destruido = false;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const movimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
    /** Programa la tarea pendiente evitando ejecutarla en cada pulsacion o cambio inmediato. */
    function programar() {
        clearTimeout(temporizador);
        if (
            destruido ||
            !visible ||
            document.hidden ||
            encima ||
            tocando ||
            opciones.pausada() ||
            opciones.total < 2 ||
            nodo.contains(document.activeElement)
        ) {
            return;
        }
        temporizador = setTimeout(() => {
            const reproduciendo = [...nodo.querySelectorAll('video')].some(
                (video) => !video.paused && !video.ended
            );
            if (!document.querySelector('dialog[open]') && !reproduciendo && !opciones.pausada()) {
                opciones.avanzar();
            }
            programar();
        }, 8000);
    }
    /** Reduce la ampliacion respetando el limite del visor. */
    function reducir() {
        if (movimiento.matches) {
            opciones.reducirMovimiento();
        }
        programar();
    }
    /** Actualiza el estado de interaccion cuando el puntero entra al componente. */
    function entrar(evento: PointerEvent) {
        if (evento.pointerType === 'mouse') {
            encima = true;
            programar();
        }
    }
    /** Actualiza el estado de interaccion cuando el puntero sale del componente. */
    function salir() {
        encima = false;
        programar();
    }
    /** Registra la interaccion tactil correspondiente al control. */
    function tocar() {
        tocando = true;
        programar();
    }
    /** Libera el puntero y el estado del arrastre cuando termina la interaccion. */
    function soltar() {
        tocando = false;
        programar();
    }
    /** Aplica el estado de foco del control. */
    function enfocar() {
        clearTimeout(temporizador);
    }
    /** Retira el estado temporal de foco del control. */
    function desenfocar() {
        queueMicrotask(programar);
    }
    const observador =
        typeof IntersectionObserver === 'undefined'
            ? null
            : new IntersectionObserver(
                  (entradas) => {
                      visible = (entradas[0]?.intersectionRatio ?? 0) >= 0.25;
                      programar();
                  },
                  { threshold: 0.25 }
              );
    observador?.observe(nodo);
    reducir();
    nodo.addEventListener('pointerenter', entrar);
    nodo.addEventListener('pointerleave', salir);
    nodo.addEventListener('pointerdown', tocar);
    nodo.addEventListener('focusin', enfocar);
    nodo.addEventListener('focusout', desenfocar);
    nodo.addEventListener('scroll', programar, true);
    document.addEventListener('pointerup', soltar);
    document.addEventListener('pointercancel', soltar);
    document.addEventListener('visibilitychange', programar);
    movimiento.addEventListener('change', reducir);
    return {
        update(nuevas: Opciones) {
            opciones = nuevas;
            programar();
        },
        destroy() {
            destruido = true;
            clearTimeout(temporizador);
            observador?.disconnect();
            nodo.removeEventListener('pointerenter', entrar);
            nodo.removeEventListener('pointerleave', salir);
            nodo.removeEventListener('pointerdown', tocar);
            nodo.removeEventListener('focusin', enfocar);
            nodo.removeEventListener('focusout', desenfocar);
            nodo.removeEventListener('scroll', programar, true);
            document.removeEventListener('pointerup', soltar);
            document.removeEventListener('pointercancel', soltar);
            document.removeEventListener('visibilitychange', programar);
            movimiento.removeEventListener('change', reducir);
        },
    };
}
