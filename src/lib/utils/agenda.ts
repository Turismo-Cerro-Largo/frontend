import type { EventoPublico } from '#lib/types/agenda.ts';

/** Obtiene el dia del calendario correspondiente a una fecha en Uruguay. */
export const diaUruguay = (fecha: string | Date) => {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Montevideo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date(fecha));
};
/** Presenta la fecha del evento en el horario de Uruguay. */
export const fechaEvento = (fecha: string) => {
    return new Date(fecha).toLocaleDateString('es-UY', {
        timeZone: 'America/Montevideo',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
};
/** Construye el texto del intervalo de fechas de un evento. */
export function rangoEvento(e: EventoPublico) {
    return (
        fechaEvento(e.inicio) +
        (e.fin && diaUruguay(e.fin) !== diaUruguay(e.inicio) ? ` al ${fechaEvento(e.fin)}` : '')
    );
}
