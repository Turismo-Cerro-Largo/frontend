<script lang="ts">
    import { textoContacto } from '#lib/eventos/redes-sociales.ts';
    import RedesSocialesEvento from '#lib/components/organizador/RedesSocialesEvento.svelte';
    import EventoSeo from '#lib/components/organizador/EventoSeo.svelte';
    import BotonCompartir from '#lib/components/shared/BotonCompartir.svelte';
    import Navbar from '#lib/components/shared/Navbar.svelte';
    import HomeFooter from '#lib/components/inicio/HomeFooter.svelte';
    import Galeria from '#lib/components/turista/Galeria.svelte';
    import { rangoEvento, diaUruguay } from '#lib/utils/agenda.ts';
    import '#lib/components/turista/turista.css';

    let { data } = $props();
    const evento = $derived(data.evento);
    const mapa = $derived(
        evento.latitud !== null && evento.longitud !== null
            ? `${evento.latitud},${evento.longitud}`
            : evento.lugar_evento
    );
    const hora = $derived(
        new Intl.DateTimeFormat('es-UY', {
            timeZone: 'America/Montevideo',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        }).format(new Date(evento.inicio))
    );
</script>

<EventoSeo {evento} />
<div class="t-public evento-publico">
    <Navbar solid />
    <main class="evento-contenido">
        <a
            class="t-link volver"
            href={`/eventos?mes=${diaUruguay(evento.inicio).slice(0, 7)}`}>← Agenda de eventos</a
        >
        <header class="evento-cabecera">
            <span class="t-eyebrow">AGENDA LOCAL · CERRO LARGO</span>
            <h1 class="t-title">{evento.titulo}</h1>
            <p class="fecha"><time datetime={evento.inicio}>{rangoEvento(evento)}</time></p>
        </header>
        <div class="evento-distribucion">
            <div class="evento-imagen">
                <Galeria
                    recursos={evento.recursos}
                    nombre={evento.titulo}
                    prioritaria
                    ampliar
                    formato="afiche"
                />
                <p class="ayuda-imagen">Tocá la imagen para ampliarla.</p>
            </div>
            <section
                class="evento-datos"
                aria-labelledby="planifica"
            >
                <span class="entrada"
                    >{evento.es_gratuito ? 'Entrada gratuita' : 'Evento en Cerro Largo'}</span
                >
                <h2 id="planifica">Planificá tu visita</h2>
                <dl>
                    <div>
                        <dt>Cuándo</dt>
                        <dd>{rangoEvento(evento)}<small>{hora} h · Horario de Uruguay</small></dd>
                    </div>
                    <div>
                        <dt>Dónde</dt>
                        <dd>{evento.lugar_evento || 'Lugar a confirmar'}</dd>
                    </div>
                    <div>
                        <dt>Entrada</dt>
                        <dd>
                            {evento.es_gratuito
                                ? 'Gratuita'
                                : evento.precio !== null
                                  ? `$ ${evento.precio}`
                                  : 'Precio a confirmar'}
                        </dd>
                    </div>
                    {#if evento.contacto}<div>
                            <dt>Contacto</dt>
                            <dd>{textoContacto(evento.contacto)}</dd>
                        </div>{/if}
                </dl>
                {#if mapa}<a
                        class="t-button llegar"
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapa)}`}
                        target="_blank"
                        rel="noopener noreferrer">Cómo llegar <span aria-hidden="true">↗</span></a
                    >{/if}
                <BotonCompartir
                    titulo={evento.titulo}
                    ruta={`/eventos/${evento.slug || evento.id}`}
                />
                <RedesSocialesEvento redes={evento.redes_sociales} />
            </section>
        </div>
        <section
            class="evento-descripcion"
            aria-labelledby="informacion"
        >
            <span class="t-eyebrow">PARA TENER EN CUENTA</span>
            <h2 id="informacion">Sobre el evento</h2>
            <p>{evento.descripcion}</p>
        </section>
        <a
            class="t-link"
            href="/eventos">Explorá más eventos en Cerro Largo →</a
        >
    </main>
    <HomeFooter />
</div>

<style>
    .evento-contenido {
        max-width: 1120px;
        margin: auto;
        padding: 112px 24px 64px;
    }
    .volver {
        min-height: 44px;
        margin-bottom: 24px;
    }
    .evento-cabecera {
        display: block;
        max-width: 860px;
        margin-bottom: 32px;
    }
    .evento-cabecera h1 {
        font-size: clamp(30px, 4vw, 48px);
        line-height: 1.15;
        text-wrap: balance;
    }
    .fecha {
        color: var(--t-muted);
        font-size: 16px;
        margin-top: 16px;
    }
    .evento-distribucion {
        display: grid;
        grid-template-columns: minmax(0, 1.3fr) minmax(300px, 1fr);
        gap: 36px;
        align-items: start;
    }
    .evento-imagen {
        min-width: 0;
    }
    .ayuda-imagen {
        color: var(--t-muted);
        font-size: 12px;
        text-align: center;
        margin: 12px 0 0;
    }
    .evento-datos {
        background: white;
        border: 1px solid var(--t-line);
        border-radius: 24px;
        padding: 28px;
    }
    .entrada {
        display: inline-block;
        padding: 6px 12px;
        border-radius: 20px;
        color: var(--t-green);
        background: #edf5f0;
        font-size: 12px;
        font-weight: 600;
        margin-bottom: 20px;
    }
    h2 {
        font-size: 22px;
        font-weight: 600;
        letter-spacing: -0.5px;
    }
    dl {
        margin: 20px 0 24px;
    }
    dl div {
        padding: 14px 0;
        border-bottom: 1px solid var(--t-line);
    }
    dt {
        color: var(--t-muted);
        font-size: 12px;
        margin-bottom: 4px;
    }
    dd {
        margin: 0;
        overflow-wrap: anywhere;
        font-size: 15px;
    }
    small {
        display: block;
        margin-top: 4px;
        color: var(--t-muted);
    }
    .llegar {
        width: 100%;
        min-height: 48px;
        justify-content: space-between;
        border-radius: 12px;
    }
    .evento-descripcion {
        max-width: 760px;
        margin: 44px 0 32px;
    }
    .evento-descripcion p {
        white-space: pre-line;
        overflow-wrap: anywhere;
        font-size: 16px;
        line-height: 1.85;
        margin-top: 16px;
    }
    @media (max-width: 700px) {
        .evento-contenido {
            padding: 96px 16px 40px;
        }
        .volver {
            margin-bottom: 16px;
        }
        .evento-distribucion {
            grid-template-columns: minmax(0, 1fr);
            gap: 24px;
        }
        .evento-datos {
            padding: 22px 20px;
            border-radius: 20px;
        }
        .evento-descripcion {
            margin-top: 32px;
        }
    }
</style>
