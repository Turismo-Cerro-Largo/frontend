<script lang="ts">
    import { onDestroy, onMount } from 'svelte';
    import mapaSvg from '#lib/assets/cerro-largo-360-mapa-localidades-v2.svg?raw';
    const mapa = mapaSvg.replace(/<\?xml[^>]*\?>/, '');
    import type { LocalidadPublica } from '#lib/types/localidad.ts';
    import { body, card, container, h2, h3, label, sectionAfterHero } from '#lib/styles/tokens.ts';

    type Localidad = {
        id: string;
        svgId: string;
        nombre: string;
        img: string;
        href: string;
        icono?: string | null;
    };

    const baseLocalidades: Localidad[] = [
        {
            id: 'Melo',
            svgId: 'melo',
            nombre: 'Melo',
            img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRnfmJFRbJJC-ajemxVkoRbgmdKx2_z_VCmSqGMPPj_5AFW-DAdqIoUz5lf&s=10',
            href: '/localidades/Melo',
        },
        {
            id: 'Rio-Branco',
            svgId: 'rio-branco',
            nombre: 'Río Branco',
            img: 'https://www.infoturismo19.com.uy/wp-content/uploads/2023/08/PUENTE-1024x717-1.png',
            href: '/localidades/Rio-Branco',
        },
        {
            id: 'Centurion',
            svgId: 'centurion',
            nombre: 'Centurión',
            img: 'https://www.infoturismo19.com.uy/wp-content/uploads/2023/08/PAASO-CENTURION-2-1-600x400.jpg',
            href: '/localidades/Centurion',
        },
        {
            id: 'Tupambae',
            svgId: 'tupambae',
            nombre: 'Tupambaé',
            img: 'https://destinocerrolargo.uy/wp-content/uploads/2024/08/cueva_murcielagos1-780x470.jpg',
            href: '/localidades/Tupambae',
        },
        {
            id: 'Acegua',
            svgId: 'acegua',
            nombre: 'Aceguá',
            img: 'https://cantoyfogon.com.uy/inicio/wp-content/uploads/2026/04/acegua.jpg',
            href: '/localidades/Acegua',
        },
        {
            id: 'Laguna-Merin',
            svgId: 'laguna-merin',
            nombre: 'Laguna Merín',
            img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTSqLiPMa-bTdadB7BdCuO-SIN2krQqJmwjUaYPhDha7QfmwSKn9YDHSC8&s=10',
            href: '/localidades/Laguna-Merin',
        },
        {
            id: 'Fraile-Muerto',
            svgId: 'fraile-muerto',
            nombre: 'Fraile Muerto',
            img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQA9_VtZF_LmEw_N1N_HZiKD9mxkYOcYDDxc9xXDuEi5P0Ps5gU0QIsdsY&s=10',
            href: '/localidades/Fraile-Muerto',
        },
        {
            id: 'Isidoro-Noblia',
            svgId: 'isidoro-noblia',
            nombre: 'Isidoro Noblía',
            img: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQxj0f-GbTlu_7MyyF4UaLpitqtb5wP9COTR4qriQZ7qFSIuuN95syFhYM&s=10',
            href: '/localidades/Isidoro-Noblia',
        },
        {
            id: 'Arevalo',
            svgId: 'arevalo',
            nombre: 'Arévalo',
            img: 'https://www.ambiente.gub.uy/oan/wp-content/uploads/2020/12/05-11.jpg',
            href: '/localidades/Arevalo',
        },
        {
            id: 'Placido-Rosas',
            svgId: 'placido-rosas',
            nombre: 'Plácido Rosas',
            img: 'https://www.ambiente.gub.uy/oan/wp-content/uploads/2020/12/01-12.jpg',
            href: '/localidades/Placido-Rosas',
        },
    ];

    let { registros }: { registros: LocalidadPublica[] | null } = $props();
    const localidades = $derived(
        registros === null
            ? baseLocalidades
            : registros.map((registro) => {
                  const base = baseLocalidades.find((item) => item.id === registro.slug);
                  return {
                      id: registro.slug,
                      svgId: registro.slug.toLowerCase(),
                      nombre: registro.nombre,
                      img:
                          base?.img ?? registro.icono ?? '/cerro-largo-360-mapa-localidades-v2.svg',
                      href: '/localidades/' + registro.slug,
                      icono: registro.icono,
                  };
              })
    );
    let selectedIndex = $state(0);
    let mapObject = $state<HTMLDivElement | undefined>(undefined);
    let cleanupMapListeners: Array<() => void> = [];

    let selected = $derived(localidades[selectedIndex] ?? localidades[0]);

    /** Retira los listeners del mapa que ya no deben seguir activos. */
    function clearMapListeners() {
        cleanupMapListeners.forEach((cleanup) => cleanup());
        cleanupMapListeners = [];
    }

    /** Obtiene el documento SVG integrado cuando ya esta disponible en el navegador. */
    function getSvgDocument() {
        return mapObject ?? null;
    }

    /** Sincroniza el marcador o la localidad destacada con la seleccion actual. */
    function updateMapSelection(index = selectedIndex) {
        const svgDocument = getSvgDocument();
        if (!svgDocument) {
            return;
        }

        const activeSvgId = localidades[index]?.svgId;

        svgDocument.querySelectorAll<SVGGElement>('g.localidad').forEach((group) => {
            const ficha = localidades.find((item) => item.svgId === group.id);
            group.style.display = ficha ? '' : 'none';
            const anterior = group.querySelector('image.localidad-icono');
            anterior?.remove();
            const punto = group.querySelector<SVGCircleElement>('circle.marcador');
            if (ficha?.icono && punto) {
                const x = Number(punto.getAttribute('cx'));
                const y = Number(punto.getAttribute('cy'));
                if (Number.isFinite(x) && Number.isFinite(y)) {
                    const imagen = svgDocument.ownerDocument.createElementNS(
                        'http://www.w3.org/2000/svg',
                        'image'
                    );
                    imagen.setAttribute('class', 'localidad-icono');
                    imagen.setAttribute('href', ficha.icono);
                    imagen.setAttribute('x', String(x - 160));
                    imagen.setAttribute('y', String(y - 160));
                    imagen.setAttribute('width', '320');
                    imagen.setAttribute('height', '320');
                    imagen.setAttribute('preserveAspectRatio', 'xMidYMid slice');
                    imagen.setAttribute('style', 'clip-path:circle(50%);pointer-events:none');
                    group.insertBefore(imagen, group.querySelector('text.nombre'));
                }
            }
            const isSelected = group.id === activeSvgId;

            if (isSelected) {
                group.setAttribute('data-selected', 'true');
                group.setAttribute('aria-pressed', 'true');
            } else {
                group.removeAttribute('data-selected');
                group.setAttribute('aria-pressed', 'false');
            }
        });
    }

    /** Selecciona la localidad de la tarjeta y sincroniza el mapa de la portada. */
    function selectLocalidad(index: number) {
        const normalizedIndex =
            ((index % localidades.length) + localidades.length) % localidades.length;

        selectedIndex = normalizedIndex;
        updateMapSelection(normalizedIndex);
    }

    /** Retrocede a la localidad anterior respetando el recorrido circular de las tarjetas. */
    function previousLocalidad() {
        selectLocalidad((selectedIndex - 1 + localidades.length) % localidades.length);
    }

    /** Avanza a la siguiente localidad respetando el recorrido circular de las tarjetas. */
    function nextLocalidad() {
        selectLocalidad((selectedIndex + 1) % localidades.length);
    }

    let gesto: { id: number; x: number; y: number } | null = null;

    /** Guarda el punto inicial del gesto para distinguir un toque de un arrastre. */
    function iniciarGesto(event: TouchEvent) {
        gesto = null;
        if (event.touches.length !== 1 || localidades.length < 2) {
            return;
        }
        if (event.target instanceof Element && event.target.closest('a, button')) {
            return;
        }

        const dedo = event.touches[0];
        gesto = { id: dedo.identifier, x: dedo.clientX, y: dedo.clientY };
    }

    /** Interpreta el gesto final y libera su estado temporal. */
    function terminarGesto(event: TouchEvent) {
        const inicio = gesto;
        gesto = null;
        if (!inicio || event.touches.length) {
            return;
        }

        const dedo = Array.from(event.changedTouches).find(
            (touch) => touch.identifier === inicio.id
        );
        if (!dedo) {
            return;
        }
        const horizontal = dedo.clientX - inicio.x;
        const vertical = dedo.clientY - inicio.y;
        if (Math.abs(horizontal) < 45 || Math.abs(horizontal) <= Math.abs(vertical) * 1.5) {
            return;
        }

        if (horizontal < 0) {
            nextLocalidad();
        } else {
            previousLocalidad();
        }
    }

    /** Conecta los elementos del mapa cuando termina su carga. */
    function handleMapLoad() {
        clearMapListeners();

        const svgDocument = getSvgDocument();
        if (!svgDocument) {
            return;
        }

        svgDocument.querySelectorAll<SVGGElement>('g.localidad').forEach((group) => {
            const index = localidades.findIndex((localidad) => localidad.svgId === group.id);
            if (index === -1) {
                return;
            }

            group.setAttribute('role', 'button');
            group.setAttribute('aria-pressed', index === selectedIndex ? 'true' : 'false');

            /** Procesa la seleccion realizada mediante un clic. */
            const handleClick = () => {
                selectLocalidad(index);
            };

            /** Gestiona las teclas de navegacion del componente. */
            const handleKeydown = (event: KeyboardEvent) => {
                if (event.key !== 'Enter' && event.key !== ' ') {
                    return;
                }

                event.preventDefault();
                selectLocalidad(index);
            };

            group.addEventListener('click', handleClick);
            group.addEventListener('keydown', handleKeydown);

            cleanupMapListeners.push(() => {
                group.removeEventListener('click', handleClick);
                group.removeEventListener('keydown', handleKeydown);
            });
        });

        updateMapSelection();
    }

    onMount(handleMapLoad);
    onDestroy(clearMapListeners);
</script>

<section class={sectionAfterHero}>
    <div class={container}>
        <div class="mb-5 flex flex-col gap-2 md:mb-7">
            <h2 class={h2}>Descubrí Cerro Largo</h2>
            <p class={`max-w-2xl ${body}`}>
                Elegí una localidad en el mapa y empezá a recorrer el departamento.
            </p>
        </div>

        {#if localidades.length}
            <div class="grid gap-5 md:gap-6 lg:grid-cols-[0.82fr_1.18fr] lg:items-stretch lg:gap-8">
                <div
                    class="order-1 flex min-h-72 items-center justify-center overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-50 p-2 sm:min-h-96 sm:p-4 lg:order-2 lg:min-h-126 lg:p-5"
                >
                    <div
                        bind:this={mapObject}
                        class="mapa-svg block h-full min-h-72 max-h-125 w-full sm:min-h-96 lg:min-h-125"
                    >
                        {@html mapa}
                    </div>
                </div>

                <div class="order-2 lg:order-1">
                    <div>
                        <article
                            class={`h-140 w-full min-w-0 touch-pan-y touch-pinch-zoom overflow-hidden ${card} sm:h-152 lg:h-152`}
                            aria-live="polite"
                            ontouchstart={iniciarGesto}
                            ontouchend={terminarGesto}
                            ontouchcancel={() => {
                                gesto = null;
                            }}
                        >
                            <div class="flex h-full flex-col bg-white">
                                <div
                                    class="relative h-56 shrink-0 overflow-hidden bg-zinc-100 sm:h-64 lg:h-72"
                                >
                                    <img
                                        decoding="async"
                                        loading="lazy"
                                        fetchpriority="auto"
                                        src={selected.img}
                                        alt={selected.nombre}
                                        class="absolute inset-0 h-full w-full object-cover"
                                    />

                                    <div
                                        class="pointer-events-none absolute inset-0 bg-linear-to-t from-black/60 via-black/10 to-transparent"
                                    ></div>

                                    <div
                                        class="absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[10.5px] font-medium uppercase tracking-[0.08em] text-zinc-700 shadow-sm backdrop-blur-sm"
                                    >
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            viewBox="0 0 256 256"
                                            class="size-3.25 shrink-0 fill-current text-amber-500"
                                            aria-hidden="true"
                                        >
                                            <path
                                                d="M128,64a40,40,0,1,0,40,40A40,40,0,0,0,128,64Zm0,64a24,24,0,1,1,24-24A24,24,0,0,1,128,128Zm0-112a88.1,88.1,0,0,0-88,88c0,31.4,14.51,64.68,42,96.25a254.19,254.19,0,0,0,41.45,38.3,8,8,0,0,0,9.18,0A254.19,254.19,0,0,0,174,200.25c27.45-31.57,42-64.85,42-96.25A88.1,88.1,0,0,0,128,16Zm0,206c-16.53-13-72-60.75-72-118a72,72,0,0,1,144,0C200,161.23,144.53,209,128,222Z"
                                            ></path>
                                        </svg>
                                        Cerro Largo
                                    </div>

                                    <div
                                        class="absolute bottom-4 right-4 rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-sm"
                                    >
                                        {String(selectedIndex + 1).padStart(2, '0')} /
                                        {String(localidades.length).padStart(2, '0')}
                                    </div>
                                </div>

                                <div
                                    class="flex min-h-0 flex-1 flex-col bg-white p-5 sm:p-6 lg:p-7"
                                >
                                    <div class="min-h-0">
                                        <p class={`mb-2 ${label}`}>Localidad</p>
                                        <h3 class={h3}>{selected.nombre}</h3>
                                        <p class={`mt-3 max-w-md leading-relaxed ${body}`}>
                                            Conocé {selected.nombre} y encontrá lugares, actividades y
                                            experiencias para sumar a tu recorrido.
                                        </p>
                                    </div>

                                    <div
                                        class="mt-auto flex shrink-0 items-center justify-between gap-4 pt-5"
                                    >
                                        <a
                                            href={selected.href}
                                            class="inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-700 hover:text-zinc-950"
                                        >
                                            Explorar localidad

                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                viewBox="0 0 256 256"
                                                class="size-3.75 shrink-0 fill-current"
                                                aria-hidden="true"
                                            >
                                                <path
                                                    d="M200,64V168a8,8,0,0,1-16,0V83.31L69.66,197.66a8,8,0,0,1-11.32-11.32L172.69,72H88a8,8,0,0,1,0-16H192A8,8,0,0,1,200,64Z"
                                                ></path>
                                            </svg>
                                        </a>

                                        <div class="flex items-center gap-2">
                                            <button
                                                type="button"
                                                class="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-950 text-white shadow-sm active:bg-zinc-800"
                                                aria-label="Localidad anterior"
                                                onclick={previousLocalidad}
                                            >
                                                <svg
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    viewBox="0 0 256 256"
                                                    class="size-4.25 shrink-0 fill-current"
                                                    aria-hidden="true"
                                                >
                                                    <path
                                                        d="M224,128a8,8,0,0,1-8,8H59.31l58.35,58.34a8,8,0,0,1-11.32,11.32l-72-72a8,8,0,0,1,0-11.32l72-72a8,8,0,0,1,11.32,11.32L59.31,120H216A8,8,0,0,1,224,128Z"
                                                    ></path>
                                                </svg>
                                            </button>

                                            <button
                                                type="button"
                                                class="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-950 text-white shadow-sm active:bg-zinc-800"
                                                aria-label="Siguiente localidad"
                                                onclick={nextLocalidad}
                                            >
                                                <svg
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    viewBox="0 0 256 256"
                                                    class="size-4.25 shrink-0 fill-current"
                                                    aria-hidden="true"
                                                >
                                                    <path
                                                        d="M221.66,133.66l-72,72a8,8,0,0,1-11.32-11.32L196.69,136H40a8,8,0,0,1,0-16H196.69L138.34,61.66a8,8,0,0,1,11.32-11.32l72,72A8,8,0,0,1,221.66,133.66Z"
                                                    ></path>
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </article>
                    </div>
                </div>
            </div>
        {:else}<p>No hay localidades visibles por ahora.</p>{/if}
    </div>
</section>

<style>
    .mapa-svg :global(svg) {
        display: block;
        width: 100%;
        height: 100%;
        min-height: inherit;
        max-height: 500px;
    }
</style>
