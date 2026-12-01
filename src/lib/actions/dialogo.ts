/** Abre el dialogo nativo y conserva su comportamiento de foco y cierre. */
export function abrirDialogo(nodo: HTMLDialogElement) {
    nodo.querySelector('[data-foco-inicial]')?.setAttribute('autofocus', '');
    nodo.showModal();
}

/** Conecta el dialogo nativo con su estado y limpia los listeners al desmontarlo. */
export function dialogo(nodo: HTMLDialogElement) {
    abrirDialogo(nodo);
    return {
        destroy() {
            nodo.close();
        },
    };
}
