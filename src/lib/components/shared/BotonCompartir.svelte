<script lang="ts">
    import { onDestroy } from 'svelte';

    let { titulo, ruta }: { titulo: string; ruta: string } = $props();
    let mensaje = $state('');
    let enlaceManual = $state('');
    let temporizador: ReturnType<typeof setTimeout> | undefined;

    /** Comparte la URL publica con la API del navegador o utiliza la alternativa disponible. */
    async function compartir() {
        const url = new URL(ruta, window.location.origin).href;
        clearTimeout(temporizador);
        enlaceManual = '';
        try {
            if (navigator.share) {
                await navigator.share({ title: titulo, url });
            } else {
                await navigator.clipboard.writeText(url);
                mensaje =
                    mensaje === 'Enlace copiado.' ? 'Enlace copiado.\u00a0' : 'Enlace copiado.';
                temporizador = setTimeout(() => (mensaje = ''), 4000);
            }
        } catch (error) {
            if ((error as Error).name === 'AbortError') {
                return;
            }
            mensaje = 'No pudimos compartir automáticamente. Podés copiar este enlace:';
            enlaceManual = url;
        }
    }

    onDestroy(() => clearTimeout(temporizador));
</script>

<div class="compartir">
    <button
        type="button"
        onclick={compartir}
        aria-label={`Compartir ${titulo}`}
    >
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            aria-hidden="true"
            ><circle
                cx="18"
                cy="5"
                r="3"
            /><circle
                cx="6"
                cy="12"
                r="3"
            /><circle
                cx="18"
                cy="19"
                r="3"
            /><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4" /></svg
        >
        Compartir
    </button>
    <span
        class="mensaje"
        role="status">{mensaje}</span
    >
    {#if enlaceManual}<input
            aria-label="Enlace para compartir"
            readonly
            value={enlaceManual}
        />{/if}
</div>

<style>
    .compartir {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px 14px;
        margin: 16px 0 24px;
    }
    button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        min-height: 44px;
        padding: 10px 18px;
        border: 1px solid #cbded3;
        border-radius: 24px;
        background: white;
        color: #28654d;
        font: inherit;
        font-size: 0.875rem;
        font-weight: 600;
        cursor: pointer;
    }
    svg {
        width: 19px;
        height: 19px;
        flex-shrink: 0;
    }
    .mensaje {
        font-size: 0.8125rem;
        color: #425e50;
    }
    input {
        box-sizing: border-box;
        width: 100%;
        min-width: 0;
        padding: 12px;
        border: 1px solid #cbded3;
        border-radius: 10px;
        font: inherit;
        font-size: 0.875rem;
    }
    button:focus-visible,
    input:focus-visible {
        outline: 3px solid #087e8b;
        outline-offset: 3px;
    }
    @media (hover: hover) {
        button:hover {
            background: #edf5f0;
        }
    }
</style>
