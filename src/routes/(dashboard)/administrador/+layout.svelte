<script lang="ts">
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import type { Snippet } from 'svelte';

    let { children }: { children: Snippet } = $props();
    let cerrandoSesion = $state(false);
    let errorSesion = $state('');

    const opciones = [
        { nombre: 'Resumen', ruta: '/administrador' },
        { nombre: 'Ubicaciones', ruta: '/administrador/ubicaciones' },
        { nombre: 'Localidades', ruta: '/administrador/localidades' },
        { nombre: 'Categorias', ruta: '/administrador/categorias' },
        { nombre: 'Organizadores', ruta: '/administrador/organizadores' },
        { nombre: 'Transporte', ruta: '/administrador/transporte' },
        { nombre: 'Eventos', ruta: '/administrador/eventos' },
        { nombre: 'Usuarios', ruta: '/administrador/usuarios' },
        { nombre: 'Comentarios', ruta: '/administrador/comentarios' },
    ];

    const rutaActual = $derived(page.url.pathname.replace(/\/$/, '') || '/');

    const tituloActual = $derived(
        opciones.find((opcion) => opcion.ruta === rutaActual)?.nombre ?? 'Home'
    );

    /** Solicita el cierre de sesion y abandona el panel solo cuando la API lo confirma. */
    async function cerrarSesion() {
        if (cerrandoSesion) {
            return;
        }
        cerrandoSesion = true;
        errorSesion = '';
        try {
            const respuesta = await fetch('/api/auth/logout', { method: 'POST' });
            if (!respuesta.ok) {
                throw new Error('No se pudo cerrar sesión');
            }
            await goto('/', { replaceState: true, invalidateAll: true });
        } catch {
            errorSesion = 'No se pudo cerrar sesión. Intentá nuevamente.';
        } finally {
            cerrandoSesion = false;
        }
    }
</script>

<svelte:head>
    <title>{tituloActual} | Cerro Largo 360</title>
</svelte:head>

<div class="flex h-dvh min-w-275 overflow-hidden bg-[#f7f5f0] font-Poppins">
    <aside class="flex h-full w-72 shrink-0 flex-col border-r border-[#bfd0c3] bg-[#d7e5db]">
        <div class="shrink-0 border-b border-[#bfd0c3] px-6 py-7">
            <a
                href="/administrador"
                class="text-xl font-bold text-[#26382e] no-underline"
            >
                Cerro Largo <span class="text-[#527b62]">360</span>
            </a>
            <p class="mt-2 text-xs font-medium text-[#52645a]">Panel de administración</p>
        </div>

        <nav
            class="min-h-0 flex-1 overflow-y-auto px-4 py-5"
            aria-label="Navegación del administrador"
        >
            <p class="mb-3 px-3 text-[11px] font-bold tracking-wider text-[#667c6d]">
                ADMINISTRACIÓN
            </p>
            <div class="flex flex-col gap-1">
                {#each opciones as opcion (opcion.ruta)}
                    <a
                        href={opcion.ruta}
                        aria-current={rutaActual === opcion.ruta ? 'page' : undefined}
                        class={`block rounded-xl px-4 py-3 text-sm font-medium no-underline transition-colors ${
                            rutaActual === opcion.ruta
                                ? 'bg-white text-[#26382e] shadow-sm'
                                : 'text-[#405649] hover:bg-white/60'
                        }`}>{opcion.nombre}</a
                    >
                {/each}
                <a
                    href="/api/docs"
                    data-sveltekit-reload
                    data-sveltekit-preload-data="off"
                    class="mt-3 block rounded-xl border border-[#bfd0c3] px-4 py-3 text-sm font-medium text-[#405649] no-underline transition-colors hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#26382e]"
                >
                    Documentación de la API
                </a>
            </div>
        </nav>

        <div class="mt-auto shrink-0 border-t border-[#bfd0c3] p-4">
            {#if errorSesion}
                <p
                    class="mb-3 text-xs text-red-700"
                    role="alert"
                >
                    {errorSesion}
                </p>
            {/if}
            <button
                type="button"
                onclick={cerrarSesion}
                disabled={cerrandoSesion}
                class="w-full cursor-pointer rounded-xl border border-[#d2aaaa] px-4 py-3 text-left text-sm font-semibold text-[#a44242] transition-colors hover:bg-[#f6e5e5] disabled:cursor-not-allowed disabled:opacity-50"
            >
                {cerrandoSesion ? 'Cerrando sesión...' : 'Cerrar sesión'}
            </button>
        </div>
    </aside>

    <div class="flex h-full min-w-0 flex-1 flex-col">
        <header
            class="flex h-20 shrink-0 items-center justify-between border-b border-[#e0e6df] bg-white px-8"
        >
            <div>
                <p class="text-xs text-[#78877d]">Administración / {tituloActual}</p>
            </div>
        </header>
        <main class="min-h-0 flex-1 overflow-y-auto p-8">
            {@render children()}
        </main>
    </div>
</div>
