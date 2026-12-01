<script lang="ts">
    import { slide } from 'svelte/transition';
    import SvgGoogle from '#lib/components/svg/SvgGoogle.svelte';
    import Turnstile from '#lib/components/shared/Turnstile.svelte';
    let metodo = $state<'turista' | 'organizador'>('turista');
    let cargando = $state(false);
    let mostrarPassword = $state(false);
    let error = $state(false);
    let mensajeError = $state('');
    let tokenTurnstile = $state('');
    let turnstile = $state.raw<ReturnType<typeof Turnstile>>();
    const accionTurnstile = $derived(
        metodo === 'organizador' ? 'register-organizador' : 'register'
    );

    const TAMANO_MAXIMO_ARCHIVO = 8 * 1024 * 1024;
    const TIPOS_ARCHIVO_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];
    const fechaMaximaNacimiento = new Date().toISOString().split('T')[0];

    /** Comprueba las restricciones del archivo antes de iniciar la carga. */
    const archivoValido = (archivo: File | null) => {
        if (!archivo) {
            return false;
        }
        return (
            TIPOS_ARCHIVO_PERMITIDOS.includes(archivo.type) && archivo.size <= TAMANO_MAXIMO_ARCHIVO
        );
    };

    const departamentos = [
        'Artigas',
        'Canelones',
        'Cerro Largo',
        'Colonia',
        'Durazno',
        'Flores',
        'Florida',
        'Lavalleja',
        'Maldonado',
        'Montevideo',
        'Paysandú',
        'Río Negro',
        'Rivera',
        'Rocha',
        'Salto',
        'San José',
        'Soriano',
        'Tacuarembó',
        'Treinta y Tres',
    ];

    /**
     * Envia el formulario y presenta el resultado o el error sin recargar
     * innecesariamente la pagina.
     */
    const enviar = async (evento: SubmitEvent) => {
        evento.preventDefault();
        if (cargando || !tokenTurnstile) {
            return;
        }
        cargando = true;
        error = false;
        mensajeError = '';
        let enviado = false;
        try {
            const formulario = evento.currentTarget as HTMLFormElement;
            const datos = new FormData(formulario);
            if (metodo === 'organizador') {
                const fotoCedulaFrente = datos.get('fotoCedulaFrente');
                const fotoCedulaDorso = datos.get('fotoCedulaDorso');
                if (
                    !(fotoCedulaFrente instanceof File) ||
                    !(fotoCedulaDorso instanceof File) ||
                    !archivoValido(fotoCedulaFrente) ||
                    !archivoValido(fotoCedulaDorso)
                ) {
                    error = true;
                    return;
                }
            }
            datos.set('turnstileToken', tokenTurnstile);
            enviado = true;
            const respuesta = await fetch(`/api/auth/${accionTurnstile}`, {
                method: 'POST',
                body: datos,
            });
            if (!respuesta.ok) {
                const detalle = await respuesta.json().catch(() => null);
                error = true;
                mensajeError =
                    detalle?.code === 'TURNSTILE_UNAVAILABLE'
                        ? detalle.message
                        : respuesta.status === 409
                          ? 'Ya existe una cuenta con este correo o RUT.'
                          : typeof detalle?.message === 'string'
                            ? detalle.message.slice(0, 300)
                            : respuesta.status === 502 || respuesta.status === 503
                              ? 'El servidor no está disponible. Revisá el backend.'
                              : 'No se pudo completar el registro. Revisá los datos.';
                return;
            }
            const resultado = await respuesta.json().catch(() => null);

            const email = String(datos.get('email') ?? '')
                .trim()
                .toLowerCase();

            sessionStorage.setItem(
                'registroPendiente',
                JSON.stringify({
                    email,
                    tipo: metodo === 'organizador' ? 'ORGANIZADOR' : 'TURISTA',
                    enviado: resultado?.enviado !== false,
                })
            );

            window.location.assign('/verificar-email');
        } catch {
            error = true;
            mensajeError = 'No se pudo conectar. Revisá tu conexión y volvé a intentar.';
        } finally {
            if (enviado) {
                turnstile?.reiniciar();
            }
            cargando = false;
        }
    };

    /** Inicia la autenticacion de Google mediante la ruta del backend. */
    const ingresarConGoogle = () => {
        window.location.href = '/api/auth/google';
    };
</script>

<svelte:head>
    <title>Registrarse · CerroLargo360</title>
    <meta
        name="robots"
        content="noindex, follow"
    />
</svelte:head>

<section class="auth-shell flex items-center justify-center w-full min-h-dvh px-4 py-8">
    <div class="auth-card w-full max-w-md">
        <div class="flex flex-col items-center mb-6">
            <h2 class="text-lg font-semibold text-green-600 tracking-wide">CerroLargo360</h2>
            <h1 class="text-2xl font-bold text-slate-800 mt-1">Registrarse</h1>
        </div>
        <!-- Selector del tipo de cuenta -->
        <div class="flex flex-row my-5 border-b border-slate-200">
            <button
                type="button"
                disabled={cargando}
                onclick={() => {
                    if (metodo !== 'turista') tokenTurnstile = '';
                    metodo = 'turista';
                    error = false;
                }}
                class={[
                    'flex-1 text-center pb-2 border-b-2 transition-all cursor-pointer',
                    metodo === 'turista'
                        ? 'border-green-600 text-slate-800 font-semibold text-base'
                        : 'border-transparent text-slate-400 font-medium text-sm',
                ]}
            >
                Turista
            </button>
            <button
                type="button"
                disabled={cargando}
                onclick={() => {
                    if (metodo !== 'organizador') tokenTurnstile = '';
                    metodo = 'organizador';
                    error = false;
                }}
                class={[
                    'flex-1 text-center pb-2 border-b-2 transition-all cursor-pointer',
                    metodo === 'organizador'
                        ? 'border-green-600 text-slate-800 font-semibold text-base'
                        : 'border-transparent text-slate-400 font-medium text-sm',
                ]}
            >
                Organizador
            </button>
        </div>
        <!-- Error -->
        {#if error}
            <div
                in:slide|local
                out:slide|local
                class="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                role="alert"
            >
                {mensajeError || 'No se pudo completar el registro. Revisá los datos ingresados.'}
            </div>
        {/if}
        <form
            method="post"
            onsubmit={enviar}
            enctype="multipart/form-data"
            class="flex flex-col gap-4"
            aria-busy={cargando}
        >
            <!-- CAMPOS TURISTA -->
            {#if metodo === 'turista'}
                <div
                    transition:slide={{ duration: 200 }}
                    class="flex flex-col gap-4"
                >
                    <div class="flex flex-col gap-1">
                        <label
                            for="nombres"
                            class="text-sm font-medium text-slate-700"
                            >Nombres <span class="ml-1 text-xs font-semibold text-red-700"
                                >Obligatorio</span
                            ></label
                        >
                        <input
                            disabled={cargando}
                            id="nombres"
                            name="nombres"
                            type="text"
                            required
                            minlength="2"
                            maxlength="60"
                            pattern="^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(?:[ '\-][A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)*$"
                            title="Ingresá entre 2 y 60 caracteres. Solo se permiten letras, espacios, apóstrofes y guiones."
                            autocomplete="given-name"
                            class="rounded-lg border-slate-300 text-slate-800 focus:border-green-600 focus:ring-green-600"
                        />
                    </div>
                    <div class="flex flex-col gap-1">
                        <label
                            for="apellidos"
                            class="text-sm font-medium text-slate-700"
                            >Apellidos <span class="ml-1 text-xs font-semibold text-red-700"
                                >Obligatorio</span
                            ></label
                        >
                        <input
                            disabled={cargando}
                            id="apellidos"
                            name="apellidos"
                            type="text"
                            required
                            minlength="2"
                            maxlength="60"
                            pattern="^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+(?:[ '\-][A-Za-zÁÉÍÓÚáéíóúÑñÜü]+)*$"
                            title="Ingresá entre 2 y 60 caracteres. Solo se permiten letras, espacios, apóstrofes y guiones."
                            autocomplete="family-name"
                            class="rounded-lg border-slate-300 text-slate-800 focus:border-green-600 focus:ring-green-600"
                        />
                    </div>
                </div>
            {/if}
            <!-- CAMPO ORGANIZADOR -->
            {#if metodo === 'organizador'}
                <div
                    transition:slide={{ duration: 200 }}
                    class="flex flex-col gap-1"
                >
                    <label
                        for="nombreOrganizacion"
                        class="text-sm font-medium text-slate-700"
                        >Nombre de la organización <span
                            class="ml-1 text-xs font-semibold text-red-700">Obligatorio</span
                        ></label
                    >
                    <input
                        disabled={cargando}
                        id="nombreOrganizacion"
                        name="nombreOrganizacion"
                        type="text"
                        required
                        minlength="2"
                        maxlength="100"
                        pattern="^[A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9][A-Za-zÁÉÍÓÚáéíóúÑñÜü0-9 .,&amp;'\(\)\/\-]*$"
                        title="Ingresá entre 2 y 100 caracteres usando letras, números y signos habituales de una organización."
                        class="rounded-lg border-slate-300 text-slate-800 focus:border-green-600 focus:ring-green-600"
                    />
                </div>
            {/if}
            <!-- EMAIL -->
            <div class="flex flex-col gap-1">
                <label
                    for="email"
                    class="text-sm font-medium text-slate-700"
                    >Correo electrónico <span class="ml-1 text-xs font-semibold text-red-700"
                        >Obligatorio</span
                    ></label
                >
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
                    maxlength="45"
                    pattern="^[a-zA-Z0-9._%+\-]+@(gmail\.com|tuta\.com|tutanota\.com|hotmail\.com|outlook\.com|live\.com|proton\.me|protonmail\.com|yahoo\.com|icloud\.com)$"
                    title="Por favor, usa un proveedor de correo reconocido (Gmail, Outlook, Hotmail, Tuta, Proton, Yahoo o iCloud)."
                    class="rounded-lg border-slate-300 text-slate-800 focus:border-green-600 focus:ring-green-600"
                />
            </div>
            <!-- PASSWORD -->
            <div class="flex flex-col gap-1">
                <label
                    for="password"
                    class="text-sm font-medium text-slate-700"
                    >Contraseña <span class="ml-1 text-xs font-semibold text-red-700"
                        >Obligatorio</span
                    ></label
                >
                <div class="relative">
                    <input
                        disabled={cargando}
                        id="password"
                        name="password"
                        type={mostrarPassword ? 'text' : 'password'}
                        required
                        minlength="8"
                        maxlength="32"
                        autocomplete="new-password"
                        pattern="^(?=.*[a-z])(?=.*[A-Z]).*$"
                        title="La contraseña debe tener al menos 8 caracteres, una letra minúscula y una letra mayúscula."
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
            <!-- DEPARTAMENTO -->
            <div class="flex flex-col gap-1">
                <label
                    for="departamento"
                    class="text-sm font-medium text-slate-700"
                    >Departamento <span class="ml-1 text-xs font-semibold text-red-700"
                        >Obligatorio</span
                    ></label
                >
                <select
                    disabled={cargando}
                    id="departamento"
                    name="departamento"
                    required
                    class="rounded-lg border-slate-300 text-slate-800 focus:border-green-600 focus:ring-green-600"
                >
                    <option
                        value=""
                        disabled
                        selected
                    >
                        Seleccioná un departamento
                    </option>
                    {#each departamentos as departamento}
                        <option value={departamento}>
                            {departamento}
                        </option>
                    {/each}
                </select>
            </div>
            <!-- CAMPOS EXCLUSIVOS TURISTA -->
            {#if metodo === 'turista'}
                <div
                    transition:slide={{ duration: 200 }}
                    class="flex flex-col gap-4"
                >
                    <div class="flex flex-col gap-1">
                        <label
                            for="genero"
                            class="text-sm font-medium text-slate-700"
                            >Género <span class="ml-1 text-xs font-semibold text-red-700"
                                >Obligatorio</span
                            ></label
                        >
                        <select
                            disabled={cargando}
                            id="genero"
                            name="genero"
                            required
                            class="rounded-lg border-slate-300 text-slate-800 focus:border-green-600 focus:ring-green-600"
                        >
                            <option
                                value=""
                                disabled
                                selected
                            >
                                Seleccioná un género
                            </option>
                            <option value="masculino"> Masculino </option>
                            <option value="femenino"> Femenino </option>
                            <option value="otro"> Otro </option>
                        </select>
                    </div>
                    <div class="flex flex-col gap-1">
                        <label
                            for="fecha_nacimiento"
                            class="text-sm font-medium text-slate-700"
                            >Fecha de nacimiento <span
                                class="ml-1 text-xs font-semibold text-red-700">Obligatorio</span
                            ></label
                        >
                        <input
                            disabled={cargando}
                            id="fecha_nacimiento"
                            name="fecha_nacimiento"
                            type="date"
                            required
                            min="1900-01-01"
                            max={fechaMaximaNacimiento}
                            class="rounded-lg border-slate-300 text-slate-800 focus:border-green-600 focus:ring-green-600"
                        />
                    </div>
                </div>
            {/if}
            <!-- CAMPOS EXCLUSIVOS ORGANIZADOR -->
            {#if metodo === 'organizador'}
                <div
                    transition:slide={{ duration: 250 }}
                    class="flex flex-col gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden"
                >
                    <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        Datos de Organizador
                    </span>
                    <div class="flex flex-col gap-1">
                        <label
                            for="rut"
                            class="text-sm font-medium text-slate-700"
                        >
                            RUT / RUC (opcional)
                        </label>
                        <input
                            disabled={cargando}
                            id="rut"
                            name="rut"
                            type="text"
                            inputmode="numeric"
                            minlength="12"
                            maxlength="12"
                            pattern={'[0-9]{12}'}
                            title="El RUT/RUC debe contener exactamente 12 dígitos numéricos."
                            placeholder="Ej. 211234560018"
                            class="rounded-lg border-slate-300 text-slate-800 focus:border-green-600 focus:ring-green-600"
                        />
                    </div>
                    <div class="flex flex-col gap-1">
                        <label
                            for="telefono"
                            class="text-sm font-medium text-slate-700"
                            >Teléfono <span class="ml-1 text-xs font-semibold text-red-700"
                                >Obligatorio</span
                            ></label
                        >
                        <input
                            disabled={cargando}
                            id="telefono"
                            name="telefono"
                            type="tel"
                            required
                            minlength="8"
                            maxlength="20"
                            pattern="^\+?[0-9 \-]+$"
                            title="Ingresá entre 8 y 20 caracteres. Solo se permiten números, espacios, guiones y un + inicial opcional."
                            autocomplete="tel"
                            placeholder="Ej. 099 123 456"
                            class="rounded-lg border-slate-300 text-slate-800 focus:border-green-600 focus:ring-green-600"
                        />
                    </div>
                    <div class="flex flex-col gap-1">
                        <label
                            for="fotoCedulaFrente"
                            class="text-sm font-medium text-slate-700"
                            >Cédula (Frente) <span class="ml-1 text-xs font-semibold text-red-700"
                                >Obligatorio</span
                            ></label
                        >
                        <input
                            disabled={cargando}
                            id="fotoCedulaFrente"
                            name="fotoCedulaFrente"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            required
                            class="block w-full text-sm text-slate-500
                                file:mr-4
                                file:py-2
                                file:px-4
                                file:rounded-lg
                                file:border-0
                                file:text-sm
                                file:font-semibold
                                file:bg-green-50
                                file:text-green-700
                                hover:file:bg-green-100
                                cursor-pointer"
                        />
                    </div>
                    <div class="flex flex-col gap-1">
                        <label
                            for="fotoCedulaDorso"
                            class="text-sm font-medium text-slate-700"
                            >Cédula (Dorso) <span class="ml-1 text-xs font-semibold text-red-700"
                                >Obligatorio</span
                            ></label
                        >
                        <input
                            disabled={cargando}
                            id="fotoCedulaDorso"
                            name="fotoCedulaDorso"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            required
                            class="block w-full text-sm text-slate-500
                                file:mr-4
                                file:py-2
                                file:px-4
                                file:rounded-lg
                                file:border-0
                                file:text-sm
                                file:font-semibold
                                file:bg-green-50
                                file:text-green-700
                                hover:file:bg-green-100
                                cursor-pointer"
                        />
                    </div>
                </div>
            {/if}
            {#if metodo === 'organizador'}
                <input
                    type="hidden"
                    name="versionDocumentos"
                    value="2026-10-28-v1"
                />
                <details
                    class="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700"
                >
                    <summary
                        class="cursor-pointer font-medium text-green-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-600"
                        >Leer condiciones del registro y privacidad</summary
                    >
                    <div class="mt-3 space-y-3 leading-relaxed">
                        <p>
                            Al registrarte, declarás que los datos son verdaderos y que estás
                            autorizado para representar a la organización. La solicitud será
                            revisada antes de habilitar la publicación de eventos.
                        </p>
                        <p>
                            Sos responsable de mantener tu cuenta segura y de publicar información
                            correcta y actualizada. Las imágenes y los contenidos deben ser propios
                            o contar con autorización de uso. El equipo podrá revisar y retirar
                            publicaciones que incumplan estas condiciones.
                        </p>
                        <p>
                            Tus datos y documentos se utilizarán para verificar el registro,
                            gestionar tu cuenta y comunicarnos con vos. Las fotos del documento de
                            identidad no se muestran públicamente en los lugares ni en los eventos.
                        </p>
                    </div>
                </details>
                <label class="flex items-start gap-2 text-sm text-slate-700">
                    <input
                        type="checkbox"
                        name="aceptaTerminos"
                        value="si"
                        required
                        disabled={cargando}
                        class="mt-1 rounded border-slate-300 text-green-600"
                    />
                    <span>Acepto los términos y condiciones para organizadores.</span>
                </label>
                <label class="flex items-start gap-2 text-sm text-slate-700">
                    <input
                        type="checkbox"
                        name="aceptaPrivacidad"
                        value="si"
                        required
                        disabled={cargando}
                        class="mt-1 rounded border-slate-300 text-green-600"
                    />
                    <span
                        >Acepto la política de privacidad y el tratamiento de mis datos y documentos
                        para verificar el registro.</span
                    >
                </label>
            {/if}
            <!-- REGISTRARSE -->
            {#key accionTurnstile}
                <Turnstile
                    accion={accionTurnstile}
                    bind:token={tokenTurnstile}
                    bind:this={turnstile}
                />
            {/key}
            <button
                type="submit"
                disabled={cargando || !tokenTurnstile}
                class="h-11 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 active:scale-98 transition-all cursor-pointer text-white font-medium rounded-lg mt-2 disabled:opacity-70 disabled:cursor-not-allowed disabled:active:scale-100"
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
                    Registrando...
                {:else}
                    Registrarse
                {/if}
            </button>
            <!-- GOOGLE SOLO PARA TURISTA -->
            {#if metodo === 'turista'}
                <div
                    transition:slide={{ duration: 200 }}
                    class="flex flex-col gap-4"
                >
                    <div class="flex items-center gap-3">
                        <div class="flex-1 h-px bg-slate-200"></div>
                        <span class="text-xs text-slate-400"> o </span>
                        <div class="flex-1 h-px bg-slate-200"></div>
                    </div>
                    <button
                        disabled={cargando}
                        type="button"
                        onclick={ingresarConGoogle}
                        class="h-11 flex items-center justify-center gap-2 border border-slate-300 hover:bg-slate-50 active:scale-98 transition-all cursor-pointer text-slate-700 font-medium rounded-lg disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        <div class="w-5 h-5">
                            <SvgGoogle />
                        </div>
                        Continuar con Google
                    </button>
                </div>
            {/if}
        </form>
        <p class="text-sm text-slate-500 text-center mt-6">
            ¿Ya tenés cuenta?
            <a
                href="/login"
                data-sveltekit-replacestate
                class="text-green-600 font-medium hover:underline"
            >
                Ingresar
            </a>
        </p>
    </div>
</section>
