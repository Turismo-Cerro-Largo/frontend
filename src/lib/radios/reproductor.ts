import { createContext } from 'svelte';

export type Emisora = {
    id: string;
    nombre: string;
    localidad: string;
    enlace: string;
    enlaces?: string[];
};

export const [obtenerReproductor, establecerReproductor] = createContext<{
    reproducir: (emisora: Emisora) => Promise<void>;
    alternar: () => void;
    readonly actual: Emisora | undefined;
    readonly estado: 'cargando' | 'sonando' | 'pausada' | 'error';
    actualizarDisponibles: (emisoras: Emisora[]) => void;
    readonly fallida: Emisora | undefined;
}>();
