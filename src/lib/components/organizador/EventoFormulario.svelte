<script lang="ts">
    import RedesSocialesFormulario from '#lib/components/organizador/RedesSocialesFormulario.svelte';
    import { leerRedesSociales, type RedSocialEvento } from '#lib/eventos/redes-sociales.ts';
    import { onMount, untrack } from 'svelte';
    import { goto } from '$app/navigation';
    import { obtenerLocalidadesPublicas } from '#lib/localidades/api.ts';
    import EstadoDireccionMapa from '#lib/components/EstadoDireccionMapa.svelte';
    import { PUBLIC_MAPBOX_TOKEN } from '$app/env/public';
    import { crearBusquedaDireccion } from '#lib/localidades/direccion-mapa.ts';
    import { crearNavegacionLocalidades } from '#lib/localidades/navegacion-mapa.ts';
    import type { Map, Marker } from 'mapbox-gl';
    import 'mapbox-gl/dist/mapbox-gl.css';

    import {
        contactoEvento,
        fechaInput,
        guardarEvento,
        obtenerCategorias,
    } from '#lib/organizador/eventos.ts';

    import type { CategoriaEvento, Evento } from '#lib/types/evento.ts';

    let { evento = null }: { evento?: Evento | null } = $props();

    const inicial = untrack(() => evento);
    const publicado = $derived(evento?.estado === 'PUBLICADO');
    const inicioAnterior = fechaInput(inicial?.inicio ?? null);
    const finAnterior = fechaInput(inicial?.fin ?? null);
    const partesLugar = (inicial?.lugar_evento ?? '').split(' | ');
    const contacto = contactoEvento(inicial?.contacto ?? null);

    let nombre = $state(inicial?.titulo ?? '');
    let descripcion = $state(inicial?.descripcion ?? '');

    // CATEGORIAS DE MYSQL
    let categorias = $state<CategoriaEvento[]>([]);
    let categoriaId = $state(String(inicial?.id_categoria ?? ''));
    let cargandoCategorias = $state(true);
    let errorCategorias = $state('');

    // FECHA Y HORARIOS
    let fecha = $state(inicioAnterior.fecha);
    let horaInicio = $state(inicioAnterior.hora);
    let fechaFin = $state(finAnterior.fecha);
    let horaFin = $state(finAnterior.hora);

    // UBICACION
    let localidad = $state(partesLugar.length > 1 ? partesLugar[partesLugar.length - 1] : '');
    let direccion = $state(
        partesLugar.length > 1
            ? partesLugar.slice(0, -1).join(' | ')
            : (inicial?.lugar_evento ?? '')
    );

    let latitud = $state<number | null>(inicial?.latitud == null ? null : Number(inicial.latitud));
    let longitud = $state<number | null>(
        inicial?.longitud == null ? null : Number(inicial.longitud)
    );

    let mapContainer: HTMLDivElement;
    let mapa: Map | null = null;
    let marcador: Marker | null = null;
    let mensajeMapa = $state('');

    // ENTRADA
    let tipoEntrada = $state(
        inicial?.es_gratuito === false
            ? inicial.precio == null
                ? 'confirmar'
                : 'pago'
            : 'gratuito'
    );
    let precio = $state(inicial?.precio == null ? '' : String(inicial.precio));

    // CONTACTO
    let telefono = $state(contacto.telefono);
    let correo = $state(contacto.correo);
    let redes = $state(contacto.redes);
    let redesSociales = $state<RedSocialEvento[]>(leerRedesSociales(inicial?.redes_sociales));

    let archivos = $state<File[]>([]);
    let guardando = $state(false);
    let mensaje = $state('');

    let localidades = $state<string[]>([]);
    let estadoDireccion = $state('');
    const navegacionLocalidades = crearNavegacionLocalidades();
    const busquedaDireccion = crearBusquedaDireccion({
        localidades: () => localidades,
        localidad: (valor) => {
            localidad = valor;
        },
        direccion: (valor) => {
            direccion = valor;
        },
        estado: (valor) => {
            estadoDireccion = valor;
        },
    });

    // OBTENER CATEGORIAS DE LA BASE DE DATOS
    /** Obtiene las categorias disponibles para los filtros o el formulario. */
    async function cargarCategorias() {
        cargandoCategorias = true;
        errorCategorias = '';

        try {
            categorias = await obtenerCategorias();

            if (categorias.length === 0) {
                errorCategorias = 'No hay categorías registradas en MySQL.';
            } else if (categoriaId && !categorias.some((cat) => String(cat.id) === categoriaId)) {
                categoriaId = '';
                errorCategorias = 'La categoría anterior ya no está disponible.';
            }
        } catch (error) {
            categorias = [];
            errorCategorias =
                error instanceof Error ? error.message : 'Error al cargar las categorías.';
        } finally {
            cargandoCategorias = false;
        }
    }

    onMount(() => {
        let destruido = false;

        obtenerLocalidadesPublicas()
            .then((datos) => {
                if (!destruido) {
                    navegacionLocalidades.establecerLocalidades(datos);
                    localidades = datos.map((item) => item.nombre);
                }
            })
            .catch((error) => {
                if (!destruido) {
                    mensaje =
                        error instanceof Error
                            ? error.message
                            : 'No se pudieron cargar las localidades.';
                }
            });

        // CARGAR CATEGORIAS AL ABRIR EL FORMULARIO
        void cargarCategorias();

        // INICIAR MAPBOX
        void (async () => {
            try {
                if (!PUBLIC_MAPBOX_TOKEN) {
                    throw new Error('Falta configurar el token de Mapbox.');
                }

                const mapboxgl = (await import('mapbox-gl')).default;
                if (destruido) {
                    return;
                }

                mapboxgl.accessToken = PUBLIC_MAPBOX_TOKEN;

                mapa = new mapboxgl.Map({
                    container: mapContainer,
                    style: 'mapbox://styles/mapbox/streets-v12',
                    center:
                        latitud !== null && longitud !== null
                            ? [longitud, latitud]
                            : [-54.167, -32.366],
                    zoom: latitud === null ? 9 : 13,
                });

                navegacionLocalidades.establecerMapa(mapa);
                mapa.addControl(new mapboxgl.NavigationControl(), 'top-right');

                if (latitud !== null && longitud !== null) {
                    marcador = new mapboxgl.Marker({
                        color: '#D89994',
                    })
                        .setLngLat([longitud, latitud])
                        .addTo(mapa);
                }

                mapa.on('click', ({ lngLat }) => {
                    longitud = Number(lngLat.lng.toFixed(7));
                    latitud = Number(lngLat.lat.toFixed(7));

                    if (!mapa) {
                        return;
                    }

                    if (!marcador) {
                        marcador = new mapboxgl.Marker({
                            color: '#D89994',
                        })
                            .setLngLat([longitud!, latitud!])
                            .addTo(mapa);
                    } else {
                        marcador.setLngLat([longitud!, latitud!]);
                    }
                    void busquedaDireccion.buscar(lngLat.lng, lngLat.lat);
                });
            } catch (error) {
                mensajeMapa = error instanceof Error ? error.message : 'No se pudo cargar el mapa.';
            }
        })();

        return () => {
            destruido = true;
            busquedaDireccion.cancelar();
            marcador?.remove();
            mapa?.remove();
        };
    });

    /** Incorpora las imagenes seleccionadas al estado del formulario. */
    function manejarImagenes(event: Event) {
        const input = event.currentTarget as HTMLInputElement;
        archivos = Array.from(input.files ?? []);
    }

    /** Comprueba los campos o valores antes de continuar con la operacion. */
    function validar(accion: 'borrador' | 'revision') {
        mensaje = '';

        if (!nombre.trim() || !descripcion.trim() || !categoriaId || !fecha || !horaInicio) {
            mensaje = 'Completá nombre, descripción, categoría, fecha y hora.';
            return false;
        }

        if (nombre.trim().length < 2 || descripcion.trim().length < 5) {
            mensaje = 'El nombre debe tener al menos 2 caracteres y la descripción al menos 5.';
            return false;
        }

        if ((fechaFin && !horaFin) || (!fechaFin && horaFin)) {
            mensaje = 'Completá fecha y hora de finalización o dejá ambas vacías.';
            return false;
        }

        if (
            accion === 'revision' &&
            (!localidad || !direccion.trim() || latitud === null || longitud === null)
        ) {
            mensaje = 'Completá la ubicación y seleccioná el punto en el mapa.';
            return false;
        }

        if (accion === 'revision' && tipoEntrada === 'pago' && !(Number(precio) > 0)) {
            mensaje = 'Ingresá un precio válido.';
            return false;
        }

        if (
            archivos.length > 5 ||
            archivos.some(
                (archivo) =>
                    !['image/png', 'image/jpeg', 'image/webp'].includes(archivo.type) ||
                    archivo.size === 0 ||
                    archivo.size > 5 * 1024 * 1024
            )
        ) {
            mensaje = 'Seleccioná hasta 5 imágenes JPG, PNG o WEBP de máximo 5 MB.';
            return false;
        }

        return true;
    }

    /** Convierte la fecha al formato ISO utilizado por el formulario. */
    function fechaISO(dia: string, hora: string) {
        return new Date(`${dia}T${hora}:00-03:00`).toISOString();
    }

    /** Guarda los datos del formulario y actualiza el estado de la pantalla segun la respuesta. */
    async function guardar(event: SubmitEvent) {
        event.preventDefault();
        const accion = publicado
            ? 'revision'
            : ((event.submitter as HTMLButtonElement)?.value as 'borrador' | 'revision');
        if (guardando || !validar(accion)) {
            return;
        }

        guardando = true;
        mensaje = '';

        try {
            const datos = new FormData(
                event.currentTarget as HTMLFormElement,
                event.submitter as HTMLButtonElement
            );
            datos.set('accion', accion);
            const guardado = await guardarEvento(evento, datos);

            await goto(`/organizador/eventos/${guardado.id}`);
        } catch (error) {
            mensaje = error instanceof Error ? error.message : 'No se pudo guardar el evento.';
        } finally {
            guardando = false;
        }
    }
</script>

<svelte:head>
    <title>
        {evento ? 'Editar evento' : 'Crear evento'} | Cerro Largo 360
    </title>
</svelte:head>

<section class="min-h-screen px-5 py-8 sm:px-8 lg:px-10">
    <header class="mb-8">
        <a
            href="/organizador/eventos"
            class="mb-4 inline-block text-sm font-medium text-[#65756b] hover:underline"
        >
            ← Volver a mis eventos
        </a>

        <p class="mb-1 text-sm font-medium text-[#708076]">Panel del organizador</p>

        <h1 class="text-3xl font-bold text-[#26382e]">
            {evento ? 'Editar evento' : 'Crear nuevo evento'}
        </h1>

        <p class="mt-2 text-[#68746c]">
            Completá los datos y guardá el evento o envialo a revisión.
        </p>
    </header>

    <form
        class="max-w-5xl space-y-6"
        method="post"
        enctype="multipart/form-data"
        onsubmit={guardar}
    >
        <input
            type="hidden"
            name="inicio"
            value={fecha && horaInicio ? fechaISO(fecha, horaInicio) : ''}
        />
        <input
            type="hidden"
            name="fin"
            value={fechaFin && horaFin ? fechaISO(fechaFin, horaFin) : ''}
        />
        <input
            type="hidden"
            name="latitud"
            value={latitud === null ? '' : String(latitud)}
        />
        <input
            type="hidden"
            name="longitud"
            value={longitud === null ? '' : String(longitud)}
        />
        <input
            type="hidden"
            name="es_gratuito"
            value={tipoEntrada === 'gratuito' ? 'true' : 'false'}
        />
        <input
            type="hidden"
            name="precio"
            value={tipoEntrada === 'pago' ? precio : ''}
        />
        <input
            type="hidden"
            name="precio_a_confirmar"
            value={tipoEntrada === 'confirmar' ? 'true' : 'false'}
        />
        <!-- INFORMACION -->
        <div class="rounded-2xl border border-[#ded8cf] bg-white p-6 shadow-sm">
            <h2 class="mb-5 text-xl font-bold text-[#26382e]">Información del evento</h2>

            <div class="space-y-5">
                <div>
                    <label
                        for="nombre"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Nombre del evento <span
                            class="ml-1 inline-block rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-800"
                            >Obligatorio</span
                        >
                    </label>

                    <input
                        id="nombre"
                        name="titulo"
                        bind:value={nombre}
                        maxlength="180"
                        placeholder="Ej: Feria de artesanos de Melo"
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3"
                    />
                </div>

                <!-- CATEGORIA DINAMICA -->
                <div>
                    <label
                        for="categoria"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Categoría del evento <span
                            class="ml-1 inline-block rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-800"
                            >Obligatorio</span
                        >
                    </label>

                    <select
                        id="categoria"
                        name="id_categoria"
                        bind:value={categoriaId}
                        disabled={cargandoCategorias || categorias.length === 0}
                        required
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3 disabled:opacity-60"
                    >
                        <option value="">
                            {cargandoCategorias
                                ? 'Cargando categorías...'
                                : 'Seleccionar categoría'}
                        </option>

                        {#each categorias as categoria (categoria.id)}
                            <option value={String(categoria.id)}>
                                {categoria.nombre}
                            </option>
                        {/each}
                    </select>

                    {#if errorCategorias}
                        <div
                            class="mt-2"
                            role="alert"
                        >
                            <p class="text-sm text-red-700">
                                {errorCategorias}
                            </p>

                            <button
                                type="button"
                                onclick={() => void cargarCategorias()}
                                class="mt-2 text-sm font-semibold text-[#75514e] underline"
                            >
                                Reintentar
                            </button>
                        </div>
                    {:else if !cargandoCategorias}
                        <p class="mt-2 text-xs text-[#738078]">
                            {categorias.length} categorías cargadas desde MySQL.
                        </p>
                    {/if}
                </div>

                <div>
                    <label
                        for="descripcion"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Descripción <span
                            class="ml-1 inline-block rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-800"
                            >Obligatorio</span
                        >
                    </label>

                    <textarea
                        id="descripcion"
                        name="descripcion"
                        bind:value={descripcion}
                        maxlength="5000"
                        rows="5"
                        placeholder="Descripción del evento..."
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3"
                    ></textarea>

                    <p class="mt-1 text-right text-xs text-[#8a938d]">
                        {descripcion.length}/5000
                    </p>
                </div>
            </div>
        </div>

        <!-- FECHA -->
        <div class="rounded-2xl border border-[#ded8cf] bg-white p-6 shadow-sm">
            <h2 class="mb-5 text-xl font-bold text-[#26382e]">Fecha y horario</h2>

            <div class="grid gap-5 md:grid-cols-2">
                <div>
                    <label
                        for="fecha"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Fecha de inicio <span
                            class="ml-1 inline-block rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-800"
                            >Obligatorio</span
                        >
                    </label>
                    <input
                        id="fecha"
                        type="date"
                        bind:value={fecha}
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3"
                    />
                </div>

                <div>
                    <label
                        for="horaInicio"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Hora de inicio <span
                            class="ml-1 inline-block rounded bg-red-100 px-1.5 py-0.5 text-xs font-semibold text-red-800"
                            >Obligatorio</span
                        >
                    </label>
                    <input
                        id="horaInicio"
                        type="time"
                        bind:value={horaInicio}
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3"
                    />
                </div>

                <div>
                    <label
                        for="fechaFin"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Fecha de finalización
                    </label>
                    <input
                        id="fechaFin"
                        type="date"
                        bind:value={fechaFin}
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3"
                    />
                </div>

                <div>
                    <label
                        for="horaFin"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Hora de finalización
                    </label>
                    <input
                        id="horaFin"
                        type="time"
                        bind:value={horaFin}
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3"
                    />
                </div>
            </div>
        </div>

        <!-- UBICACION -->
        <div class="rounded-2xl border border-[#ded8cf] bg-white p-6 shadow-sm">
            <h2 class="mb-2 text-xl font-bold text-[#26382e]">Ubicación</h2>

            <p class="mb-5 text-sm text-[#738078]">
                Indicá el lugar del evento y marcá su ubicación en el mapa.
            </p>

            <div class="grid gap-5 md:grid-cols-2">
                <div>
                    <label
                        for="localidad"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Localidad
                    </label>
                    <select
                        id="localidad"
                        name="localidad"
                        bind:value={localidad}
                        onchange={(evento) => {
                            busquedaDireccion.editarLocalidad();
                            navegacionLocalidades.seleccionar(evento.currentTarget.value);
                        }}
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3"
                    >
                        <option value="">Seleccionar localidad</option>
                        {#each localidades as opcion (opcion)}
                            <option value={opcion}>{opcion}</option>
                        {/each}
                    </select>
                </div>

                <div>
                    <label
                        for="direccion"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Dirección / lugar
                    </label>
                    <input
                        id="direccion"
                        name="direccion"
                        bind:value={direccion}
                        oninput={busquedaDireccion.editarDireccion}
                        maxlength="150"
                        placeholder="Ej: Plaza Constitución, Melo"
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3"
                    />
                </div>
            </div>

            <p class="mt-6 mb-2 text-sm font-semibold">Ubicación en el mapa</p>

            <div class="overflow-hidden rounded-2xl border border-[#cbd5cd]">
                <div
                    bind:this={mapContainer}
                    class="h-[420px] w-full"
                ></div>
            </div>

            <EstadoDireccionMapa estado={estadoDireccion} />
            {#if mensajeMapa}
                <p class="mt-2 text-sm text-red-700">{mensajeMapa}</p>
            {/if}

            <p class="mt-3 text-sm text-[#52675a]">
                {latitud === null
                    ? 'Todavía no seleccionaste una ubicación.'
                    : `Latitud: ${latitud} | Longitud: ${longitud}`}
            </p>
        </div>

        <!-- FOTOGRAFIAS -->
        <div class="rounded-2xl border border-[#ded8cf] bg-white p-6 shadow-sm">
            <h2 class="mb-3 text-xl font-bold text-[#26382e]">Fotografías</h2>

            <p class="mb-4 text-sm text-[#738078]">
                Hasta 5 imágenes JPG, PNG o WEBP, de máximo 5 MB cada una.
            </p>

            <input
                type="file"
                name="recursos"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onchange={manejarImagenes}
                class="w-full rounded-xl border border-dashed border-[#cbd5cd] bg-[#fafbf9] p-5"
            />

            {#if archivos.length > 0}
                <p class="mt-3 text-sm text-[#52675a]">
                    {archivos.length} imágenes seleccionadas.
                </p>
            {/if}

            {#if evento?.recursos.length}
                <div class="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                    {#each evento.recursos as recurso (recurso.id)}
                        <img
                            decoding="async"
                            loading="lazy"
                            fetchpriority="auto"
                            src={recurso.uri}
                            alt="Imagen guardada del evento"
                            class="h-28 w-full rounded-xl object-cover"
                        />
                    {/each}
                </div>
            {/if}
        </div>

        <!-- ENTRADA -->
        <div class="rounded-2xl border border-[#ded8cf] bg-white p-6 shadow-sm">
            <h2 class="mb-5 text-xl font-bold text-[#26382e]">Entrada</h2>

            <div class="flex gap-6">
                <label class="flex items-center gap-2">
                    <input
                        type="radio"
                        name="tipo_entrada"
                        value="gratuito"
                        bind:group={tipoEntrada}
                    />
                    Gratuita
                </label>

                <label class="flex items-center gap-2">
                    <input
                        type="radio"
                        name="tipo_entrada"
                        value="pago"
                        bind:group={tipoEntrada}
                    />
                    Paga
                </label>
                <label class="flex items-center gap-2"
                    ><input
                        type="radio"
                        name="tipo_entrada"
                        value="confirmar"
                        bind:group={tipoEntrada}
                    /> A confirmar</label
                >
            </div>

            {#if tipoEntrada === 'pago'}
                <div class="mt-5 max-w-xs">
                    <label
                        for="precio"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Precio ($UYU)
                    </label>
                    <input
                        id="precio"
                        type="number"
                        required
                        min="0.01"
                        step="0.01"
                        value={precio}
                        oninput={(e) => (precio = e.currentTarget.value)}
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3"
                    />
                </div>
            {/if}
        </div>

        <!-- CONTACTO -->
        <div class="rounded-2xl border border-[#ded8cf] bg-white p-6 shadow-sm">
            <h2 class="mb-5 text-xl font-bold text-[#26382e]">Datos de contacto</h2>

            <div class="grid gap-5 md:grid-cols-2">
                <div>
                    <label
                        for="telefono"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Teléfono
                    </label>
                    <input
                        id="telefono"
                        name="telefono"
                        type="tel"
                        bind:value={telefono}
                        maxlength="30"
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3"
                    />
                </div>

                <div>
                    <label
                        for="correo"
                        class="mb-2 block text-sm font-semibold"
                    >
                        Correo electrónico
                    </label>
                    <input
                        id="correo"
                        name="correo"
                        type="email"
                        bind:value={correo}
                        class="w-full rounded-xl border-[#d7d3cc] bg-[#fcfbf8] px-4 py-3"
                    />
                </div>

                <div class="md:col-span-2">
                    <input
                        type="hidden"
                        name="redes"
                        value={redes}
                    />{#if redes}<p class="mb-3 text-sm text-[#58685f]">
                            Referencia anterior: {redes}
                        </p>{/if}<RedesSocialesFormulario bind:value={redesSociales} />
                </div>
            </div>
        </div>

        <!-- MENSAJES -->
        {#if mensaje}
            <div
                role="alert"
                class="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800"
            >
                {mensaje}
            </div>
        {/if}

        <div class="rounded-xl border border-[#ead79c] bg-[#fff8e5] p-5 text-sm text-[#67582d]">
            {publicado
                ? 'Al guardar, el evento dejará de estar publicado y volverá a revisión del administrador.'
                : 'Los eventos enviados quedan pendientes de revisión del administrador.'}
        </div>

        <!-- BOTONES -->
        <div
            class="flex flex-col-reverse gap-3 border-t border-[#ded8cf] pt-6 sm:flex-row sm:justify-end"
        >
            <a
                href="/organizador/eventos"
                class="rounded-xl border border-[#c8c4bd] bg-white px-6 py-3 text-center text-sm font-semibold"
            >
                Cancelar
            </a>

            {#if !publicado}<button
                    type="submit"
                    name="accion"
                    value="borrador"
                    formnovalidate
                    disabled={guardando ||
                        cargandoCategorias ||
                        categorias.length === 0 ||
                        !!errorCategorias}
                    class="rounded-xl border border-[#9eaea2] bg-[#d7e5db] px-6 py-3 text-sm font-semibold text-[#35483c] disabled:opacity-50"
                >
                    {guardando ? 'Guardando...' : 'Guardar borrador'}
                </button>{/if}

            <button
                type="submit"
                name="accion"
                value="revision"
                disabled={guardando ||
                    cargandoCategorias ||
                    categorias.length === 0 ||
                    !!errorCategorias}
                class="rounded-xl bg-[#D89994] px-6 py-3 text-sm font-semibold text-[#442b29] disabled:opacity-50"
            >
                {guardando
                    ? 'Guardando...'
                    : publicado
                      ? 'Guardar y enviar a revisión'
                      : 'Enviar a revisión'}
            </button>
        </div>
    </form>
</section>
