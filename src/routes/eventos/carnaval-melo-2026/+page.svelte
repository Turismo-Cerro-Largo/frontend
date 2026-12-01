<script>
    import Navbar from '#lib/components/shared/Navbar.svelte';
    import HomeFooter from '#lib/components/inicio/HomeFooter.svelte';
    import '#lib/components/turista/turista.css';
</script>

<svelte:head><title>Carnaval de Melo · Información del afiche</title></svelte:head>
<div class="t-public">
    <Navbar solid />
    <main style="max-width:900px;margin:auto;padding:130px 24px 64px">
        <a
            class="t-link"
            href="/eventos">← Calendario</a
        >
        <h1 class="t-title">Carnaval de Melo 2026</h1>
        <p class="t-message">
            Fecha pendiente de confirmar. Este anuncio no figura en el calendario ni se presenta
            como un próximo evento.
        </p>
        <img
            decoding="async"
            loading="eager"
            fetchpriority="high"
            src="https://files.catbox.moe/6bjjqx.jpg"
            alt="Afiche Carnaval de Melo 2026: transmisión en vivo 20:45 por Facebook y YouTube del Gobierno de Cerro Largo"
            style="max-height:520px;max-width:100%;margin:24px auto"
        />
        <p class="t-description">
            El afiche del inicio anuncia una transmisión a las 20:45 por Facebook y YouTube del
            Gobierno de Cerro Largo. No indica la fecha completa ni el lugar del espectáculo. Para
            incorporarlo al calendario necesitamos confirmar esos datos con el equipo.
        </p>
    </main>
    <HomeFooter />
</div>
