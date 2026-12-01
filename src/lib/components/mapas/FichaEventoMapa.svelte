<script lang="ts">
    import Galeria from '#lib/components/turista/Galeria.svelte';
    import { diaUruguay, fechaEvento } from '#lib/utils/agenda.ts';
    import type { EventoPublico } from '#lib/types/agenda.ts';

    let { evento, cerrar }: { evento: EventoPublico; cerrar: () => void } = $props();
    let mensaje = $state('');
    const enlace = $derived(`/eventos/${evento.slug || evento.id}`);
    const indicaciones = $derived(
        `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${evento.latitud},${evento.longitud}`)}`
    );
    const descripcion = $derived(evento.descripcion.trim());
    const resumen = $derived(
        descripcion.length > 200
            ? `${descripcion.slice(0, 200).replace(/\s+\S*$/, '')}…`
            : descripcion
    );
    const precio = $derived(
        evento.es_gratuito
            ? 'Entrada gratuita'
            : evento.precio !== null
              ? new Intl.NumberFormat('es-UY', {
                    style: 'currency',
                    currency: 'UYU',
                    maximumFractionDigits: 0,
                }).format(Number(evento.precio))
              : null
    );

    /** Comparte la URL publica con la API del navegador o utiliza la alternativa disponible. */
    async function compartir() {
        const url = new URL(enlace, window.location.origin).href;
        try {
            if (navigator.share) {
                await navigator.share({ title: evento.titulo, url });
            } else {
                await navigator.clipboard.writeText(url);
                mensaje = 'Enlace copiado.';
            }
        } catch (error) {
            if ((error as Error).name !== 'AbortError') {
                mensaje =
                    'No pudimos compartir el enlace. Abrí el evento para copiar su dirección.';
            }
        }
    }
</script>

{#snippet icono(tipo: string)}
    <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
    >
        {#if tipo === 'fecha'}<rect
                x="3"
                y="5"
                width="18"
                height="16"
                rx="3"
            /><path d="M7 3v4m10-4v4M3 11h18m-13 5h2m4 0h2" />
        {:else if tipo === 'ubicacion'}<path
                d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"
            /><circle
                cx="12"
                cy="10"
                r="2.5"
            />
        {:else if tipo === 'compartir'}<circle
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
            /><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4" />
        {:else if tipo === 'ruta'}<path d="m12 3 9 9-9 9-9-9 9-9Z" /><path
                d="M8 14v-4h7m-3-3 3 3-3 3"
            />
        {:else if tipo === 'cerrar'}<path d="m6 6 12 12M6 18 18 6" />
        {:else}<path d="M5 12h14m-5-5 5 5-5 5" />{/if}
    </svg>
{/snippet}

<article class="evento-mapa">
    <div class="media">
        {#if evento.recursos.length}
            <Galeria
                recursos={evento.recursos}
                nombre={evento.titulo}
                prioritaria
                formato="afiche"
            />
        {:else}<div class="sin-foto">
                {@render icono('fecha')}<span>Agenda de Cerro Largo</span>
            </div>{/if}
        <button
            class="cerrar"
            type="button"
            onclick={cerrar}
            aria-label="Volver a explorar lugares">{@render icono('cerrar')}</button
        >
    </div>
    <header>
        <div class="etiquetas">
            <span>{evento.categoria?.nombre || 'Evento'}</span>{#if precio}<span class="precio"
                    >{precio}</span
                >{/if}
        </div>
        <h1>{evento.titulo}</h1>
    </header>
    <dl>
        <div class="dato">
            {@render icono('fecha')}
            <div>
                <dt>Fecha</dt>
                <dd>
                    <time datetime={evento.inicio}>{fechaEvento(evento.inicio)}</time>
                    {#if evento.fin && diaUruguay(evento.fin) !== diaUruguay(evento.inicio)}<span
                            class="hasta"
                            >Hasta <time datetime={evento.fin}>{fechaEvento(evento.fin)}</time
                            ></span
                        >{/if}
                </dd>
            </div>
        </div>
        {#if evento.lugar_evento}<div class="dato">
                {@render icono('ubicacion')}
                <div>
                    <dt>Lugar</dt>
                    <dd>{evento.lugar_evento}</dd>
                </div>
            </div>{/if}
    </dl>
    <div
        class="acciones"
        aria-label="Acciones del evento"
    >
        <a
            href={indicaciones}
            target="_blank"
            rel="noopener noreferrer">{@render icono('ruta')}Cómo llegar</a
        >
        <button
            type="button"
            onclick={compartir}>{@render icono('compartir')}Compartir</button
        >
    </div>
    {#if mensaje}<p
            class="mensaje"
            role="status"
        >
            {mensaje}
        </p>{/if}
    {#if descripcion}
        <section aria-label="Información del evento">
            <h2>Sobre el evento</h2>
            {#if descripcion.length > 200}
                <details>
                    <summary
                        ><span class="resumen">{resumen}</span><span class="leer-mas">Leer más</span
                        ><span class="leer-menos">Mostrar menos</span></summary
                    >
                    <p>{descripcion}</p>
                </details>
            {:else}<p>{descripcion}</p>{/if}
        </section>
    {/if}
    <footer>
        <a
            class="ver-evento"
            href={enlace}
            aria-label={`Ver evento: ${evento.titulo}`}
            >Ver evento completo {@render icono('salir')}</a
        >
    </footer>
</article>

<style>
    .evento-mapa {
        container-type: inline-size;
        min-width: 0;
        background: #fff;
        color: #202c27;
        border-radius: 24px;
        overflow: clip;
        font-family: inherit;
    }
    .media {
        position: relative;
        background: #edf1ee;
    }
    svg {
        width: 22px;
        height: 22px;
        flex-shrink: 0;
    }
    .cerrar {
        position: absolute;
        top: 14px;
        right: 14px;
        z-index: 2;
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        border: 1px solid #e4e9e5;
        border-radius: 50%;
        background: #fff;
        color: #36483d;
        box-shadow: 0 2px 10px #0002;
        cursor: pointer;
    }
    .sin-foto {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        min-height: 180px;
        color: #4b6b59;
    }
    .sin-foto svg {
        width: 40px;
        height: 40px;
    }
    header {
        padding: 24px 24px 18px;
    }
    .etiquetas {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 12px;
    }
    .etiquetas span {
        border-radius: 20px;
        padding: 5px 10px;
        background: #f0f3f1;
        color: #53685b;
        font-size: 0.75rem;
        line-height: 1.5;
    }
    .etiquetas .precio {
        background: #e8f4ed;
        color: #236345;
    }
    h1 {
        margin: 0;
        font-size: 1.55rem;
        font-weight: 600;
        line-height: 1.3;
        letter-spacing: -0.035em;
        overflow-wrap: anywhere;
        text-wrap: balance;
    }
    dl {
        display: grid;
        gap: 18px;
        margin: 0 24px;
        padding: 18px;
        border: 1px solid #e3eae5;
        border-radius: 18px;
        background: #f8faf8;
    }
    .dato {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        min-width: 0;
    }
    .dato > svg {
        margin-top: 2px;
        color: #38705b;
    }
    .dato > div {
        min-width: 0;
    }
    dt {
        margin-bottom: 4px;
        color: #637267;
        font-size: 0.75rem;
    }
    dd {
        margin: 0;
        font-size: 0.875rem;
        line-height: 1.55;
        overflow-wrap: anywhere;
    }
    .hasta {
        display: block;
        margin-top: 4px;
        color: #637267;
        font-size: 0.8125rem;
    }
    .acciones {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        padding: 20px 24px;
    }
    .acciones a,
    .acciones button {
        display: flex;
        flex: 1 1 120px;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 44px;
        padding: 10px;
        border: 1px solid #d9e7de;
        border-radius: 24px;
        background: white;
        color: #24654f;
        font: inherit;
        font-size: 0.8125rem;
        text-decoration: none;
        cursor: pointer;
    }
    .acciones svg {
        width: 19px;
        height: 19px;
    }
    section {
        padding: 22px 24px 0;
        border-top: 1px solid #edf0ed;
    }
    h2 {
        margin: 0 0 12px;
        font-size: 1rem;
        font-weight: 600;
    }
    p,
    .resumen {
        margin: 0;
        font-size: 0.875rem;
        line-height: 1.75;
        color: #536259;
        overflow-wrap: anywhere;
        white-space: pre-line;
    }
    summary {
        cursor: pointer;
        list-style: none;
    }
    summary::-webkit-details-marker {
        display: none;
    }
    .resumen {
        display: block;
    }
    .leer-mas,
    .leer-menos {
        display: block;
        width: fit-content;
        padding: 10px 0;
        color: #24654f;
        font-size: 0.8125rem;
        font-weight: 600;
    }
    .leer-menos,
    details[open] .resumen,
    details[open] .leer-mas {
        display: none;
    }
    details[open] .leer-menos {
        display: block;
    }
    footer {
        padding: 24px;
    }
    .ver-evento {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-height: 48px;
        padding: 12px 18px;
        border-radius: 14px;
        background: #28654d;
        color: white;
        font-size: 0.875rem;
        font-weight: 600;
        text-decoration: none;
    }
    .mensaje {
        padding: 0 24px 16px;
        font-size: 0.8125rem;
    }
    a:focus-visible,
    button:focus-visible,
    summary:focus-visible {
        outline: 3px solid #087e8b;
        outline-offset: 3px;
    }
    @media (hover: hover) {
        .acciones a:hover,
        .acciones button:hover {
            background: #f0f7f2;
        }
        .ver-evento:hover {
            background: #20533f;
        }
    }
    @container (max-width:360px) {
        header,
        footer,
        .acciones {
            padding-left: 18px;
            padding-right: 18px;
        }
        section {
            padding-left: 18px;
            padding-right: 18px;
        }
        dl {
            margin-inline: 18px;
            padding: 15px;
        }
        h1 {
            font-size: 1.375rem;
        }
    }
    @media (max-width: 767px) {
        .cerrar {
            position: fixed;
            top: 16px;
            right: 16px;
            z-index: 4;
        }
    }
</style>
