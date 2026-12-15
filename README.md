# PBL Sorteos · Peña Bendita Locura

App propia de la Peña Bendita Locura para sus sorteos de papeletas: venta online (Bizum o transferencia), números vendidos en papel, sorteo en directo con animación y sonido, verificación pública y reclamación del premio.

- **Web:** https://pbl-sorteos-app.pages.dev (cuando se publique)
- **Sin registros:** el público no crea cuenta. Solo entran los organizadores de la peña, con su cuenta de ClubSorteo.
- **Servidor:** comparte la base de datos de ClubSorteo (repo `Dempo87/clubSorteo`), donde la peña ya existe. Lo que se hace en una app se ve en la otra.

## Carpetas

| Carpeta | Qué es |
|---|---|
| `web/` | La aplicación (React + Vite + Tailwind). |
| `tools/` | Verificador independiente de sorteos (`node tools/verificar-sorteo.mjs archivo.json`). |
| `.github/workflows/` | Pruebas y publicación automática. |

## Tareas automáticas (pestaña Actions)

| Tarea | Cuándo | Qué hace |
|---|---|---|
| Pruebas | En cada cambio | Comprueba y compila la web. |
| Publicar web | Al cambiar `web/` en `main` | La publica en Cloudflare Pages. Necesita el secreto `CLOUDFLARE_API_TOKEN`. |

## Cambios en el servidor

Las funciones de la base de datos se cambian en el repo de ClubSorteo (`supabase/migrations`). Las propias de esta app son `pbl_public_raffles` y `pbl_sold_ranges` (migración 060).
