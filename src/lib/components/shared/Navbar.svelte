<script lang="ts">
    import { page } from '$app/state';
    import { afterNavigate } from '$app/navigation';
    import { onMount } from 'svelte';
    import { fly, fade } from 'svelte/transition';
    import MenuCuenta from './MenuCuenta.svelte';

    let { solid = false }: { solid?: boolean } = $props();
    let scrolled = $state(false);
    let menuAbierto = $state(false);
    let reducirMovimiento = $state(false);
    let botonMenu: HTMLButtonElement;
    const menuId = $props.id();

    /** Cierra el menu de navegacion cuando termina la interaccion. */
    function cerrarMenu() {
        menuAbierto = false;
        botonMenu?.focus();
    }

    afterNavigate(() => (menuAbierto = false));
    onMount(() => {
        const movimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
        const escritorio = window.matchMedia('(min-width: 768px)');
        /** Lee la preferencia de movimiento reducido antes de activar animaciones o rotaciones. */
        const actualizarMovimiento = () => {
            return (reducirMovimiento = movimiento.matches);
        };
        /** Actualiza el estado responsive cuando cambia el ancho disponible. */
        const actualizarPantalla = () => {
            if (escritorio.matches) {
                menuAbierto = false;
            }
        };
        actualizarMovimiento();
        movimiento.addEventListener('change', actualizarMovimiento);
        escritorio.addEventListener('change', actualizarPantalla);
        return () => {
            movimiento.removeEventListener('change', actualizarMovimiento);
            escritorio.removeEventListener('change', actualizarPantalla);
        };
    });

    $effect(() => {
        /** Actualiza el estado que depende del desplazamiento visible. */
        function onScroll() {
            scrolled = window.scrollY > 80;
        }

        onScroll();

        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    });

    const links = [
        { href: '/lugares', label: 'Destinos' },
        { href: '/mapa', label: 'Mapa' },
        { href: '/radios-locales', label: 'Radios locales' },
        { href: '/eventos', label: 'Eventos' },
    ];
</script>

<svelte:window
    onkeydown={(event) => {
        if (event.key === 'Escape' && menuAbierto) {
            event.preventDefault();
            cerrarMenu();
        }
    }}
/>

<nav
    aria-label="Navegación principal"
    class="
        fixed
        top-0 left-0
        z-50
        w-full
        font-Poppins
        transition-[background-color,border-color,box-shadow]
        duration-500
        ease-out

        {solid || scrolled || menuAbierto
        ? 'bg-white border-b border-black/5 shadow-sm'
        : 'bg-transparent border-b border-transparent'}
    "
>
    <div
        class="
            mx-auto
            flex
            h-18 md:h-22
            max-w-[1600px]
            items-center
            justify-between
            px-5
            md:px-10
            lg:px-14
        "
    >
        <a
            href="/"
            class="
                shrink-0
                text-[17px]
                md:text-[36px]
                font-semibold
                tracking-[-0.03em]
                transition-colors
                duration-500
                font-Cave

                {solid || scrolled || menuAbierto ? 'text-zinc-900' : 'text-white'}
            "
        >
            Cerro Largo
            <span class="font-normal opacity-70">360</span>
        </a>

        <div class="flex items-center gap-2 md:hidden">
            {#if page.data.cuenta}<MenuCuenta claro={solid || scrolled || menuAbierto} />{/if}
            <button
                bind:this={botonMenu}
                type="button"
                class="
                    flex
                    h-11 w-11
                    items-center
                    justify-center
                    rounded-full
                    transition-colors
                    duration-300

                    {solid || scrolled || menuAbierto
                    ? 'text-zinc-900 hover:bg-zinc-100'
                    : 'text-white hover:bg-white/10'}
                "
                aria-label={menuAbierto ? 'Cerrar menú' : 'Abrir menú'}
                aria-expanded={menuAbierto}
                aria-controls={menuId}
                onclick={() => (menuAbierto = !menuAbierto)}
            >
                {#if menuAbierto}
                    <svg
                        aria-hidden="true"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                    >
                        <path d="M6 6L18 18" />
                        <path d="M18 6L6 18" />
                    </svg>
                {:else}
                    <svg
                        aria-hidden="true"
                        width="25"
                        height="25"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                    >
                        <path d="M4 8H20" />
                        <path d="M4 16H20" />
                    </svg>
                {/if}
            </button>
        </div>
        <div
            class="
                    absolute
                    left-1/2
                    -translate-x-1/2
                    hidden md:flex
                    items-center
                    gap-8
                    lg:gap-10
                "
        >
            {#each links as link}
                <a
                    href={link.href}
                    aria-current={page.url.pathname === link.href ||
                    page.url.pathname.startsWith(link.href + '/')
                        ? 'page'
                        : undefined}
                    class="
                            relative
                            text-[13px]
                            font-medium
                            tracking-[-0.01em]
                            transition-colors
                            duration-300

                            after:absolute
                            after:-bottom-1.5
                            after:left-0
                            after:h-px
                            after:w-full after:origin-left after:scale-x-0
                            after:bg-current
                            after:transition-transform
                            after:duration-300

                            hover:after:scale-x-100

                            {solid || scrolled
                        ? 'text-zinc-700 hover:text-black'
                        : 'text-white/90 hover:text-white'}
                        "
                >
                    {link.label}
                </a>
            {/each}
        </div>

        <div class="hidden items-center gap-2 md:flex">
            <a
                href="/lugares"
                class="
                        flex
                        h-10 w-10
                        items-center
                        justify-center
                        rounded-full
                        transition-colors
                        duration-300

                        {solid || scrolled
                    ? 'text-zinc-700 hover:bg-zinc-100 hover:text-black'
                    : 'text-white hover:bg-white/10'}
                    "
            >
                <span class="sr-only">Buscar lugares</span>
                <svg
                    aria-hidden="true"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                >
                    <circle
                        cx="11"
                        cy="11"
                        r="6"
                    />
                    <path d="M16 16L20 20" />
                </svg>
            </a>

            <MenuCuenta claro={solid || scrolled || menuAbierto} />
        </div>
    </div>
</nav>

{#if menuAbierto}
    <button
        class="
            fixed
            inset-0
            z-40
            bg-black/20
            backdrop-blur-[2px]
            md:hidden
        "
        aria-label="Cerrar menú"
        tabindex="-1"
        onclick={cerrarMenu}
        in:fade={{ duration: reducirMovimiento ? 0 : 200 }}
        out:fade={{ duration: reducirMovimiento ? 0 : 150 }}
    ></button>

    <div
        id={menuId}
        class="
            fixed
            top-18
            left-0
            z-40
            w-full
            bg-white
            font-Poppins
            shadow-xl
            max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain md:hidden
        "
        in:fly={{ y: -15, duration: reducirMovimiento ? 0 : 250 }}
        out:fly={{ y: -15, duration: reducirMovimiento ? 0 : 180 }}
    >
        <div class="flex flex-col px-5 pt-4 pb-6">
            <form
                action="/lugares"
                method="GET"
                onsubmit={() => (menuAbierto = false)}
                class="
                    flex
                    items-center
                    gap-3
                    border-b
                    border-zinc-200
                    py-4
                    focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-4
                "
            >
                <svg
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    class="shrink-0 text-zinc-400"
                >
                    <circle
                        cx="11"
                        cy="11"
                        r="6"
                    />
                    <path d="M16 16L20 20" />
                </svg>

                <input
                    type="search"
                    name="buscar"
                    maxlength="100"
                    aria-label="Buscar lugares por nombre o localidad"
                    placeholder="Buscar en Cerro Largo"
                    class="
                        w-full
                        min-w-0 border-0 px-0 focus:ring-0
                        bg-transparent
                        text-sm
                        text-zinc-800
                        outline-none
                        placeholder:text-zinc-400
                    "
                />
                <button
                    type="submit"
                    class="text-sm font-semibold text-[#356b53]">Buscar</button
                >
            </form>

            <div class="flex flex-col py-3">
                {#each links as link}
                    <a
                        href={link.href}
                        aria-current={page.url.pathname === link.href ||
                        page.url.pathname.startsWith(link.href + '/')
                            ? 'page'
                            : undefined}
                        class="
                            border-b
                            border-zinc-100
                            py-4
                            text-[15px]
                            font-medium
                            text-zinc-800
                            transition-colors
                            hover:text-zinc-500
                        "
                        onclick={() => (menuAbierto = false)}
                    >
                        {link.label}
                    </a>
                {/each}
            </div>
            {#if !page.data.cuenta}
                <a
                    href="/login"
                    class="flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-strong"
                    onclick={() => (menuAbierto = false)}
                    >Ingresar <span aria-hidden="true">→</span></a
                >
            {/if}
        </div>
    </div>
{/if}

<style>
    a[aria-current='page'] {
        text-decoration: underline;
        text-underline-offset: 6px;
        text-decoration-thickness: 2px;
    }
</style>
