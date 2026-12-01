<script lang="ts">
    import SeoPagina from '#lib/components/shared/SeoPagina.svelte';
    import BotonCompartir from '#lib/components/shared/BotonCompartir.svelte';
    import Navbar from '#lib/components/shared/Navbar.svelte';
    import HomeFooter from '#lib/components/inicio/HomeFooter.svelte';
    import LugarCard from '#lib/components/turista/LugarCard.svelte';
    import '#lib/components/turista/turista.css';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const descripcion = $derived(
        data.localidad.descripcion?.trim() ||
            `Explorá los lugares para visitar en ${data.localidad.nombre}, Cerro Largo, Uruguay.`
    );
</script>

<SeoPagina
    titulo={`Qué visitar en ${data.localidad.nombre}, Cerro Largo`}
    descripcion={`Descubrí ${data.localidad.nombre}, Cerro Largo. Conocé sus lugares, mirá fotos y encontrá ideas para tu próxima visita.`}
    parametros={['pagina']}
    imagenCompartida={data.imagenCompartida ?? undefined}
    descripcionImagen={`Lugares para visitar en ${data.localidad.nombre}`}
/>

<div class="t-public">
    <Navbar solid />
    <main style="max-width:1200px;margin:auto;padding:130px 24px 64px">
        <a
            class="t-link"
            href="/localidades">← Todas las localidades</a
        >
        <h1 class="t-title">Qué visitar en {data.localidad.nombre}</h1>
        <p class="t-intro">{descripcion}</p>
        <BotonCompartir
            titulo={`${data.localidad.nombre} · Cerro Largo 360`}
            ruta={new URL(data.canonical).pathname}
        />
        {#if data.lugares.length}
            <div class="t-grid">
                {#each data.lugares as lugar, indice (lugar.id)}
                    <LugarCard
                        {lugar}
                        prioritaria={indice === 0}
                    />
                {/each}
            </div>
        {:else}
            <p class="t-empty">Todavía no hay lugares publicados en esta localidad.</p>
        {/if}
        {#if data.total > data.porPagina}
            <nav
                class="t-pagination"
                aria-label="Páginas de lugares"
            >
                {#if data.pagina > 1}
                    <a
                        class="t-button secondary"
                        href={data.pagina === 2
                            ? new URL(data.canonical).pathname
                            : `?pagina=${data.pagina - 1}`}>Anterior</a
                    >
                {/if}
                <span>Página {data.pagina}</span>
                {#if data.pagina * data.porPagina < data.total}
                    <a
                        class="t-button secondary"
                        href={`?pagina=${data.pagina + 1}`}>Siguiente</a
                    >
                {/if}
            </nav>
        {/if}
    </main>
    <HomeFooter />
</div>
