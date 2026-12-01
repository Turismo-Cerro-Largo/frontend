<script lang="ts">
    import { leerRedesSociales, opcionesRedSocial } from '#lib/eventos/redes-sociales.ts';
    let { redes }: { redes: unknown } = $props();
    const enlaces = $derived(leerRedesSociales(redes));
</script>

{#if enlaces.length}
    <nav
        aria-label="Redes sociales del evento"
        class="redes-evento"
    >
        {#each enlaces as red, i (`${red.tipo}-${red.url}-${i}`)}
            {@const nombre = opcionesRedSocial.find((opcion) => opcion.tipo === red.tipo)?.nombre}
            <a
                href={red.url}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                aria-label={`Abrir ${nombre}${red.nombre ? ': ' + red.nombre : ''} (nueva pestaña)`}
            >
                <span
                    >{nombre}{#if red.nombre}<small>{red.nombre}</small>{/if}</span
                >
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    aria-hidden="true"
                    ><path
                        d="M14 4h6v6m0-6L10 14M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"
                    /></svg
                >
            </a>
        {/each}
    </nav>
{/if}

<style>
    .redes-evento {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin-block: 1.25rem;
    }
    a {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        max-width: 100%;
        min-height: 48px;
        border: 1px solid #b7c9bd;
        border-radius: 0.625rem;
        background: white;
        padding: 0.75rem 1rem;
        color: #194438;
        font-size: 0.875rem;
    }
    a:hover {
        background: #edf3ee;
    }
    span {
        min-width: 0;
        overflow-wrap: anywhere;
    }
    small {
        display: block;
        margin-top: 0.25rem;
        color: #52665a;
        font-size: 0.8125rem;
    }
    svg {
        width: 1.125rem;
        height: 1.125rem;
        flex-shrink: 0;
    }
    @media (max-width: 479px) {
        a {
            width: 100%;
        }
    }
</style>
