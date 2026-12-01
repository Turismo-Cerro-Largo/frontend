import { consultar } from '#lib/server/turista.ts';
import type { LocalidadPublica } from '#lib/types/localidad.ts';
import type { Lugar } from '#lib/types/turista.ts';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/** Prepara los datos o la redireccion de la pagina antes de renderizar su contenido. */
export const load: PageServerLoad = async ({ params, request, url }) => {
    const localidades = await consultar<LocalidadPublica[]>('localidades', request);
    const localidad =
        localidades.find((item) => item.slug === params.slug) ??
        localidades.find((item) => item.slug.toLowerCase() === params.slug.toLowerCase());
    if (!localidad) {
        error(404, 'Localidad no encontrada.');
    }
    const ruta = '/localidades/' + encodeURIComponent(localidad.slug);
    if (params.slug !== localidad.slug) {
        redirect(308, ruta + url.search);
    }

    const pagina = Math.max(
        1,
        Math.min(10_000, Math.floor(Number(url.searchParams.get('pagina')) || 1))
    );
    const filtros = new URLSearchParams({ localidad: localidad.nombre, pagina: String(pagina) });
    const catalogo = await consultar<{
        lugares: Lugar[];
        total: number;
        pagina: number;
        porPagina: number;
    }>(`lugares?${filtros}`, request);
    const canonical = new URL(ruta, url.origin);
    if (pagina > 1) {
        canonical.searchParams.set('pagina', String(pagina));
    }
    const foto = catalogo.lugares
        .flatMap((lugar) => lugar.recursos ?? [])
        .find((recurso) => recurso.tipo === 'IMAGEN');
    const imagenCompartida =
        localidad.icono && !/\.svg(?:[?#]|$)/i.test(localidad.icono)
            ? localidad.icono
            : foto
              ? `/api/recursos/${foto.id}`
              : null;
    return { ...catalogo, localidad, canonical: canonical.href, imagenCompartida };
};
