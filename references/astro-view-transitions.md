# View Transitions: persistencia y eventos en Astro 6

## Qué se activa

`Layout.astro` monta el router de transiciones en el `<head>`:

```astro
import { ClientRouter } from "astro:transitions";

<head>
    <ClientRouter />
</head>
```

En Astro 6 el componente se llama **`ClientRouter`**; en el curso aparece como `ViewTransitions`, que es el nombre
anterior. Activa la navegación del lado del cliente: los enlaces internos no recargan la página, Astro pide el HTML
al servidor y hace un *swap* del contenido con una animación.

## Lo que cambia (y rompe) al activarlo

| Antes | Con `ClientRouter` |
| --- | --- |
| Cada enlace recarga la página | Navegación cliente, sin recarga |
| Cada `<script>` se ejecuta en cada página | El módulo se evalúa **una vez**; hay que escuchar `astro:page-load` |
| Las islas se montan de cero en cada página | Las islas persisten o se re-hidratan según el caso |
| El HTML del servidor y el cliente coinciden | El estado del módulo sobrevive y puede **no** coincidir con el HTML nuevo |

Ese último punto es el origen del error clásico:

> **Hydration failed because the server rendered HTML didn't match the client.**

Pasa cuando un island renderiza en el servidor con una verdad (por ejemplo `itemsInCart = 0`, sin badge) y al
hidratar el módulo ya tiene otra (`itemsInCart = 2`, con badge). React compara, no coincide, y regenera el árbol.

## Las dos soluciones, y por qué conviven

### 1. `transition:persist` — el island sobrevive a la navegación

```astro
<CartCounter client:load transition:persist initialCount={initialCartCount} />
```

- Astro marca el island con `data-astro-transition-persist="astro-xxxx-1"` y **no** lo desmonta al navegar.
- Al conservarse el DOM del cliente, el HTML del servidor de la página nueva se descarta para ese island: no hay
  comparación, no hay error, y no hay parpadeo.
- Solo aplica a navegación cliente.

### 2. Verdad inicial desde el servidor — protege la recarga completa

```astro
---
//  -----  el servidor conoce la cookie en cada request  -----
const cartCookie = Astro.cookies.get("cart")?.json();
const initialCartCount = Array.isArray(cartCookie) ? cartCookie.length : 0;
---
```

y en el componente se usa hasta que la hidratación termina:

```tsx
const [hydrated, setHydrated] = useState(false);

useEffect(() => {
    itemsInCart.set(CartCookiesClient.getCart().length);
    setHydrated(true);
}, []);

/** - `la del servidor hasta hidratar, luego la del átomo` */
const count = hydrated ? $itemsInCart : initialCount;
```

- En una **recarga completa** de `/cart` no hay persistencia posible: el HTML sale del servidor y debe nacer con el
  número correcto, o el badge parpadea de 0 a N.
- Como SSR y primer render del cliente usan el mismo valor, la hidratación coincide aunque el island se
  re-hidrate.

`transition:persist` resuelve la navegación; el valor inicial resuelve la carga y la recarga. Ninguno reemplaza al
otro.

## Navegar desde JavaScript

Con el router activo, `window.location.href` y `location.reload()` provocan una recarga completa y **pierden la
transición** (se nota como un parpadeo). En su lugar:

```ts
import { navigate } from "astro:transitions/client";

//  -----  navegar con transición  -----
navigate(`${import.meta.env.PUBLIC_URL}/cart`);

//  -----  esperar a que la página nueva esté montada  -----
await navigate("/cart");
```

- `navigate()` hace una navegación cliente igual que un `<a>` interno.
- `await` sirve cuando lo siguiente depende del DOM nuevo; el curso lo pide en el borrado del carrito para que los
  totales no queden desfasados.

## Eventos

- **`astro:page-load`** — se dispara en la carga inicial **y** después de cada navegación. Todos los scripts de
  este proyecto lo escuchan en lugar de `DOMContentLoaded`; sin eso, la segunda página se queda sin listeners.
- **`astro:after-swap`** — justo después de reemplazar el DOM, antes de que corran los scripts.
- **`astro:before-swap`** — antes del swap, con acceso a los documentos viejo y nuevo.
- **`astro:before-preparation`** — al empezar la navegación, todavía cancelable.

## Trampas

- **El CSS que un paquete inyecta en runtime muere en el swap.** `sweetalert2` (bundle `all`) crea una etiqueta
  `<style>` la primera vez que se usa; con transiciones esa etiqueta desaparece al navegar y el módulo ya no la
  vuelve a inyectar, así que la siguiente alerta sale **sin estilos** (el diálogo aparece en una esquina, sin fondo).
  Se resuelve importando el CSS por el pipeline de Astro en el layout:
  `import "sweetalert2/dist/sweetalert2.min.css";`. Lo mismo aplica a cualquier librería que se auto-inyecte estilos.
- **`transition:persist` congela el island.** Si el estado cambia fuera de él (otra pestaña, otro script que no
  publica en el átomo), el island no se entera hasta recargar. Con Nanostores alcanza con publicar en el átomo; si
  no, hay que releer la cookie en `astro:page-load` o escuchar `storage`.
- **El persist necesita el mismo island en ambas páginas.** Si desaparece en una, se destruye y vuelve a hidratar.
- **Un `<script>` con imports se evalúa una sola vez.** Registrar el listener a nivel de módulo es correcto; hacerlo
  dentro de un `astro:page-load` duplica los listeners en cada navegación.
- **Los comentarios HTML viajan al navegador; los de JS no.** Con transiciones el DOM se reemplaza a menudo, y cada
  comentario de más se paga en cada swap.
- **`ViewTransitions` y `ClientRouter` son lo mismo**, pero solo el segundo existe en Astro 6.

## En este proyecto

| Archivo | Papel |
| --- | --- |
| `src/layouts/Layout.astro` | monta `<ClientRouter />` |
| `src/components/shared/Navbar.astro` | `<CartCounter client:load transition:persist initialCount={…} />` |
| `src/pages/products/[...slug].astro` | `navigate()` al agregar al carrito |
| `src/pages/cart/index.astro` | `await navigate("/cart")` al remover |
| `src/components/products/ProductSlideshow*.astro` | listeners en `astro:page-load` para el carrusel |

## Referencias

- [View Transitions — Astro](https://docs.astro.build/en/guides/view-transitions/)
- [`ClientRouter`](https://docs.astro.build/en/guides/view-transitions/#clientrouter)
- [Persistencia de estado](https://docs.astro.build/en/guides/view-transitions/#state-preservation)
