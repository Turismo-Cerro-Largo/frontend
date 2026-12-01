<script lang="ts">
    import { onMount } from 'svelte';
    import * as env from '$app/env/public';
    import type mapboxgl from 'mapbox-gl';
    import 'mapbox-gl/dist/mapbox-gl.css';
    import type { LugarMapa } from '#lib/types/mapa.ts';
    import type { LocalidadPublica } from '#lib/types/localidad.ts';
    import { iconoCategoria } from './iconos';
    let {
        lugares,
        localidades,
        localidadSeleccionada,
        vista3d = false,
        oscuro,
        zoomMaximo = 12,
        pantallaCompleta = false,
        seleccionado,
        seleccionar,
    }: {
        lugares: LugarMapa[];
        localidades: LocalidadPublica[];
        vista3d?: boolean;
        zoomMaximo?: number;
        oscuro?: boolean;
        pantallaCompleta?: boolean;
        seleccionado?: LugarMapa;
        seleccionar?: (grupo: LugarMapa[]) => void;
        localidadSeleccionada?: LocalidadPublica;
    } = $props();
    let contenedor: HTMLDivElement;
    let mapa = $state<mapboxgl.Map | null>(null);
    let fallo = $state('');
    let listo = $state(false);
    let encuadrado = false;
    let libreria: typeof import('mapbox-gl').default;
    let reducirMovimiento = $state(false);
    onMount(() => {
        const token = env.PUBLIC_MAPBOX_TOKEN;
        if (!token?.startsWith('pk.')) {
            fallo = 'El mapa no está configurado. Podés consultar los lugares en la lista.';
            return;
        }
        let activo = true;
        const preferencia = window.matchMedia('(prefers-reduced-motion: reduce)');
        /** Sincroniza el estado del componente con la informacion actual. */
        const actualizar = () => {
            return (reducirMovimiento = preferencia.matches);
        };
        actualizar();
        preferencia.addEventListener('change', actualizar);
        void import('mapbox-gl')
            .then(({ default: modulo }) => {
                if (!activo) {
                    return;
                }
                libreria = modulo;
                const instanciaMapa = new libreria.Map({
                    container: contenedor,
                    accessToken: token,
                    style: 'mapbox://styles/mapbox/standard',
                    center: [-54.17, -32.35],
                    zoom: 8,
                    maxBounds: [
                        [-55.7, -33.4],
                        [-52.9, -31.4],
                    ],
                    maxPitch: 60,
                });
                mapa = instanciaMapa;
                instanciaMapa.addControl(
                    new libreria.NavigationControl(),
                    pantallaCompleta ? 'top-left' : 'top-right'
                );
                instanciaMapa.on('load', () => {
                    listo = true;
                    fallo = '';
                });
                instanciaMapa.on('error', () => {
                    fallo =
                        'No se pudo cargar una parte del mapa. Revisá la conexión; los lugares siguen disponibles en la lista.';
                });
            })
            .catch(() => {
                if (activo) {
                    fallo =
                        'Tu navegador no pudo iniciar el mapa interactivo. Consultá los lugares en la lista.';
                }
            });
        return () => {
            activo = false;
            preferencia.removeEventListener('change', actualizar);
            mapa?.remove();
            mapa = null;
        };
    });
    $effect(() => {
        if (!mapa || !listo) {
            return;
        }
        mapa.easeTo({
            pitch: vista3d ? 60 : 0,
            bearing: vista3d ? -20 : 0,
            duration: reducirMovimiento ? 0 : 500,
        });
    });
    $effect(() => {
        if (!mapa || !listo || oscuro === undefined) {
            return;
        }
        mapa.setConfigProperty('basemap', 'lightPreset', oscuro ? 'night' : 'day');
    });
    $effect(() => {
        const instanciaMapa = mapa;
        if (!instanciaMapa || !listo) {
            return;
        }
        const grupos = new Map<string, LugarMapa[]>();
        for (const lugar of lugares) {
            const latitud = Number(lugar.latitud),
                longitud = Number(lugar.longitud);
            if (
                !Number.isFinite(latitud) ||
                !Number.isFinite(longitud) ||
                Math.abs(latitud) > 90 ||
                Math.abs(longitud) > 180
            ) {
                continue;
            }
            const clave = `${longitud},${latitud}`;
            grupos.set(clave, [...(grupos.get(clave) || []), lugar]);
        }
        const marcadores: mapboxgl.Marker[] = [];
        const limitesGrupo = new libreria.LngLatBounds();
        for (const [clave, grupo] of grupos) {
            const [longitud, latitud] = clave.split(',').map(Number);
            const contenido = document.createElement('div');
            for (const lugar of grupo) {
                const enlace = document.createElement('a');
                enlace.href = `/lugares/${lugar.id}`;
                enlace.textContent = `${lugar.nombre} →`;
                enlace.style.cssText = 'display:block;color:#28654d;font-weight:600;padding:8px 0;';
                contenido.append(enlace);
                const descripcion = document.createElement('p');
                descripcion.textContent = `${lugar.categoria.nombre} · ${lugar.localidad}`;
                contenido.append(descripcion);
            }
            const boton = document.createElement('button');
            boton.type = 'button';
            boton.textContent = grupo.length > 1 ? String(grupo.length) : '●';
            boton.setAttribute('aria-label', grupo.map((lugar) => lugar.nombre).join(', '));
            boton.style.cssText =
                'background:#28654d;color:white;border:3px solid white;border-radius:50%;width:36px;height:36px;box-shadow:0 2px 8px #0005;cursor:pointer;';
            const tipo = grupo.find((lugar) => lugar.evento)?.categoria ?? grupo[0].categoria;
            const icono = iconoCategoria(tipo);
            if (icono) {
                boton.style.backgroundColor = icono.color;
                if (grupo.length === 1) {
                    const imagen = document.createElement('img');
                    imagen.decoding = 'async';
                    imagen.fetchPriority = 'auto';
                    imagen.src = icono.url;
                    imagen.alt = '';
                    imagen.style.cssText = 'width:20px;height:20px;margin:auto;';
                    boton.replaceChildren(imagen);
                }
            }
            const marcador = new libreria.Marker({ element: boton }).setLngLat([longitud, latitud]);
            const alSeleccionar = seleccionar;
            if (alSeleccionar) {
                boton.addEventListener('click', () => alSeleccionar(grupo));
            } else {
                marcador.setPopup(new libreria.Popup({ offset: 22 }).setDOMContent(contenido));
            }
            marcador.addTo(instanciaMapa);
            marcadores.push(marcador);
            limitesGrupo.extend([longitud, latitud]);
        }
        if (!limitesGrupo.isEmpty() && (!pantallaCompleta || !encuadrado)) {
            instanciaMapa.fitBounds(limitesGrupo, {
                padding: pantallaCompleta ? 20 : 65,
                maxZoom: zoomMaximo,
                pitch: vista3d ? 60 : 0,
                bearing: vista3d ? -20 : 0,
                duration: reducirMovimiento ? 0 : 500,
            });
            encuadrado = true;
        }
        return () => marcadores.forEach((instanciaMapa) => instanciaMapa.remove());
    });
    $effect(() => {
        if (!mapa || !listo || !seleccionado) {
            return;
        }
        const latitud = Number(seleccionado.latitud),
            longitud = Number(seleccionado.longitud);
        if (
            Number.isFinite(latitud) &&
            Number.isFinite(longitud) &&
            Math.abs(latitud) <= 90 &&
            Math.abs(longitud) <= 180
        ) {
            mapa.easeTo({
                center: [longitud, latitud],
                zoom: Math.max(mapa.getZoom(), 13),
                pitch: vista3d ? 60 : 0,
                bearing: vista3d ? -20 : 0,
                duration: reducirMovimiento ? 0 : 500,
            });
        }
    });
    $effect(() => {
        const instanciaMapa = mapa;
        const localidad = localidadSeleccionada;
        if (!instanciaMapa || !listo || !localidad) {
            return;
        }
        const latitud = localidad.latitud,
            longitud = localidad.longitud;
        if (
            latitud === null ||
            longitud === null ||
            !Number.isFinite(latitud) ||
            !Number.isFinite(longitud) ||
            Math.abs(latitud) > 90 ||
            Math.abs(longitud) > 180
        ) {
            return;
        }
        const limites = localidad.limites;
        if (
            limites &&
            limites.every(
                ([lng, latitud]) =>
                    Number.isFinite(lng) &&
                    Number.isFinite(latitud) &&
                    Math.abs(lng) <= 180 &&
                    Math.abs(latitud) <= 90
            )
        ) {
            instanciaMapa.fitBounds(limites, {
                padding: 60,
                maxZoom: 13,
                pitch: vista3d ? 60 : 0,
                bearing: vista3d ? -20 : 0,
                duration: reducirMovimiento ? 0 : 800,
            });
        } else {
            instanciaMapa.easeTo({
                center: [longitud, latitud],
                zoom: 13,
                pitch: vista3d ? 60 : 0,
                bearing: vista3d ? -20 : 0,
                duration: reducirMovimiento ? 0 : 800,
            });
        }
    });
    $effect(() => {
        const instanciaMapa = mapa;
        if (!instanciaMapa || !listo) {
            return;
        }
        const marcadores: mapboxgl.Marker[] = [];
        for (const localidad of localidades) {
            const latitud = localidad.latitud,
                longitud = localidad.longitud;
            if (
                latitud === null ||
                longitud === null ||
                !Number.isFinite(latitud) ||
                !Number.isFinite(longitud) ||
                Math.abs(latitud) > 90 ||
                Math.abs(longitud) > 180
            ) {
                continue;
            }
            const boton = document.createElement('button');
            boton.type = 'button';
            boton.setAttribute('aria-label', 'Explorar ' + localidad.nombre);
            boton.style.cssText =
                'width:46px;height:46px;border:3px solid white;border-radius:50%;background:#b78936;color:white;box-shadow:0 3px 12px #0005;cursor:pointer;overflow:hidden;display:grid;place-items:center;font-size:24px;';
            if (localidad.icono) {
                const imagen = document.createElement('img');
                imagen.decoding = 'async';
                imagen.fetchPriority = 'auto';
                imagen.src = localidad.icono;
                imagen.alt = '';
                imagen.style.cssText = 'width:100%;height:100%;object-fit:cover;';
                boton.append(imagen);
            } else {
                boton.textContent = '⌖';
            }
            const enlace = document.createElement('a');
            enlace.href = '/localidades/' + encodeURIComponent(localidad.slug);
            enlace.textContent = 'Explorar ' + localidad.nombre + ' →';
            enlace.style.cssText = 'color:#28654d;font-weight:600;';
            const contenido = document.createElement('div');
            contenido.append(enlace);
            if (localidad.descripcion) {
                const descripcion = document.createElement('p');
                descripcion.textContent = localidad.descripcion;
                contenido.append(descripcion);
            }
            marcadores.push(
                new libreria.Marker({ element: boton })
                    .setLngLat([longitud, latitud])
                    .setPopup(new libreria.Popup({ offset: 25 }).setDOMContent(contenido))
                    .addTo(instanciaMapa)
            );
        }
        return () => marcadores.forEach((marcador) => marcador.remove());
    });
</script>

<svelte:head
    ><link
        rel="preconnect"
        href="https://api.mapbox.com"
        crossorigin="anonymous"
    /></svelte:head
>
<div
    class="mapa"
    class:pantallaCompleta
>
    <div
        bind:this={contenedor}
        class="lienzo"
        aria-label="Mapa interactivo de lugares publicados"
        aria-busy={!listo && !fallo}
    ></div>
    {#if !listo && !fallo}<p
            class="cargando"
            role="status"
        >
            Cargando mapa…
        </p>{/if}{#if fallo}<p
            class="fallo"
            role="status"
        >
            {fallo}
        </p>{/if}
</div>

<style>
    .cargando {
        position: absolute;
        inset: 50% 16px auto;
        margin: 0;
        text-align: center;
        color: var(--color-muted);
        font-size: 14px;
        pointer-events: none;
    }
    .mapa {
        position: relative;
        min-height: 500px;
        height: 65vh;
        border-radius: 16px;
        overflow: hidden;
        background: #e6ede5;
    }
    .lienzo {
        width: 100%;
        height: 100%;
    }
    .fallo {
        position: absolute;
        bottom: 16px;
        left: 16px;
        right: 16px;
        padding: 14px;
        border-radius: 8px;
        background: white;
        color: #8a4120;
        box-shadow: 0 2px 10px #0002;
        font-size: 13px;
    }
    @media (max-width: 600px) {
        .mapa {
            min-height: 380px;
            height: 55vh;
        }
    }
    .mapa.pantallaCompleta {
        height: 100%;
        min-height: 0;
        border-radius: 0;
    }
    .pantallaCompleta :global(.mapboxgl-ctrl-top-left) {
        top: 64px;
    }
</style>
