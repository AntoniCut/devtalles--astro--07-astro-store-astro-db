## Project

Astro Store: an SSR Astro 6.4.8 store on Astro DB that follows the DevTalles Astro course. Section 14 (products, pagination, SEO) is done; class 15-05 added the cart cookie adapter and class 15-06 wired it to the product page and a first `/cart` page. Section 15 is complete and section 16 covers product maintenance; class 16-12 uploads product images to Cloudinary in parallel and persists them with the product in one `db.batch`. Class 16-13 adds `ImageUpload.delete` and the `deleteProductImage` action; class 16-14 wires the admin delete buttons to that action and removes the table row from the DOM. Class 16-15/16-16 wire drag-and-drop on the admin product drop zone: prevent defaults, highlight, filter `image/*` files into `#file-upload` via `DataTransfer`, and show the selected count; the native file input is `hidden`. Class 16-17 provisions a Turso database named `astro-store` with `ASTRO_DB_REMOTE_URL` / `ASTRO_DB_APP_TOKEN` and pushes the schema with `pnpm astro db push --remote`. Class 16-18 loads the course dump `db/export.sql` once via `turso db shell astro-store` (Role before User to satisfy FKs); seed on deploy stays off so remote data is not wiped. Class 16-19 is Netlify deploy with Turso `--remote`. Class 16-20 adds SEO meta tags in `Layout.astro` (Open Graph + Twitter) and passes title, description and absolute image from the product page.

Course material lives outside this repository in `/home/antonydev/antonydev-scrapping-cursos/devtalles/astro/`: `clases/15-*.md`, `transcripciones/15-*.srt` and `INDICE.md`. Read the class file and its transcript before implementing a class.

Stack: Astro 6.4.8 with `output: "server"` and the Netlify adapter, `@astrojs/db`, `auth-astro` + `@auth/core`, `@astrojs/react` (React 19), Tailwind v4 through `@tailwindcss/vite`, `sweetalert2`, `swiper` and `@antonydevtech/dev-logger`.

## Development

Start the dev server in the background:

```
pnpm dev
```

`scripts/dev.mjs` launches Astro detached from the terminal, writes its output to `.astro/dev.log`, and returns once the server at `http://localhost:4321/` responds.

Manage the server with:

- `pnpm logs` — follows the server log in the current terminal.
- `pnpm dev --logs` — starts the server and follows its log in one step. `Ctrl+C` stops only the follow; the server keeps running and `pnpm stop` ends it.
- `pnpm dev:remote` — same as `pnpm dev`, but passes `astro dev --remote` so the app uses Turso (`ASTRO_DB_REMOTE_URL` / `ASTRO_DB_APP_TOKEN`).
- `pnpm stop` — stops the background server.

Astro 6.4.8 has no `astro dev --background`, `astro dev stop`, or `astro dev status` commands; `pnpm dev` and `pnpm stop` wrap them.

## Conventions

- 4-space indent, double quotes, semicolons (`.prettierrc`). After editing `.astro`, `.ts`, `.tsx`, `.js` or `.mjs`, run `pnpm format`; it also applies the blank-line rules from `scripts/post-prettier-style.mjs`.
- Every file opens with a fixed-length banner comment, and every instruction carries a comment above it.
- DOM node variables in client scripts use a `$` prefix (`$productPage`, `$sizeButtons`, `$addToCartButton`).
- Client scripts listen to `astro:page-load`, not `DOMContentLoaded`, because `ClientRouter` swaps pages.
- Internal links are prefixed with `import.meta.env.PUBLIC_URL`.
- User-facing alerts use SweetAlert2, never `alert`.
- Console logging in client scripts goes through `@antonydevtech/dev-logger`.
- Imports use the `@/*` alias, which maps to the repository root (`@/src/...`).
- Server actions are registered in `src/actions/index.ts`; interfaces and utils use direct `@/src/...` imports without barrel files.
- Code comments and UI copy are in Spanish.

## Project map

| Path | Contents |
| ---- | -------- |
| `db/` | Schema (`config.ts`), local seed (`seed.ts`, `seed-data.ts`) and Turso dump (`export.sql`) |
| `auth.config.ts` | Auth.js providers and callbacks |
| `src/middleware.ts` | Session, `locals` and route protection |
| `src/actions/` | Auth, product and cart server actions |
| `src/components/` | `shared/`, `products/`, `cart/` |
| `src/store/` | `itemsInCart` nanostore, imported from `@/src/store/cart.store` without a barrel |
| `src/interfaces/` | `ProductWithImages` and `CartItem`, imported from their direct files |
| `src/utils/` | `CartCookiesClient`, `Formatter` and `ImageUpload`, imported from their direct files |
| `src/layouts/` | `Layout`, `AuthLayout`, `404Layout` |
| `src/pages/` | `/`, `/login`, `/register`, `/404`, `/cart`, `/products/[...slug]` |
| `references/` | Project notes on Astro DB, actions, cookies, middleware and Auth.js |
| `scripts/` | `dev.mjs`, `stop-dev.mjs`, `post-prettier-style.mjs` |

## Known gaps

- `/cart` is the real cart screen (products, totals and `Formatter.currency`); "Remover" deletes the item from the cookie and re-navigates with `navigate()`, while "PAGAR" is still inert.
- An action error on `/cart` redirects to `/` and logs the cause through `dev-logger`, so a stale cart cookie after a DB reseed shows up only in `pnpm logs`.
- "Añadir al carrito" writes the cookie, updates the `itemsInCart` nanostore and navigates to `/cart` with `navigate()`; `CartCounter` is hydrated with `client:load`, persisted with `transition:persist`, seeded from `initialCount` and shows the badge only when there are items.
- Every `pnpm dev` start recreates and reseeds the local Astro DB through the Netlify adapter emulation, so product ids change on each restart and a cart cookie stored before it points to products that no longer exist. Re-add products after a restart when testing.
- `pnpm build` runs `astro build --remote` (required by Astro DB for production/Netlify). Netlify must define `ASTRO_DB_REMOTE_URL` and `ASTRO_DB_APP_TOKEN`.
- Remote Turso `astro-store` has schema (16-17) and dump data from `db/export.sql` (16-18: 2 roles, 2 users, 52 products, 104 images). Re-running the dump on a non-empty DB will fail on unique keys; do not run Astro seed against remote on every deploy.
- `createUpdateProduct` uploads the selected images in parallel through `ImageUpload` and writes the product plus its `ProductImage` rows in a single `db.batch`, so a failed upload leaves no rows behind and a failed write leaves no product.
- The Cloudinary upload works only from the server: `ImageUpload` reads `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` from `import.meta.env`, so it must never be imported into a client script.
- `deleteProductImage` removes a `ProductImage` row and, when the url includes `http`, also calls `ImageUpload.delete` against Cloudinary; local `/products/...` seed images are left on disk. The admin product page calls it from `.btn-delete-image` and removes the matching `<tr id={imageId}>` without a full navigation; the same row index is removed from the slideshow (native or Swiper, with `prepareSwipers` re-init), and when no rows remain the gallery is replaced with `no-image.png`.
- Admin image rows use the ProductImage `id` as the `<tr>` id and as `data-id` on the button; the script looks up the row with `getElementById` because a UUID can start with a digit and break `querySelector("#…")`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
