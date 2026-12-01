<script lang="ts">
    import { page } from '$app/state';
    import { dev } from '$app/env';
    import SeoPagina from '#lib/components/shared/SeoPagina.svelte';
    import { rangoEvento } from '#lib/utils/agenda.ts';
    import type { EventoPublico } from '#lib/types/agenda.ts';

    let { evento }: { evento: EventoPublico } = $props();
    const canonical = $derived(
        new URL(
            `/eventos/${evento.slug || evento.id}`,
            dev ? page.url.origin : 'https://cerrolargo360.vercel.app'
        ).href
    );
    const foto = $derived(evento.recursos.find((recurso) => recurso.tipo === 'IMAGEN'));
    const imagen = $derived(foto ? `/api/recursos/${foto.id}` : '/SEO/open-graph-1200x630.png');
    const descripcion = $derived(
        `${rangoEvento(evento)}${evento.lugar_evento ? ` · ${evento.lugar_evento}` : ''}. ${evento.descripcion.replace(/\s+/g, ' ').trim()}`.slice(
            0,
            180
        )
    );
    const datos = $derived(
        JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'Event',
                    '@id': `${canonical}#evento`,
                    name: evento.titulo,
                    description: evento.descripcion,
                    url: canonical,
                    image: new URL(imagen, canonical).href,
                    startDate: evento.inicio,
                    ...(evento.fin ? { endDate: evento.fin } : {}),
                    ...(evento.es_gratuito || evento.precio !== null
                        ? { isAccessibleForFree: evento.es_gratuito }
                        : {}),
                    ...(evento.lugar_evento
                        ? {
                              location: {
                                  '@type': 'Place',
                                  name: evento.lugar_evento,
                                  address: {
                                      '@type': 'PostalAddress',
                                      streetAddress: evento.lugar_evento,
                                      addressRegion: 'Cerro Largo',
                                      addressCountry: 'UY',
                                  },
                              },
                          }
                        : {}),
                    inLanguage: 'es-UY',
                },
                {
                    '@type': 'BreadcrumbList',
                    itemListElement: [
                        {
                            '@type': 'ListItem',
                            position: 1,
                            name: 'Inicio',
                            item: new URL('/', canonical).href,
                        },
                        {
                            '@type': 'ListItem',
                            position: 2,
                            name: 'Eventos en Cerro Largo',
                            item: new URL('/eventos', canonical).href,
                        },
                        { '@type': 'ListItem', position: 3, name: evento.titulo, item: canonical },
                    ],
                },
            ],
        }).replace(/</g, '\\u003c')
    );
</script>

<SeoPagina
    titulo={evento.titulo}
    {descripcion}
    imagenCompartida={imagen}
    descripcionImagen={`Imagen de ${evento.titulo}`}
/>
<svelte:head>
    {@html `<script type="application/ld+json">${datos}</script>`}
</svelte:head>
