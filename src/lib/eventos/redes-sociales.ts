export const tiposRedSocial = [
    'INSTAGRAM',
    'FACEBOOK',
    'SNAPCHAT',
    'WHATSAPP',
    'CANAL_WHATSAPP',
] as const;

/** Normaliza el enlace de una red social comprobando el tipo y el destino permitido. */
export function enlaceRedSocial(tipo: string, valor: string): string | null {
    try {
        const url = new URL(valor);
        if (url.protocol !== 'https:' || url.username || url.password || url.port) {
            return null;
        }
        const host = url.hostname.toLowerCase();
        const ruta = url.pathname.replace(/\/+$/, '');
        url.hash = '';
        if (
            tipo === 'INSTAGRAM' &&
            ['instagram.com', 'www.instagram.com'].includes(host) &&
            /^\/[A-Za-z0-9_.\/-]+$/.test(ruta)
        ) {
            url.hostname = 'www.instagram.com';
            url.search = '';
        } else if (
            tipo === 'FACEBOOK' &&
            ['facebook.com', 'www.facebook.com', 'm.facebook.com'].includes(host) &&
            ruta &&
            !/^\/(?:l\.php|flx|login|dialog|sharer)/i.test(ruta)
        ) {
            const id = ruta === '/profile.php' ? url.searchParams.get('id') : null;
            if (ruta === '/profile.php' && (!id || !/^\d+$/.test(id))) {
                return null;
            }
            url.hostname = 'www.facebook.com';
            url.search = '';
            if (id) {
                url.searchParams.set('id', id);
            }
        } else if (
            tipo === 'SNAPCHAT' &&
            ['snapchat.com', 'www.snapchat.com'].includes(host) &&
            /^\/add\/[A-Za-z0-9_.-]+$/.test(ruta)
        ) {
            url.hostname = 'www.snapchat.com';
            url.search = '';
        } else if (
            tipo === 'WHATSAPP' &&
            ((host === 'wa.me' && /^\/(?:\d{7,15}|message\/[A-Za-z0-9]+)$/.test(ruta)) ||
                (host === 'api.whatsapp.com' &&
                    ruta === '/send' &&
                    /^\d{7,15}$/.test(url.searchParams.get('phone') || '')))
        ) {
            const telefono = host === 'api.whatsapp.com' ? url.searchParams.get('phone')! : null;
            const texto = url.searchParams.get('text');
            url.hostname = 'wa.me';
            if (telefono) {
                url.pathname = '/' + telefono;
            }
            url.search = '';
            if (texto) {
                url.searchParams.set('text', texto);
            }
        } else if (
            tipo === 'CANAL_WHATSAPP' &&
            ['whatsapp.com', 'www.whatsapp.com'].includes(host) &&
            /^\/channel\/[A-Za-z0-9_-]+$/.test(ruta)
        ) {
            url.hostname = 'www.whatsapp.com';
            url.search = '';
        } else {
            return null;
        }
        return url.href;
    } catch {
        return null;
    }
}

export type RedSocialEvento = {
    tipo: (typeof tiposRedSocial)[number];
    nombre: string;
    url: string;
};
export const opcionesRedSocial = [
    { tipo: 'INSTAGRAM', nombre: 'Instagram', ejemplo: 'https://www.instagram.com/cuenta/' },
    { tipo: 'FACEBOOK', nombre: 'Facebook', ejemplo: 'https://www.facebook.com/cuenta/' },
    { tipo: 'SNAPCHAT', nombre: 'Snapchat', ejemplo: 'https://www.snapchat.com/add/cuenta' },
    { tipo: 'WHATSAPP', nombre: 'WhatsApp', ejemplo: 'https://wa.me/59899123456' },
    {
        tipo: 'CANAL_WHATSAPP',
        nombre: 'Canal de WhatsApp',
        ejemplo: 'https://www.whatsapp.com/channel/codigo',
    },
] as const;

/** Interpreta los enlaces de redes sociales que devuelve la API. */
export function leerRedesSociales(valor: unknown): RedSocialEvento[] {
    if (!Array.isArray(valor)) {
        return [];
    }
    return valor.slice(0, 10).flatMap((red) => {
        if (
            !red ||
            typeof red !== 'object' ||
            typeof red.tipo !== 'string' ||
            typeof red.url !== 'string'
        ) {
            return [];
        }
        const url = enlaceRedSocial(red.tipo, red.url);
        return url
            ? [
                  {
                      tipo: red.tipo as RedSocialEvento['tipo'],
                      nombre: typeof red.nombre === 'string' ? red.nombre.slice(0, 80) : '',
                      url,
                  },
              ]
            : [];
    });
}

/** Prepara el texto de contacto que muestra la ficha. */
export function textoContacto(valor: string | null): string {
    if (!valor) {
        return '';
    }
    try {
        const datos = JSON.parse(valor);
        if (!datos || typeof datos !== 'object') {
            return valor;
        }
        return [datos.telefono, datos.correo, datos.redes]
            .filter((dato): dato is string => typeof dato === 'string' && Boolean(dato))
            .join(' | ');
    } catch {
        return valor;
    }
}
