<script lang="ts">
    import ListadoCategoria from '#lib/components/catalogo/ListadoCategoria.svelte';
    import type { DatosCategoria } from '#lib/types/categoria.ts';

    let { data }: { data: DatosCategoria } = $props();
</script>

<ListadoCategoria
    titulo="Parques y Naturaleza"
    descripcion="Explorá parques, reservas naturales, lagunas y playas de Cerro Largo."
    elementos={data.elementos}
    error={data.error}
/>
