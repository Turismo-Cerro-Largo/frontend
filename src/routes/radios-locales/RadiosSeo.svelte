<script lang="ts">
    import SeoPagina from '#lib/components/shared/SeoPagina.svelte';

    let {
        canonical,
        radios,
    }: { canonical: string; radios: { nombre: string; localidad: string; frecuencia: string }[] } =
        $props();
    const titulo = 'Radios de Cerro Largo en vivo';
    const descripcion =
        'Escuchá radios de Melo, Río Branco y Cerro Largo en vivo. Buscá tu emisora por nombre, frecuencia o localidad y seguí escuchando mientras navegás.';
    const datos = $derived(
        JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            '@id': canonical,
            name: titulo,
            description: descripcion,
            url: canonical,
            inLanguage: 'es-UY',
            image: new URL('/SEO/open-graph-1200x630.png', canonical).href,
            mainEntity: {
                '@type': 'ItemList',
                numberOfItems: radios.length,
                itemListElement: radios.map((radio, indice) => ({
                    '@type': 'ListItem',
                    position: indice + 1,
                    item: {
                        '@type': 'BroadcastService',
                        name: radio.nombre,
                        description: [radio.frecuencia, radio.localidad]
                            .filter(Boolean)
                            .join(' · '),
                        areaServed: { '@type': 'AdministrativeArea', name: 'Cerro Largo, Uruguay' },
                    },
                })),
            },
        }).replace(/</g, '\\u003c')
    );
</script>

<SeoPagina
    {titulo}
    {descripcion}
    descripcionImagen="Cerro Largo 360, radios locales en vivo de Cerro Largo, Uruguay"
/>
<svelte:head>
    {@html `<script type="application/ld+json">${datos}</script>`}
</svelte:head>
