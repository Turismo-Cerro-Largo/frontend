<script lang="ts">
    import SvgGoogle from '#lib/components/svg/SvgGoogle.svelte';
    import Turnstile from '#lib/components/shared/Turnstile.svelte';
    import { slide } from 'svelte/transition';

    // Variables
    let cargando = $state(false);
    let mostrarPassword = $state(false);
    let error = $state('');
    let tokenTurnstile = $state('');
    let turnstile = $state.raw<ReturnType<typeof Turnstile>>();

    // Enviar formulario de inicio de sesion
    /**
     * Envia el formulario y presenta el resultado o el error sin recargar
     * innecesariamente la pagina.
     */
    const enviar = async (evento: SubmitEvent) => {
        evento.preventDefault();

        if (cargando || !tokenTurnstile) {
            return;
        }

        const datos = new FormData(evento.currentTarget as HTMLFormElement);

        // Agregar token de Cloudflare Turnstile
        datos.set('turnstileToken', tokenTurnstile);

        error = '';
        cargando = true;

        try {
            const respuesta = await fetch('/api/auth/login', {
                method: 'POST',
                body: datos,
            });

            // Manejar errores del servidor
            if (!respuesta.ok) {
                const detalle = await respuesta.json().catch(() => null);

                if (respuesta.status === 403 && detalle?.code === 'CUENTA_BLOQUEADA') {
                    window.location.assign('/cuenta-bloqueada');
                    return;
                }

                // Error de Cloudflare Turnstile
                if (
                    detalle?.code === 'TURNSTILE_INVALID' ||
                    detalle?.code === 'TURNSTILE_UNAVAILABLE'
                ) {
                    error = detalle.message || 'No se pudo completar la verificación de seguridad.';
                    return;
                }

                // Error de inicio de sesion o email sin verificar
                if (
                    respuesta.status === 403 &&
                    detalle?.message === 'Primero debés verificar tu correo electrónico.'
                ) {
                    error = 'Primero debés verificar tu correo electrónico.';
                    return;
                }

                if (respuesta.status === 400 || respuesta.status === 401) {
                    error =
                        'El correo o la contraseña no coinciden. Revisá tus credenciales e intentá nuevamente.';
                } else if (respuesta.status === 403) {
                    error =
                        'No se autorizó el ingreso desde esta dirección. Volvé a abrir el sitio e intentá nuevamente.';
                } else if (respuesta.status === 429) {
                    error = 'Hubo demasiados intentos. Esperá unos minutos y volvé a intentar.';
                } else if (respuesta.status >= 500) {
                    error =
                        'El servicio de ingreso no está disponible en este momento. Intentá nuevamente más tarde.';
                } else {
                    error = 'No se pudo completar el ingreso. Volvé a intentar.';
                }

                return;
            }

            // Inicio de sesion exitoso
            error = '';

            const cuenta = await respuesta.json();

            // Redirigir segun el rol
            window.location.assign(
                cuenta.rol === 'ADMINISTRADOR'
                    ? '/administrador'
                    : cuenta.tipo === 'organizador'
                      ? '/organizador'
                      : '/'
            );
        } catch {
            error = 'No se pudo conectar con el servidor. Revisá tu conexión e intentá nuevamente.';
        } finally {
            // Reiniciar Turnstile al terminar
            turnstile?.reiniciar();
            cargando = false;
        }
    };
</script>

<svelte:head>
    <title>Ingresar · CerroLargo360</title>
    <meta
        name="robots"
        content="noindex, follow"
    />
</svelte:head>

<section class="auth-shell flex items-center justify-center w-full min-h-dvh px-4">
    <div class="auth-card w-full max-w-md">
        <div class="flex flex-col items-center mb-6">
            <h2 class="text-lg font-semibold text-green-600 tracking-wide">CerroLargo360</h2>
            <h1 class="text-2xl font-bold text-slate-800 mt-1">Ingresar</h1>
        </div>

        <!-- Volver al inicio -->
        <a
            href="/"
            class="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-green-700"
        >
            <span aria-hidden="true">←</span>
            Volver al inicio
        </a>

        <!-- Mensaje de error generico -->
        {#if error}
            <div
                in:slide|local
                out:slide|local
                class="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                role="alert"
            >
                {error}
            </div>

            {#if error === 'Primero debés verificar tu correo electrónico.'}
                <a
                    href="/verificar-email"
                    class="mb-4 block rounded-lg border border-green-600 bg-green-50 px-4 py-3 text-center text-sm font-semibold text-green-700 hover:bg-green-100"
                >
                    Verificar mi correo o reenviar código
                </a>
            {/if}
        {/if}

        <!-- https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-busy -->
        <form
            method="post"
            onsubmit={enviar}
            class="flex flex-col gap-4"
            aria-busy={cargando}
        >
            <div class="flex flex-col gap-1">
                <label
                    for="email"
                    class="text-sm font-medium text-slate-700"
                >
                    Correo electrónico
                </label>
                <input
                    disabled={cargando}
                    id="email"
                    name="email"
                    type="email"
                    autocapitalize="none"
                    autocorrect="off"
                    spellcheck="false"
                    required
                    autocomplete="email"
                    minlength="7"
                    maxlength="254"
                    class="rounded-lg border-slate-300 text-slate-800 focus:border-green-600 focus:ring-green-600"
                />
            </div>

            <div class="flex flex-col gap-1">
                <label
                    for="password"
                    class="text-sm font-medium text-slate-700"
                >
                    Contraseña
                </label>
                <div class="relative">
                    <input
                        disabled={cargando}
                        id="password"
                        name="password"
                        type={mostrarPassword ? 'text' : 'password'}
                        required
                        minlength="1"
                        maxlength="1024"
                        autocomplete="current-password"
                        class="w-full pr-12 rounded-lg border-slate-300 text-slate-800 focus:border-green-600 focus:ring-green-600"
                    />
                    <button
                        type="button"
                        disabled={cargando}
                        onclick={() => (mostrarPassword = !mostrarPassword)}
                        aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        aria-controls="password"
                        aria-pressed={mostrarPassword}
                        title={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        class="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-500 hover:text-green-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <svg
                            class="h-5 w-5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.8"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                            <circle
                                cx="12"
                                cy="12"
                                r="3"
                            />
                            {#if mostrarPassword}<path d="m3 3 18 18" />{/if}
                        </svg>
                    </button>
                </div>
            </div>

            <a
                href="/recuperar-contrasena"
                class="text-sm text-green-700 underline underline-offset-4 self-end"
                >¿Olvidaste tu contraseña?</a
            >
            <Turnstile
                accion="login"
                bind:token={tokenTurnstile}
                bind:this={turnstile}
            />
            <button
                type="submit"
                disabled={cargando || !tokenTurnstile}
                class="h-11 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 active:scale-98 transition-all cursor-pointer text-white font-medium rounded-lg disabled:opacity-70 disabled:cursor-not-allowed disabled:active:scale-100"
            >
                {#if cargando}
                    <svg
                        class="w-5 h-5 animate-spin"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                    >
                        <circle
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            stroke-width="4"
                            class="opacity-25"
                        />
                        <path
                            d="M4 12a8 8 0 018-8"
                            stroke="currentColor"
                            stroke-width="4"
                            stroke-linecap="round"
                            class="opacity-75"
                        />
                    </svg>
                    Ingresando...
                {:else}
                    Ingresar
                {/if}
            </button>
            <div class="flex items-center gap-3">
                <div class="flex-1 h-px bg-slate-200"></div>
                <span class="text-xs text-slate-400">o</span>
                <div class="flex-1 h-px bg-slate-200"></div>
            </div>
            <a
                href="/api/auth/google"
                data-sveltekit-reload
                aria-disabled={cargando}
                tabindex={cargando ? -1 : undefined}
                class="h-11 flex items-center justify-center gap-2 border border-slate-300 hover:bg-slate-50 active:scale-98 transition-all cursor-pointer text-slate-700 font-medium rounded-lg aria-disabled:pointer-events-none aria-disabled:opacity-60"
            >
                <div class="w-5 h-5">
                    <SvgGoogle />
                </div>
                Continuar con Google
            </a>
        </form>

        <p class="text-sm text-slate-500 text-center mt-6">
            ¿No tenés cuenta?
            <a
                href="/register"
                data-sveltekit-replacestate
                class="text-green-600 font-medium hover:underline"
            >
                Registrate
            </a>
        </p>
    </div>
</section>
