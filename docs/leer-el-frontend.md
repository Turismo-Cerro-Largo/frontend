# Como leer el frontend

El frontend muestra la web y recibe las interacciones del usuario. Usa Svelte 5 para los componentes y SvelteKit para las rutas, las cargas del servidor y la navegacion.

## Por donde empezar

`src/routes/+layout.svelte` es la estructura compartida del sitio. Alli se mantiene el reproductor de radio para que navegar entre paginas no corte el audio. `src/routes/+page.svelte` compone la portada con los componentes de `src/lib/components/inicio/`.

En una ficha de evento, por ejemplo, `src/routes/eventos/[slug]/+page.server.ts` consulta el backend antes de mostrar la pagina. El archivo `+page.svelte` recibe los datos y los presenta. Las imagenes, el modal y el boton de compartir reutilizan componentes comunes.

## Archivos de una ruta

| Archivo | Responsabilidad |
| --- | --- |
| `+page.svelte` | Muestra una pagina y gestiona sus interacciones. |
| `+page.server.ts` | Carga datos o prepara una redireccion desde el servidor. |
| `+layout.svelte` | Comparte la estructura entre varias paginas. |
| `+layout.server.ts` | Carga datos y comprueba el acceso del grupo de paginas. |
| `+server.ts` | Responde a una peticion HTTP, por ejemplo sitemap, RSS o geocodificacion. |

Las carpetas entre parentesis organizan el proyecto sin formar parte de la URL. `(dashboard)/administrador/` corresponde a `/administrador`. Una carpeta como `[slug]` recibe una parte variable de la direccion: en `/eventos/nombre-del-evento`, el parametro `slug` vale `nombre-del-evento`.

## Carpetas de src/lib

| Carpeta | Que contiene |
| --- | --- |
| `components/` | Piezas visuales reutilizables, separadas por area del sitio. |
| `server/` | Codigo exclusivo del servidor: API privada, sesion, catalogo, radios y SEO. |
| `actions/` | Comportamientos conectados a elementos del navegador: zoom, dialogos, carrusel e imagen alternativa. |
| `types/` | La forma de los datos que intercambian las paginas y la API. |
| `styles/` | Estilos y clases compartidas. |
| `radios/` | Estado y controles del reproductor compartido. |
| `admin/`, `organizador/`, `turista/` | Consultas y reglas de presentacion de los paneles. |
| `eventos/`, `localidades/`, `transporte/`, `utils/` | Funciones y datos compartidos por esas secciones. |
| `assets/` | Recursos que se importan en el codigo, como el SVG de la portada. |

`static/` contiene los recursos que se sirven directamente por su URL. Los archivos que necesitan una importacion desde JavaScript pertenecen a `src`, no a `static`.

## Como leer un componente

El bloque `<script lang="ts">` declara sus datos y funciones. El HTML de Svelte describe lo que ve el usuario. `<style>` contiene los estilos propios del componente cuando los necesita.

`$props()` recibe datos del componente padre. `$state()` guarda valores que cambian por una interaccion. `$derived()` calcula un valor a partir de otros datos. `$effect()` sincroniza el componente con algo externo, como Mapbox; su funcion de limpieza retira marcadores o listeners cuando dejan de utilizarse.

Las funciones con nombre tienen comentarios breves de responsabilidad. Sus tipos explican los parametros y los resultados. En VS Code podes usar "Ir a definicion" o colocar el cursor sobre el nombre para leerlos. Los comentarios estan escritos sin tildes; los textos que ve el usuario conservan su ortografia.

## Comunicacion y permisos

El navegador utiliza rutas relativas `/api/...`. En `loca`, Vite las envia al backend local. En `cloud-2`, el proxy de Vercel utiliza `API_URL` para llegar al Worker. Desde el servidor, las cargas usan `backendUrl()`.

`src/hooks.server.ts` prepara la cuenta de la peticion. Las paginas publicas pueden reutilizarla brevemente; los paneles y las acciones requieren comprobarla otra vez. Los layouts organizan el acceso del frontend, pero el backend siempre vuelve a comprobar los permisos y la propiedad del recurso.

La cookie de sesion es HttpOnly: el frontend no lee su valor desde JavaScript. El navegador la envia al mismo dominio. Las credenciales privadas permanecen en el servidor; las variables publicas permitidas se declaran por separado.

## Flujos importantes

- **Formularios:** mantienen estados de espera, exito y error. Login y registro utilizan el componente de Turnstile antes de enviar los datos.
- **Mapa:** `MapaPublico.svelte` conecta Mapbox con los datos recibidos. La pagina `/mapa` coordina los filtros y la seleccion; las fichas muestran el contenido del elemento elegido.
- **Imagenes:** los componentes compartidos gestionan la galeria, el carrusel y el modal. Las acciones retiran sus listeners al desmontarse.
- **Radio:** el reproductor mantiene el audio fuera de la pagina individual de emisoras para que siga activo al navegar.
- **SEO:** las cargas del servidor y los componentes de metadatos preparan el contenido que reciben buscadores y redes sociales sin depender de una interaccion posterior.

## Comprobar y dar formato

```sh
pnpm check
pnpm test
pnpm format:check
```

`pnpm check` comprueba tipos y componentes. `pnpm test` ejecuta las pruebas existentes. `pnpm format:check` revisa el formato sin modificar archivos. `pnpm format` aplica el formato con lineas de 100 caracteres y atributos HTML separados.

La configuracion de Vercel y el proxy pertenecen a `cloud-2`. La configuracion de desarrollo local pertenece a `loca`; no deben sustituirse al sincronizar cambios de componentes.
