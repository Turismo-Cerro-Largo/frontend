<script lang="ts">
    import RadiosSeo from './RadiosSeo.svelte';
    import { obtenerReproductor } from '#lib/radios/reproductor.ts';
    import Navbar from '#lib/components/shared/Navbar.svelte';
    import HomeFooter from '#lib/components/inicio/HomeFooter.svelte';
    import BotonCompartir from '#lib/components/shared/BotonCompartir.svelte';
    import type { PageData } from './$types';
    import '#lib/components/turista/turista.css';

    let { data }: { data: PageData } = $props();
    let filtro = $state('');
    let localidad = $state('');
    const reproductor = obtenerReproductor();
    const localidades = $derived(
        [...new Set(data.radios.map((radio) => radio.localidad))].sort((a, b) =>
            a.localeCompare(b, 'es')
        )
    );
    const visibles = $derived(
        data.radios.filter(
            (radio) =>
                (!localidad || radio.localidad === localidad) &&
                normalizar(`${radio.nombre} ${radio.localidad} ${radio.frecuencia}`).includes(
                    normalizar(filtro)
                )
        )
    );

    /** Compara nombres y localidades sin depender de las tildes. */
    function normalizar(texto: string) {
        return texto
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    /** Inicia el audio solo cuando la persona elige una emisora. */
    function escuchar(radio: PageData['radios'][number]) {
        if (reproductor.actual?.id === radio.id) {
            reproductor.alternar();
            return;
        }
        reproductor.actualizarDisponibles(
            data.radios
                .filter((emisora) => emisora.enlaces.length)
                .map((emisora) => ({ ...emisora, enlace: emisora.enlaces[0] }))
        );
        void reproductor.reproducir({ ...radio, enlace: radio.enlaces[0] });
    }

    /** Restablece la busqueda y el filtro de localidad. */
    function limpiar() {
        filtro = '';
        localidad = '';
    }
</script>

<RadiosSeo
    canonical={data.canonical}
    radios={data.radios}
/>
<div class="t-public radios-publicas">
    <Navbar solid />
    <main class="radios-contenido">
        <header class="radios-cabecera">
            <div>
                <span class="t-eyebrow">LAS VOCES DE NUESTRO DEPARTAMENTO</span>
                <h1>Radios de Cerro Largo<span>En vivo, estés donde estés.</span></h1>
                <p>
                    Noticias, música y compañía de Melo, Río Branco y otras localidades. Elegí tu
                    emisora y seguí escuchando mientras recorrés la web.
                </p>
                <BotonCompartir
                    titulo="Radios de Cerro Largo en vivo"
                    ruta="/radios-locales"
                />
            </div>
            <div
                class="radio-ilustracion"
                aria-hidden="true"
            >
                <svg
                    viewBox="0 0 160 120"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    ><path
                        d="m40 30 77-21M28 38h104a10 10 0 0 1 10 10v54a10 10 0 0 1-10 10H28a10 10 0 0 1-10-10V48a10 10 0 0 1 10-10Z"
                    /><circle
                        cx="53"
                        cy="75"
                        r="22"
                    /><circle
                        cx="53"
                        cy="75"
                        r="10"
                    /><path d="M91 59h32M91 70h32M91 81h18" /><circle
                        cx="121"
                        cy="94"
                        r="5"
                    /></svg
                >
                <span>CERRO LARGO · URUGUAY</span>
            </div>
        </header>
        <section aria-labelledby="emisoras">
            <div class="radios-filtros">
                <div>
                    <h2 id="emisoras">Encontrá tu señal</h2>
                    <p role="status">
                        {visibles.length}
                        {visibles.length === 1 ? 'emisora' : 'emisoras'}
                    </p>
                </div>
                <div class="filtros">
                    <label for="buscar-radio"
                        >Buscar emisora<input
                            id="buscar-radio"
                            type="search"
                            bind:value={filtro}
                            placeholder="Nombre o frecuencia"
                        /></label
                    >
                    <label for="localidad-radio"
                        >Localidad<select
                            id="localidad-radio"
                            bind:value={localidad}
                            ><option value="">Todas las localidades</option
                            >{#each localidades as nombre}<option value={nombre}>{nombre}</option
                                >{/each}</select
                        ></label
                    >
                </div>
            </div>
            {#if visibles.length}
                <ul
                    class="radios-lista"
                    role="list"
                >
                    {#each visibles as radio (radio.id)}
                        {@const actual = reproductor.actual?.id === radio.id}
                        {@const sonando =
                            actual &&
                            (reproductor.estado === 'sonando' || reproductor.estado === 'cargando')}
                        <li class:seleccionada={actual}>
                            <div
                                class="radio-sigla"
                                aria-hidden="true"
                            >
                                {radio.nombre
                                    .replace(/^Radio\s+/i, '')
                                    .slice(0, 2)
                                    .toUpperCase()}
                            </div>
                            <div class="radio-info">
                                <span class="frecuencia">{radio.frecuencia || 'RADIO ONLINE'}</span>
                                <h3>{radio.nombre}</h3>
                                <p>{radio.localidad}</p>
                            </div>
                            <button
                                type="button"
                                disabled={!radio.enlaces.length}
                                onclick={() => escuchar(radio)}
                                aria-label={`${sonando ? 'Pausar' : 'Escuchar'} ${radio.nombre}`}
                                aria-pressed={sonando}
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                    fill="currentColor"
                                    >{#if sonando}<path d="M7 5h4v14H7zm6 0h4v14h-4z" />{:else}<path
                                            d="m8 5 11 7-11 7z"
                                        />{/if}</svg
                                >
                            </button>
                            <span class="radio-estado"
                                >{actual
                                    ? reproductor.estado === 'cargando'
                                        ? 'Conectando…'
                                        : reproductor.estado === 'sonando'
                                          ? 'Escuchando en vivo'
                                          : reproductor.estado === 'error'
                                            ? 'Sin señal · Podés reintentar'
                                            : 'En pausa'
                                    : 'Escuchar en vivo'}</span
                            >
                        </li>
                    {/each}
                </ul>
            {:else}
                <div class="radios-vacio">
                    <h3>
                        {data.radios.length
                            ? 'No encontramos esa emisora'
                            : 'Las señales no están disponibles ahora'}
                    </h3>
                    <p>
                        {data.radios.length
                            ? 'Probá con otro nombre o elegí otra localidad.'
                            : 'Volvé a intentar en unos minutos.'}
                    </p>
                    {#if filtro || localidad}<button
                            class="t-button"
                            onclick={limpiar}>Limpiar filtros</button
                        >{:else}<a
                            class="t-button"
                            href="/radios-locales"
                            data-sveltekit-reload>Volver a intentar</a
                        >{/if}
                </div>
            {/if}
        </section>
        <p class="nota-radio">
            La señal depende de cada emisora y de tu conexión. La reproducción comienza cuando
            pulsás Escuchar.
        </p>
    </main>
    <HomeFooter />
</div>

<style>
    .radios-contenido {
        max-width: 1160px;
        margin: auto;
        padding: 128px 24px 64px;
    }
    .radios-cabecera {
        display: grid;
        grid-template-columns: 1fr 240px;
        gap: 48px;
        align-items: center;
        padding-bottom: 40px;
        border-bottom: 1px solid var(--t-line);
    }
    h1 {
        font-size: clamp(30px, 4vw, 48px);
        font-weight: 650;
        letter-spacing: -1.5px;
        line-height: 1.15;
        text-wrap: balance;
    }
    h1 span {
        display: block;
        color: var(--t-green);
        font-size: 0.65em;
        letter-spacing: -0.6px;
        margin-top: 12px;
    }
    .radios-cabecera p {
        max-width: 600px;
        margin: 22px 0 0;
        color: var(--t-muted);
        font-size: 16px;
        line-height: 1.8;
    }
    .radio-ilustracion {
        padding: 32px;
        border-radius: 36px;
        background: #e5ede4;
        color: var(--t-green);
        transform: rotate(-5deg);
    }
    .radio-ilustracion svg {
        width: 100%;
    }
    .radio-ilustracion span {
        display: block;
        margin-top: 20px;
        font-size: 9px;
        letter-spacing: 1.5px;
        text-align: center;
    }
    .radios-filtros {
        display: flex;
        flex-wrap: wrap;
        gap: 24px;
        align-items: end;
        justify-content: space-between;
        margin: 32px 0 24px;
    }
    h2 {
        font-size: 24px;
        font-weight: 600;
        letter-spacing: -0.7px;
    }
    .radios-filtros p {
        color: var(--t-muted);
        margin-top: 4px;
    }
    .filtros {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
    }
    label {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 12px;
        font-weight: 500;
    }
    input,
    select {
        min-height: 48px;
        min-width: 0;
        width: 100%;
        border: 1px solid var(--t-line);
        border-radius: 12px;
        padding: 10px 14px;
        background: white;
        color: var(--t-ink);
        font: inherit;
        font-size: 16px;
    }
    .radios-lista {
        list-style: none;
        padding: 0;
        margin: 0;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
    }
    li {
        display: grid;
        grid-template-columns: 48px 1fr 48px;
        align-items: center;
        gap: 12px;
        border: 1px solid var(--t-line);
        border-radius: 20px;
        padding: 20px;
        background: white;
    }
    li.seleccionada {
        border-color: var(--t-green);
        background: #edf5f0;
    }
    .radio-sigla {
        display: grid;
        place-items: center;
        width: 48px;
        height: 48px;
        background: #edf2ec;
        color: var(--t-green);
        font-weight: 650;
        border-radius: 14px;
    }
    .radio-info {
        min-width: 0;
    }
    .frecuencia {
        font-size: 10px;
        color: var(--t-muted);
        letter-spacing: 1px;
    }
    h3 {
        font-size: 15px;
        font-weight: 600;
        line-height: 1.4;
        overflow-wrap: anywhere;
    }
    .radio-info p {
        font-size: 12px;
        color: var(--t-muted);
        margin-top: 4px;
    }
    li button {
        border: 0;
        border-radius: 50%;
        width: 48px;
        height: 48px;
        background: var(--t-green);
        color: white;
        display: grid;
        place-items: center;
    }
    button svg {
        width: 24px;
        height: 24px;
    }
    .radio-estado {
        grid-column: 2 / -1;
        color: var(--t-muted);
        font-size: 11px;
    }
    .nota-radio {
        margin-top: 28px;
        font-size: 12px;
        color: var(--t-muted);
    }
    .radios-vacio {
        border: 1px dashed var(--t-line);
        border-radius: 20px;
        padding: 32px;
        text-align: center;
    }
    .radios-vacio p {
        margin: 12px 0 20px;
    }
    @media (max-width: 1000px) {
        .radios-lista {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
    }
    @media (max-width: 600px) {
        .radios-contenido {
            padding: 104px 16px 40px;
        }
        .radios-cabecera {
            grid-template-columns: 1fr;
            gap: 0;
            padding-bottom: 16px;
        }
        .radio-ilustracion {
            display: none;
        }
        .radios-lista {
            grid-template-columns: minmax(0, 1fr);
        }
        .filtros {
            width: 100%;
        }
        label {
            flex: 1 1 100%;
        }
        li {
            padding: 18px;
        }
    }
</style>
