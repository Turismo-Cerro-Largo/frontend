import { cargarMapa } from '#lib/server/mapa.ts';
import { consultar } from '#lib/server/turista.ts';
import { diaUruguay } from '#lib/utils/agenda.ts';
import type { EventoPublico } from '#lib/types/agenda.ts';
import type { DetalleLugar } from '#lib/types/turista.ts';
import type { PageServerLoad } from './$types';

/** Prepara los datos o la redireccion de la pagina antes de renderizar su contenido. */
export const load: PageServerLoad = async (event) => {
    const hoy = diaUruguay(new Date());
    const marcador = event.url.searchParams.get('marcador') ?? '';
    const id =
        /^[1-9]\d*$/.test(marcador) && Number.isSafeInteger(Number(marcador))
            ? Number(marcador)
            : null;
    const [mapa, agenda, marcadorInicial] = await Promise.all([
        cargarMapa(event),
        consultar<EventoPublico[]>(`eventos?desde=${hoy}&limit=100`, event.request).catch(
            () => null
        ),
        id ? consultar<DetalleLugar>(`lugares/${id}`, event.request) : null,
    ]);
    if (marcadorInicial && !mapa.lugares.some((lugar) => lugar.id === marcadorInicial.lugar.id)) {
        const lugar = marcadorInicial.lugar;
        mapa.lugares.push({
            ...lugar,
            latitud: Number(lugar.latitud),
            longitud: Number(lugar.longitud),
        });
    }

    const categorias = new Set<string>();
    const elegidos = mapa.lugares.filter(({ categoria }) => {
        if (categorias.has(categoria.nombre)) {
            return false;
        }
        categorias.add(categoria.nombre);
        return true;
    });
    const recomendaciones = await Promise.all(
        [...elegidos, ...mapa.lugares.filter((lugar) => !elegidos.includes(lugar))]
            .slice(0, 3)
            .map(async (lugar) => {
                const detalle =
                    marcadorInicial?.lugar.id === lugar.id
                        ? marcadorInicial
                        : await consultar<DetalleLugar>(`lugares/${lugar.id}`, event.request).catch(
                              () => null
                          );
                const foto = detalle?.lugar.recursos?.find((recurso) => recurso.tipo === 'IMAGEN');
                return { lugar, imagen: foto ? `/api/recursos/${foto.id}` : null };
            })
    );
    const eventos = (agenda ?? []).filter(
        ({ latitud, longitud }) =>
            latitud !== null &&
            longitud !== null &&
            latitud !== '' &&
            longitud !== '' &&
            Math.abs(Number(latitud)) <= 90 &&
            Math.abs(Number(longitud)) <= 180
    );

    return { ...mapa, eventos, recomendaciones, marcadorInicial, errorEventos: agenda === null };
};
