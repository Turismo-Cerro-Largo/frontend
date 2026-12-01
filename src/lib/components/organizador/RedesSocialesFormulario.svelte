<script lang="ts">
    import { tick } from 'svelte';
    import {
        enlaceRedSocial,
        opcionesRedSocial,
        type RedSocialEvento,
    } from '#lib/eventos/redes-sociales.ts';
    let { value = $bindable<RedSocialEvento[]>([]) } = $props();
    const id = $props.id();
    let contenedor: HTMLFieldSetElement;
    let botonAgregar: HTMLButtonElement;
    /** Incorpora un elemento al conjunto que edita el usuario. */
    async function agregar() {
        value = [...value, { tipo: 'INSTAGRAM', nombre: '', url: '' }];
        await tick();
        contenedor
            .querySelectorAll<HTMLSelectElement>('select')
            .item(value.length - 1)
            ?.focus();
    }
    /** Retira el elemento seleccionado y actualiza el estado de la pantalla. */
    async function quitar(indice: number) {
        value = value.filter((_, i) => i !== indice);
        await tick();
        botonAgregar.focus();
    }
</script>

<fieldset
    bind:this={contenedor}
    class="redes-formulario"
>
    <legend>Redes sociales</legend>
    <p id={`${id}-ayuda`}>Agregá hasta 10 enlaces. Podés incluir varias cuentas de la misma red.</p>
    <input
        type="hidden"
        name="redes_sociales"
        value={JSON.stringify(value)}
    />
    {#each value as red, i (red)}
        <div class="red-fila">
            <label for={`${id}-tipo-${i}`}
                >Red social {i + 1}
                <select
                    id={`${id}-tipo-${i}`}
                    name={`red-social-tipo-${i}`}
                    bind:value={red.tipo}
                    onchange={(event) =>
                        event.currentTarget
                            .closest('.red-fila')
                            ?.querySelector<HTMLInputElement>('input[type="url"]')
                            ?.setCustomValidity('')}
                >
                    {#each opcionesRedSocial as opcion (opcion.tipo)}<option value={opcion.tipo}
                            >{opcion.nombre}</option
                        >{/each}
                </select>
            </label>
            <label for={`${id}-nombre-${i}`}
                >Nombre de la cuenta (opcional)
                <input
                    id={`${id}-nombre-${i}`}
                    name={`red-social-nombre-${i}`}
                    bind:value={red.nombre}
                    maxlength="80"
                    placeholder="Ej.: Organización de la feria"
                />
            </label>
            <label
                class="enlace"
                for={`${id}-url-${i}`}
                >Enlace <span class="obligatorio">Obligatorio</span>
                <input
                    id={`${id}-url-${i}`}
                    name={`red-social-url-${i}`}
                    type="url"
                    bind:value={red.url}
                    required
                    maxlength="500"
                    inputmode="url"
                    autocapitalize="none"
                    autocorrect="off"
                    spellcheck="false"
                    aria-describedby={`${id}-ayuda`}
                    placeholder={opcionesRedSocial.find((opcion) => opcion.tipo === red.tipo)
                        ?.ejemplo}
                    oninput={(event) => event.currentTarget.setCustomValidity('')}
                    onblur={(event) =>
                        event.currentTarget.setCustomValidity(
                            !red.url || enlaceRedSocial(red.tipo, red.url)
                                ? ''
                                : 'Usá un enlace de la red social seleccionada.'
                        )}
                />
            </label>
            <button
                type="button"
                class="quitar"
                aria-label={`Quitar red social ${i + 1}`}
                onclick={() => quitar(i)}>Quitar</button
            >
        </div>
    {/each}
    <button
        bind:this={botonAgregar}
        type="button"
        class="agregar"
        disabled={value.length >= 10}
        onclick={agregar}>Agregar red social</button
    >
</fieldset>

<style>
    .redes-formulario {
        display: grid;
        min-width: 0;
        gap: 1rem;
    }
    legend {
        padding: 0;
        font-size: 1rem;
        font-weight: 600;
    }
    p {
        color: #58685f;
        font-size: 0.875rem;
        line-height: 1.6;
    }
    .red-fila {
        display: grid;
        gap: 1rem;
        padding: 1rem;
        border: 1px solid #d7d3cc;
        border-radius: 0.75rem;
        background: #fcfbf8;
    }
    label {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        min-width: 0;
        font-size: 0.875rem;
        font-weight: 500;
    }
    input,
    select {
        width: 100%;
        min-width: 0;
        min-height: 48px;
        border: 1px solid #85958a;
        border-radius: 0.5rem;
        background: white;
        padding: 0.75rem;
        font-size: 1rem;
        font-weight: 400;
    }
    button {
        min-height: 48px;
        padding: 0.75rem 1rem;
        border-radius: 0.5rem;
        font-size: 0.875rem;
        cursor: pointer;
    }
    .agregar {
        justify-self: start;
        border: 1px solid #245c4e;
        color: #194438;
        background: white;
    }
    .agregar:disabled {
        cursor: default;
        opacity: 0.6;
    }
    .quitar {
        justify-self: start;
        color: #8c2929;
        text-decoration: underline;
        text-underline-offset: 3px;
    }
    .obligatorio {
        color: #7a341e;
        font-size: 0.75rem;
    }
    @media (min-width: 640px) {
        .red-fila {
            grid-template-columns: 1fr 1fr;
        }
        .enlace {
            grid-column: 1 / -1;
        }
    }
</style>
