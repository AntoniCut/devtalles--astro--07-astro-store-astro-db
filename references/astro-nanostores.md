# Nanostores entre islas en Astro

## Qué resuelve

Una isla de React no comparte estado con otra isla ni con un `<script>` de un `.astro`: cada una tiene su propio
ciclo de vida. **Nanostores** expone un *atom* fuera de cualquier componente, así que todas las islas leen y
escriben el mismo valor, y cualquiera que se suscriba se re-renderiza al cambiar.

En este proyecto se usa para el contador del carrito: lo escriben el `<script>` de la ficha de producto y el de
`/cart`, y lo lee `CartCounter` (React) en el navbar.

## Instalación

```bash
pnpm add nanostores @nanostores/react
```

## El store, sin archivo de barril

`src/store/cart.store.ts`:

```ts
import { atom } from "nanostores";

export const itemsInCart = atom(0);
```

Se importa siempre desde el archivo directo, **sin `src/store/index.ts`**:

```ts
import { itemsInCart } from "@/src/store/cart.store";
```

## Escribir desde un `<script>` de Astro

El atom se actualiza **fuera** del adaptador de cookies, para no acoplar el store al adaptador. El adaptador
devuelve el carrito, y el script publica su longitud:

```ts
//  -----  grabar en la cookie y socializar la cantidad  -----
const cart = CartCookiesClient.addItem({ productId, quantity, size });
itemsInCart.set(cart.length);

//  -----  lo mismo al quitar  -----
const updatedCart = CartCookiesClient.removeItem(productId, size);
itemsInCart.set(updatedCart.length);
```

`itemsInCart.get()` devuelve el valor actual si lo necesitás leer sin suscribirte.

## Leer en React

`src/components/cart/CartCounter.tsx`:

```tsx
const $itemsInCart = useStore(itemsInCart);

useEffect(() => {
    const cart = CartCookiesClient.getCart();
    itemsInCart.set(cart.length);
}, []);
```

- `useStore` suscribe el componente al atom; cada `.set()` re-renderiza.
- El `$` delante del nombre distingue el valor suscrito del atom importado (`itemsInCart`).
- El `useEffect` con `[]` se ejecuta **solo en el navegador**, al montar, e inicializa el contador desde la cookie.
  Sin él, al cambiar de página el badge vuelve a 0 hasta que alguien escribe de nuevo.

## La directiva `client:` no es opcional

`<CartCounter />` en un `.astro` se renderiza en el servidor y **nunca se hidrata**: `useEffect` no corre y
`useStore` no escucha. Por eso el navbar usa `<CartCounter client:load />`.

- `client:load`: hidrata en cuanto carga la página. Es lo que usa el contador porque debe verse de inmediato.
- `client:idle`: espera a que el navegador esté libre.
- `client:visible`: solo cuando entra en el viewport.

## Lo que Nanostores NO hace

- **No persiste entre cargas de página.** El atom vive en memoria del navegador; al recargar vuelve a 0. La cookie
  sigue siendo la fuente de verdad, y el `useEffect` reconstruye el valor. Se ve un parpadeo 0 → N que las View
  Transitions de la clase 15-12 evitan.
- **No reemplaza a la cookie.** La cookie viaja al servidor y permite el SSR del carrito; el atom solo sincroniza
  la UI ya cargada.
- **No hay que importarlo en el servidor.** El atom se usa en código de cliente.

## Referencias

- [Compartir estado entre islas — Astro](https://docs.astro.build/es/recipes/sharing-state-islands/)
- [Nanostores](https://github.com/nanostores/nanostores)
- [`@nanostores/react`](https://github.com/nanostores/react)
