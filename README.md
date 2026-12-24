# Astro Store

Tienda de ropa en Astro con render en el servidor sobre Astro DB. Tiene autenticación con Auth.js, catálogo paginado, ficha de producto, carrito con cookies y mantenimiento de productos (imágenes en Cloudinary, borrado y drag & drop). Sigue el curso de Astro de DevTalles: las secciones 14 y 15 están completas; la sección 16 llega hasta la clase 16-20 (meta tags SEO).

## Arranque

1. Clonar el repositorio.
2. Instalar con `pnpm install`.
3. Copiar `.env.template` a `.env` y completar las variables.
4. Levantar el servidor con `pnpm dev`. Queda en `http://localhost:4321/` y su salida va a `.astro/dev.log`.

### Variables de entorno

| Variable | Para qué | Dónde se lee |
| --------- | -------- | ------------ |
| `AUTH_SECRET` | Firma de la sesión de Auth.js; mínimo 32 caracteres | `auth-astro` |
| `AUTH_TRUST_HOST` | Confía en el host de la request | `auth-astro` |
| `GOOGLE_CLIENT_ID` | Cliente OAuth de Google | `auth.config.ts` |
| `GOOGLE_CLIENT_SECRET` | Secreto OAuth de Google | `auth.config.ts` |
| `PUBLIC_URL` | Prefijo de enlaces internos, favicon, imágenes del catálogo y URLs absolutas de Open Graph | `Navbar`, `Logo`, `ProductCard`, layouts, ficha de producto |
| `CLOUDINARY_CLOUD_NAME` | Nombre de la nube de Cloudinary | `src/utils/image-upload.ts` |
| `CLOUDINARY_API_KEY` | Llave pública de la cuenta de Cloudinary | `src/utils/image-upload.ts` |
| `CLOUDINARY_API_SECRET` | Secreto de la cuenta de Cloudinary; solo se lee en el servidor | `src/utils/image-upload.ts` |
| `ASTRO_DB_REMOTE_URL` | URL `libsql://...` de la base Turso `astro-store` | `@astrojs/db` (`push --remote`, `build --remote`) |
| `ASTRO_DB_APP_TOKEN` | Token de acceso a Turso; nunca con prefijo `PUBLIC_` | `@astrojs/db` |

`.env.template` es la plantilla de referencia; el código es la fuente de verdad de qué se lee.

## Comandos

| Comando | Qué hace |
| ------- | -------- |
| `pnpm dev` | Levanta Astro en segundo plano con SQLite local y espera a que `http://localhost:4321/` responda |
| `pnpm dev:remote` | Igual que `dev`, pero con `astro dev --remote` (Turso; requiere `ASTRO_DB_*` en `.env`) |
| `pnpm logs` | Sigue el log del servidor en la terminal actual |
| `pnpm dev --logs` / `pnpm dev:remote --logs` | Levanta el servidor y sigue su log; `Ctrl+C` corta solo el seguimiento |
| `pnpm stop` | Detiene el servidor en segundo plano |
| `pnpm format` | Prettier y después `scripts/post-prettier-style.mjs` (indentación y líneas en blanco) |
| `node --test tests/cart-cookies.test.ts` | Pruebas del adaptador del carrito con cookies |
| `pnpm build` | Build de producción contra Turso (`astro build --remote`; requiere `ASTRO_DB_*`) |
| `pnpm astro db push --remote` | Empuja el esquema de `db/config.ts` a la base Turso |
| `turso db shell astro-store < db/export.sql` | Carga el dump de la clase 16-18 (una sola vez) |
| `pnpm preview` | Sirve el build |

## Estado

| Pieza | Qué hace ahora |
| ----- | -------------- |
| Base | Astro DB con `Role`, `User`, `Product` y `ProductImage` en `db/config.ts`. El seed local inserta los roles, dos usuarios con contraseña hasheada y el catálogo con sus imágenes en un `db.batch`. Remoto: Turso `astro-store` con esquema (`ASTRO_DB_REMOTE_URL` / `ASTRO_DB_APP_TOKEN`) y dump `db/export.sql` (roles, usuarios, productos e imágenes); no se reseedea en cada deploy. |
| Auth.js | `auth.config.ts` con Google y credenciales. Las credenciales buscan el usuario por correo y comparan el hash con bcrypt. El callback `signIn` da de alta al usuario de Google con rol `user` y rechaza el correo sin verificar. `jwt` y `session` publican id y rol. |
| Middleware | Lee la sesión con `getSession` y publica `locals.isLoggedIn`, `locals.isAdmin` y `locals.user`. Saca de `/dashboard*` a quien no es admin, y de `/login` y `/register` a quien ya inició sesión. |
| Acciones | `loginUser`, `logout`, `registerUser`, `getProductsByPage`, `getProductBySlug`, `createUpdateProduct`, `deleteProductImage` y `loadProductsFromCart`, registradas en `src/actions/index.ts`. |
| Catálogo | `/` pide la página con `Astro.callAction(actions.getProductsByPage)`. Una página negativa o ilegible vuelve a `/?page=1`; una página sin productos redirige a la última. `ProductList` (React, `client:visible`) pinta la grilla. |
| Paginación | `getProductsByPage` valida la entrada con Zod, cuenta los productos y trae hasta dos imágenes por fila con SQL crudo. `ProductPagination` está fija abajo, llama a la action y publica el evento `catalog-page` que escucha `ProductList`, sin navegación completa. |
| Ficha de producto | `/products/[...slug]` carga el producto con `getProductBySlug` y muestra tallas, cantidad y carrusel (`ProductSlideshowSwiper`, con `ProductSlideshow` como alternativa). Si falta la talla, avisa con SweetAlert2. Pasa `title`, `description` e imagen absoluta a `Layout` para Open Graph / Twitter (clase 16-20). |
| SEO | `Layout.astro` declara meta `title`/`description`, Open Graph y Twitter; defaults: descripción «Mi tienda» e imagen del owl con `PUBLIC_URL`. |
| Mantenimiento | `/admin/products/[...slug]` edita o crea un producto (el slug `new` abre la ficha vacía). El formulario arma las tallas y llama a `createUpdateProduct`; con imágenes, la acción las sube en paralelo con `ImageUpload` y graba producto e imágenes en un solo `db.batch`. El borrado llama a `deleteProductImage` (Cloudinary si la URL es `http`) y quita la fila del DOM; si no quedan imágenes, muestra `no-image.png`. La zona de carga acepta drag & drop: filtra `image/*`, arma un `FileList` con `DataTransfer` y lo pone en el input oculto. |
| Carrito | `CartCookiesClient` lee, agrega y elimina productos serializados en la cookie `cart`; distingue un mismo producto por talla. "Añadir al carrito" valida la talla, graba en la cookie, actualiza el nanostore `itemsInCart` y navega a `/cart` con `navigate()`. `/cart` llama a `loadProductsFromCart`, pinta productos y resumen con `Formatter.currency`, y "Remover" borra de la cookie, actualiza el nanostore y re-navega. `CartCounter` (React, `client:load`, `transition:persist`) lee `itemsInCart` y muestra el badge solo si hay ítems; `PAGAR` sigue inerte. |
| 404 | `src/pages/404.astro` con `404Layout`: responde 404, muestra "No encontramos esa página." y un enlace al inicio. |

## Estructura

| Ruta | Contenido |
| ---- | --------- |
| `db/` | Esquema (`config.ts`), seed local (`seed.ts`, `seed-data.ts`) y dump Turso (`export.sql`) |
| `src/actions/` | Server actions de autenticación, productos y carrito |
| `src/components/` | `shared/` (Navbar, Logo), `products/` (listado, tarjeta, paginación, carruseles) y `cart/` (CartCounter) |
| `src/store/` | Nanostore `itemsInCart`, importado desde `@/src/store/cart.store` |
| `src/interfaces/` | `ProductWithImages` y `CartItem`, importados desde sus archivos directos |
| `src/utils/` | `CartCookiesClient`, `Formatter` e `ImageUpload`, importados desde sus archivos directos |
| `src/layouts/` | `Layout`, `AuthLayout` y `404Layout` |
| `src/pages/` | `/`, `/login`, `/register`, `/404`, `/cart`, `/products/[...slug]` y `/admin/products/[...slug]` |
| `references/` | Notas propias sobre Astro DB, actions, cookies, middleware y Auth.js |
| `scripts/` | `dev.mjs`, `stop-dev.mjs` y `post-prettier-style.mjs` |
| `tests/` | Pruebas del adaptador de cookies con el runner de Node.js |

## Pendiente

- En `/cart` el botón "PAGAR" todavía no hace nada.
- Un error del action en `/cart` redirige a `/` y deja la causa en `pnpm logs` (útil si la cookie quedó con ids viejos tras un reseed).
- Cada `pnpm dev` recrea y reseedea la DB local; los ids cambian y una cookie de carrito anterior apunta a productos que ya no existen.
- Al borrar imágenes en admin, el carrusel puede seguir mostrando las viejas hasta quitar la última o recargar; sin filas queda `no-image.png`.
- Las imágenes del seed en `/products/...` no se borran del disco al eliminar la fila; Cloudinary sí se limpia cuando la URL incluye `http`.

## Siguiente paso

Clase 16-21: código fuente de la sección.
