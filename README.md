# Astro Store

Tienda de ropa en Astro con render en el servidor sobre Astro DB. Tiene autenticación con Auth.js, catálogo paginado, ficha de producto y el arranque del carrito de compras. Sigue el curso de Astro de DevTalles: la sección 14 (productos, paginación y SEO) está completa y la clase 15-05 de la sección 15 ya incorpora el adaptador del carrito con cookies.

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
| `PUBLIC_URL` | Prefijo de los enlaces internos, del favicon y de las imágenes del catálogo | `Navbar`, `Logo`, `CartCounter`, `ProductCard`, `ProductPagination`, layouts |
| `PUBLIC_APP_URL` | URL absoluta de la imagen principal de la ficha | `src/pages/products/[...slug].astro` |
| `CLOUDINARY_CLOUD_NAME` | Nombre de la nube de Cloudinary | `src/utils/image-upload.ts` |
| `CLOUDINARY_API_KEY` | Llave pública de la cuenta de Cloudinary | `src/utils/image-upload.ts` |
| `CLOUDINARY_API_SECRET` | Secreto de la cuenta de Cloudinary; solo se lee en el servidor | `src/utils/image-upload.ts` |

`.env.template` es la plantilla de referencia; el código es la fuente de verdad de qué se lee.

## Comandos

| Comando | Qué hace |
| ------- | -------- |
| `pnpm dev` | Levanta Astro en segundo plano y espera a que `http://localhost:4321/` responda |
| `pnpm logs` | Sigue el log del servidor en la terminal actual |
| `pnpm dev --logs` | Levanta el servidor y sigue su log en un solo paso; `Ctrl+C` corta solo el seguimiento |
| `pnpm stop` | Detiene el servidor en segundo plano |
| `pnpm format` | Prettier y después `scripts/post-prettier-style.mjs` (indentación y líneas en blanco) |
| `node --test tests/cart-cookies.test.ts` | Pruebas del adaptador del carrito con cookies |
| `pnpm build` | Build de producción. Astro DB lo rechaza sin `--remote` o sin `ASTRO_DATABASE_FILE` |
| `pnpm preview` | Sirve el build |

## Estado

| Pieza | Qué hace ahora |
| ----- | -------------- |
| Base | Astro DB con `Role`, `User`, `Product` y `ProductImage` en `db/config.ts`. El seed inserta los roles, dos usuarios con contraseña hasheada y el catálogo con sus imágenes en un `db.batch`. |
| Auth.js | `auth.config.ts` con Google y credenciales. Las credenciales buscan el usuario por correo y comparan el hash con bcrypt. El callback `signIn` da de alta al usuario de Google con rol `user` y rechaza el correo sin verificar. `jwt` y `session` publican id y rol. |
| Middleware | Lee la sesión con `getSession` y publica `locals.isLoggedIn`, `locals.isAdmin` y `locals.user`. Saca de `/dashboard*` a quien no es admin, y de `/login` y `/register` a quien ya inició sesión. |
| Acciones | `loginUser`, `logout`, `registerUser`, `getProductsByPage`, `getProductBySlug` y `createUpdateProduct`, registradas en `src/actions/index.ts`. |
| Catálogo | `/` pide la página con `Astro.callAction(actions.getProductsByPage)`. Una página negativa o ilegible vuelve a `/?page=1`; una página sin productos redirige a la última. `ProductList` (React, `client:visible`) pinta la grilla. |
| Paginación | `getProductsByPage` valida la entrada con Zod, cuenta los productos y trae hasta dos imágenes por fila con SQL crudo. `ProductPagination` está fija abajo, llama a la action y publica el evento `catalog-page` que escucha `ProductList`, sin navegación completa. |
| Ficha de producto | `/products/[...slug]` carga el producto con `getProductBySlug` y muestra tallas, cantidad y carrusel (`ProductSlideshowSwiper`, con `ProductSlideshow` como alternativa). Si falta la talla, avisa con SweetAlert2. |
| Mantenimiento | `/admin/products/[...slug]` edita o crea un producto (el slug `new` abre la ficha vacía). El formulario arma las tallas y llama a `createUpdateProduct`; con imágenes elegidas, la acción sube cada archivo con `ImageUpload` y registra la `secure_url`, y avisa con SweetAlert2 al seleccionar archivos y al crear. |
| Carrito | `CartCookiesClient` lee, agrega y elimina productos serializados en la cookie `cart`; distingue un mismo producto por talla. "Añadir al carrito" valida la talla, graba en la cookie y actualiza el nanostore `itemsInCart` sin navegar (la navegación a `/cart` vuelve en 15-12). `/cart` llama al action `loadProductsFromCart`, pinta los productos y el resumen con `Formatter.currency`, y "Remover" borra de la cookie, actualiza el nanostore y recarga. `CartCounter` (React, `client:load`) lee `itemsInCart` y muestra el badge solo si hay ítems; `PAGAR` sigue inerte. |
| 404 | `src/pages/404.astro` con `404Layout`: responde 404, muestra "No encontramos esa página." y un enlace al inicio. |

## Estructura

| Ruta | Contenido |
| ---- | --------- |
| `db/` | Esquema (`config.ts`) y seed (`seed.ts`, `seed-data.ts`) |
| `src/actions/` | Server actions de autenticación y de productos |
| `src/components/` | `shared/` (Navbar, Logo), `products/` (listado, tarjeta, paginación, carruseles) y `cart/` (CartCounter) |
| `src/interfaces/` | `ProductWithImages` y `CartItem`, importados desde sus archivos directos |
| `src/utils/` | `CartCookiesClient`, `Formatter` e `ImageUpload`, importados desde sus archivos directos |
| `src/layouts/` | `Layout`, `AuthLayout` y `404Layout` |
| `src/pages/` | `/`, `/login`, `/register`, `/404`, `/cart` y `/products/[...slug]` |
| `references/` | Notas propias sobre Astro DB, actions, cookies, middleware y Auth.js |
| `scripts/` | `dev.mjs`, `stop-dev.mjs` y `post-prettier-style.mjs` |
| `tests/` | Pruebas del adaptador de cookies con el runner de Node.js |

## Pendiente

- En `/cart` "Remover" ya borra el producto de la cookie y recarga la pantalla; el botón "PAGAR" todavía no hace nada.
- "Añadir al carrito" actualiza el nanostore `itemsInCart` y navega a `/cart` con `navigate()`, sin recarga completa; el contador del navbar vive en un island con `transition:persist`.
- `createUpdateProduct` sube las imágenes a Cloudinary y registra la URL, pero todavía no graba filas en `ProductImage` ni sube los archivos en paralelo: eso llega en la clase 16-12.


## Siguiente paso

Clase 16-12: grabar las imágenes subidas en `ProductImage` dentro de un `db.batch` y subirlas en paralelo con `Promise.all`.
