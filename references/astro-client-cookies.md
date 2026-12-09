# Cookies desde el cliente con `js-cookie`

## Dos APIs, dos mundos

| | Servidor (`Astro.cookies` / `context.cookies`) | Cliente (`js-cookie` / `document.cookie`) |
| --- | --- | --- |
| Dónde corre | Página, middleware, action, endpoint | `<script>` de cliente, React en el navegador |
| Al escribir | Agrega `Set-Cookie` a la **respuesta** | Escribe directo en el navegador |
| Lectura | Lo que envió el **request** | Lo que hay en `document.cookie` |
| `httpOnly` / `secure` | Sí | No, nunca |
| Uso típico | Sesión, preferencias de servidor | Estado de UI y carrito |

El carrito se maneja desde el cliente porque se toca en cada click, sin round-trip al servidor.
Las cookies de sesión de Auth.js siguen del lado del servidor: no se mezclan con esta API.

## Instalación en este proyecto

```json
"js-cookie": "^3.0.8",          // dependencia
"@types/js-cookie": "^3.0.6"    // devDependencies
```

`js-cookie` no trae tipos propios; sin `@types/js-cookie` el import queda como `any`.

## API que se usa

```ts
import Cookies from "js-cookie";

//  -----  lectura: devuelve undefined si la cookie no existe  -----
Cookies.get("cart");
Cookies.get();                                   // Record<string, string>

//  -----  escritura  -----
Cookies.set("cart", JSON.stringify(cart));
Cookies.set("cart", "[]", { expires: 7, path: "/", sameSite: "lax" });

//  -----  borrado: debe repetir path y domain usados al escribir  -----
Cookies.remove("cart", { path: "/" });
```

- `expires`: número = días, o un `Date` con la fecha exacta.
- Atributos soportados: `expires`, `path`, `domain`, `secure`, `sameSite`.
- `Cookies.withAttributes({ path: "/" })` devuelve una instancia con atributos por defecto.

## En este proyecto: `CartCookiesClient`

`src/utils/cart-cookies.ts` es un adaptador estático, sin estado, sobre una sola cookie `cart`
que guarda un JSON con `CartItem[]` (`productId`, `quantity`, `size`).

- `getCart()` → `JSON.parse(Cookies.get("cart") ?? "[]")`; sin cookie devuelve `[]`.
- `addItem(cartItem)` → si ya existe la misma combinación `productId` + `size`, **acumula** `quantity`;
  si no, agrega la entrada. Guarda y devuelve el carrito.
- `removeItem(productId, size)` → filtra esa combinación. Guarda y devuelve el carrito.

La cookie es la **única fuente de verdad**: cada método la lee de nuevo en lugar de mantener estado en
memoria, así que varias pestañas y recargas no se pisan entre sí. La talla forma parte de la identidad
del ítem: el mismo producto en `M` y en `L` son dos entradas distintas.

## Cuándo se puede importar

`js-cookie` usa `document`, así que **solo corre en el navegador**:

- ✅ dentro de un `<script>` de cliente en un `.astro`
- ✅ dentro de `useEffect` o de un handler de evento en React
- ❌ en el frontmatter de un `.astro` (SSR: `document is not defined`)
- ❌ en el cuerpo de render de un componente React

Con `ClientRouter` el `<script>` debe escuchar `astro:page-load`, no `DOMContentLoaded`.

## Límites y trampas

- **4096 bytes por cookie.** Guardar solo `productId`, `quantity` y `size` deja margen; nunca imágenes ni
  objetos completos del producto.
- **Sin `expires` la cookie es de sesión:** desaparece al cerrar el navegador. Para un carrito persistente
  hay que pasar `expires` explícito.
- **Sin `path` el navegador limita la cookie al directorio actual** (`/products/x` no ve la de `/cart`).
  Conviene escribir con `{ path: "/" }` desde el principio.
- **El valor no está firmado ni cifrado:** el usuario lo edita desde devtools. Al confirmar la compra hay que
  revalidar precio y stock en el servidor.
- **`JSON.parse` sin protección:** una cookie corrupta lanza excepción y corta el script; conviene envolverlo
  en `try/catch` y resetear a `[]`.
- **Sin `httpOnly`:** accesible desde JavaScript. Aceptable porque el carrito no es una credencial, pero es la
  razón por la que nunca guardamos nada sensible acá.
- **El nombre `"cart"` es un literal repetido** en los tres métodos; centralizarlo en una constante evita un
  typo silencioso que rompería la lectura sin error visible.

## Tests

`tests/cart-cookies.test.ts` usa `node:test` y simula `document.cookie` con un `Map`, así que valida el
adaptador sin navegador. Cubre: carrito vacío, alta, acumulación por talla, tallas separadas y borrado selectivo.

```bash
node --test tests/*.test.ts
```

`node --test tests/` (el directorio como argumento) trata la carpeta como archivo de test y falla.

## Referencias

- [js-cookie en npm](https://www.npmjs.com/package/js-cookie)
- [`document.cookie` en MDN](https://developer.mozilla.org/en-US/docs/Web/API/Document/cookie)
- [API de cookies en Astro](https://docs.astro.build/en/reference/api-reference/#astrocookies)
