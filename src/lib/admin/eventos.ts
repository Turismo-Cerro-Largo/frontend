/**
 * Cache corto para precargar eventos desde enlaces con hover/focus.
 * No reemplaza la API ni persiste datos en el navegador.
 */
import type { EstadoEvento } from '#lib/types/evento.ts';
import type {
    EventoResumen,
    EventoDetalle,
    RespuestaCalendario,
} from '#lib/types/admin-eventos.ts';
export type { EstadoEvento } from '#lib/types/evento.ts';
export type {
    EventoResumen,
    EventoDetalle,
    RespuestaCalendario,
} from '#lib/types/admin-eventos.ts';

export const etiquetasEstado: Record<EstadoEvento, string> = {
    BORRADOR: 'Borrador',
    PENDIENTE_REVISION: 'Pendiente',
    PUBLICADO: 'Publicado',
    RECHAZADO: 'Rechazado',
    CANCELADO: 'Cancelado',
    FINALIZADO: 'Finalizado',
};

const VIDA_CACHE_MS = 15_000;
type Entrada<T> = { vence: number; solicitud: Promise<T> };
const cacheCalendario = new Map<string, Entrada<RespuestaCalendario>>();
const cacheDetalle = new Map<number, Entrada<EventoDetalle>>();

/** Reutiliza un resultado guardado solamente mientras siga vigente. */
function obtenerDeCache<K, T>(
    cache: Map<K, Entrada<T>>,
    clave: K,
    cargar: () => Promise<T>
): Promise<T> {
    const actual = cache.get(clave);
    if (actual && actual.vence > Date.now()) {
        return actual.solicitud;
    }

    const solicitud = cargar().catch((e: unknown) => {
        if (cache.get(clave)?.solicitud === solicitud) {
            cache.delete(clave);
        }
        throw e;
    });
    cache.set(clave, { vence: Date.now() + VIDA_CACHE_MS, solicitud });
    return solicitud;
}

/** Solicita datos JSON y convierte una respuesta fallida en un error manejable por la pagina. */
async function pedirJSON<T>(ruta: string): Promise<T> {
    const res = await fetch(ruta, { credentials: 'include' });
    if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
            throw new Error('No tenés permisos para consultar estos eventos.');
        }
        throw new Error(`No se pudieron cargar los eventos (HTTP ${res.status}).`);
    }
    return (await res.json()) as T;
}

/** Comprueba que el valor represente un mes permitido del calendario. */
export function mesValido(mes: string): boolean {
    return /^\d{4}-(0[1-9]|1[0-2])$/.test(mes);
}

/** Presenta la fecha utilizando el horario de Uruguay. */
export function fechaUruguay(valor: string | Date): string {
    const partes = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Montevideo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(typeof valor === 'string' ? new Date(valor) : valor);
    /** Obtiene el dato solicitado utilizando el formato esperado por esta pantalla. */
    const dato = (tipo: string) => {
        return partes.find((parte) => parte.type === tipo)?.value ?? '';
    };
    return `${dato('year')}-${dato('month')}-${dato('day')}`;
}

/** Obtiene el mes vigente utilizando el horario de Uruguay. */
export function mesActualUruguay(): string {
    return fechaUruguay(new Date()).slice(0, 7);
}

/** Obtiene el mes del calendario al que pertenece el evento. */
export function mesDeEvento(inicio: string): string {
    return fechaUruguay(inicio).slice(0, 7);
}

/** Obtiene los eventos del intervalo que muestra el calendario. */
export function consultarCalendario(
    mes: string,
    estado = '',
    buscar = ''
): Promise<RespuestaCalendario> {
    if (!mesValido(mes)) {
        return Promise.reject(new Error('El mes seleccionado no es válido.'));
    }
    const parametros = new URLSearchParams({ mes });
    if (estado) {
        parametros.set('estado', estado);
    }
    if (buscar.trim()) {
        parametros.set('buscar', buscar.trim());
    }
    const clave = parametros.toString();
    return obtenerDeCache(cacheCalendario, clave, () =>
        pedirJSON<RespuestaCalendario>(`/api/admin/eventos/calendario?${clave}`)
    );
}

/** Prepara los datos de un intervalo antes de que el usuario lo abra. */
export function precargarCalendario(mes: string, estado = '', buscar = ''): void {
    void consultarCalendario(mes, estado, buscar).catch(() => {
        // Los errores se muestran al navegar, no durante el hover.
    });
}

/** Descarta los datos anteriores del calendario cuando dejan de ser validos. */
export function invalidarCalendario(): void {
    cacheCalendario.clear();
}

/** Obtiene la ficha completa del elemento seleccionado. */
export function consultarDetalle(id: number): Promise<EventoDetalle> {
    if (!Number.isSafeInteger(id) || id <= 0) {
        return Promise.reject(new Error('ID de evento inválido.'));
    }
    return obtenerDeCache(cacheDetalle, id, () =>
        pedirJSON<EventoDetalle>(`/api/admin/eventos/${id}`)
    );
}

/** Prepara la ficha de un elemento sin sustituir la seleccion actual. */
export function precargarDetalle(id: number): void {
    void consultarDetalle(id).catch(() => {
        // Se informa el error al abrir el detalle.
    });
}

/** Descarta la ficha guardada cuando necesita una consulta nueva. */
export function invalidarDetalle(id?: number): void {
    if (id === undefined) {
        cacheDetalle.clear();
    } else {
        cacheDetalle.delete(id);
    }
}
