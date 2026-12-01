# Cerro Largo 360 · Frontend

Las páginas públicas reutilizan la consulta de sesión hasta 30 segundos. Los paneles privados, autenticación y acciones la comprueban nuevamente; el backend valida siempre los permisos. Las imágenes principales tienen prioridad alta y las secundarias se cargan al acercarse a la pantalla. Los enlaces precargan datos al tocarlos. Ejecutá `node --test tests/consulta-sesion.test.mjs` para probar la gestión de consultas.

Cerro Largo 360 es un portal para explorar el departamento. En el sitio se pueden consultar lugares y eventos, navegar el mapa, ver horarios de ómnibus y escuchar radios locales. También incluye paneles para turistas, organizadores y administradores.

Este repositorio contiene el sitio hecho con SvelteKit, Svelte 5, TypeScript y Tailwind CSS. Las páginas consultan la API del repositorio backend. Los mapas usan Mapbox y el reproductor de radios sigue activo al navegar entre páginas.

## Desarrollo local

1. Iniciá el backend en `http://localhost:4000`.
2. Copiá [`.env.example`](.env.example) a `.env`. Indicá el origen del backend en `API_URL`, sin `/api`. Completá `PUBLIC_MAPBOX_TOKEN` para el mapa y `PUBLIC_TURNSTILE_SITE_KEY` para los formularios protegidos.

```sh
pnpm install
pnpm dev
```

Abrí `http://localhost:5173`. En desarrollo, Vite reenvía las solicitudes de `/api` al backend. En `cloud-2`, configurá un proyecto Vercel nuevo con esta rama como producción. Cargá `API_URL`, `PUBLIC_MAPBOX_TOKEN` y `PUBLIC_TURNSTILE_SITE_KEY`. `API_URL` es el único destino de la API: lo comparten SSR y el proxy de `/api` en `middleware.ts`. Si cambia el Worker, actualizá solo `API_URL` y volvé a desplegar. Configurá también `PROXY_IP_SECRET` con el mismo secreto del Worker para firmar la IP de autenticación. El proxy conserva las cookies, el cuerpo y los parámetros de las peticiones.

`pnpm check` revisa los tipos y los componentes. `pnpm build` compila el sitio.

La CI de `cloud-2` comprueba producción después de tipos, pruebas y build. Además, `comprobar-produccion.yml` escucha los eventos de despliegue exitoso de Vercel que recibe GitHub. Ambos usan el control reutilizable del backend con datos sintéticos: catálogo, sesión, OAuth y los POST de login y registros sin crear cuentas. No depende de que Vercel emita ese evento para comprobar producción en cada push. También se puede ejecutar manualmente. Los detalles de CI y mediciones están en [Verificación de cloud-2](https://github.com/Turismo-Cerro-Largo/backend/blob/cloud-2/docs/verificacion-cloud-2.md).

`PROXY_IP_SECRET` debe tener al menos 32 caracteres y coincidir exactamente con el secreto privado del Worker. Configuralo en Vercel para Production y también para Preview si usa ese Worker; desplegá después de cambiarlo. Si falta la clave o la IP de visitante, los POST de autenticación devuelven `503`. El Worker también rechaza firmas inválidas o vencidas, sin agrupar visitantes bajo la IP de salida del proxy. Ejecutá `node --test tests/proxy-api.test.mjs` para comprobar el contrato. El procedimiento completo está en [DEPLOY-CLOUD-2.md del backend](https://github.com/Turismo-Cerro-Largo/backend/blob/cloud-2/DEPLOY-CLOUD-2.md).

## Organización de las rutas

SvelteKit define las páginas en [`src/routes/`](src/routes/). Los nombres de grupo entre paréntesis no forman parte de la URL.

| Carpeta | Qué contiene |
| --- | --- |
| `(autenticacion)/` | Inicio de sesión, registro y verificación de correo. |
| `recuperar-contrasena/` y `restablecer-contrasena/` | Solicitud de un enlace y cambio de contraseña. |
| `(dashboard)/` | Paneles de turista, organizador y administrador. |
| `categoria/`, `localidades/`, `lugares/`, `eventos/`, `mapa/` y `planificador/` | Catálogo y herramientas para explorar el departamento. |
| `transporte/`, `horarios-omnibus/` y `radios-locales/` | Transporte y radios del departamento. |

Los archivos `+page.server.ts` cargan datos en el servidor y `+layout.svelte` comparte estructura entre páginas. Para detalles de trabajo, consultá [`AGENTS.md`](AGENTS.md).

El proyecto Vercel `cerro-largo-360-cloud-2` está conectado a este repositorio; Production sigue `cloud-2` y emite eventos `deployment_status`. El control de una versión requiere su URL inmutable y el SHA servido por `/version.json`; el chequeo del alias público solo certifica salud.

## Leer el codigo

La [guia de lectura del frontend](docs/leer-el-frontend.md) explica las rutas, los componentes, la comunicacion con la API y los flujos de mapas, formularios y radio. Las funciones con nombre incluyen comentarios breves sin tildes.

`pnpm format:check` revisa el formato sin escribir. `pnpm format` lo aplica con lineas de 100 caracteres y atributos separados. `pnpm check` comprueba tipos y componentes, y `pnpm test` ejecuta las pruebas existentes.
