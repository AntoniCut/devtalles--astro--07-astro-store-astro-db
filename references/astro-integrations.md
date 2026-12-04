# Integraciones en Astro

Una integración es código que se registra en `integrations` de `astro.config.mjs` y participa del build: compila otro lenguaje, hidrata UI, conecta la base o la sesión. En este proyecto, `@astrojs/react` permite pintar el catálogo con componentes `.tsx`.

## Camino corto

1. Instalar el paquete: `pnpm add @astrojs/react react react-dom` y, en desarrollo, `@types/react` y `@types/react-dom`.
2. Importar la función por defecto en `astro.config.mjs`.
3. Llamarla dentro de `integrations`, junto a las que ya están.
4. Si el framework lo pide, ajustar `tsconfig.json`. React necesita `"jsx": "react-jsx"` y `"jsxImportSource": "react"`.
5. Importar el componente `.tsx` desde un `.astro` y pasarle props serializables.

`pnpm astro add react` hace los pasos 1 a 4 con preguntas en la terminal. Acá se cableó a mano para no reescribir los comentarios de `astro.config.mjs`.

## En este proyecto

| Pieza | Dónde entra | Para qué |
| --- | --- | --- |
| `@astrojs/db` | `integrations: [db(), …]` | Esquema, seed y `astro:db` |
| `auth-astro` | `integrations: […, auth(), …]` | Sesión de Auth.js |
| `@astrojs/react` 5.0.7 | `integrations: […, react()]` | Compilar y, si hace falta, hidratar `.tsx` |
| `@tailwindcss/vite` | `vite.plugins` | Estilos. No es una integración de Astro |

`@astrojs/react` 7 va con Astro 7. En este Astro 6.4.8, la 7 mete `@vitejs/plugin-react` 6 y el cliente de Vite responde `Missing field moduleType` en CSS y scripts. Por eso el proyecto queda en 5.0.7.

El catálogo vive en `src/pages/index.astro`: la action `getProductsByPage` corre en el servidor y el resultado entra como prop a `ProductList`.

```astro
---
import { ProductList } from "@/src/components/products/ProductList";
---

<ProductList client:visible products={products} />
```

`ProductList` y `ProductCard` están en `src/components/products/`. La imagen sale de `public/images/products/` y el enlace apunta a `/products/<slug>` (la ficha todavía no existe). Al pasar el mouse, la tarjeta muestra la segunda imagen.

## Hidratar o no

Sin directiva `client:*`, Astro renderiza el componente en el servidor y manda solo HTML. El runtime de React no viaja al navegador. El listado usa `client:visible` porque el cambio de imagen vive en el estado de React y, sin hidratar, el mouse no haría nada.

La directiva se pone en el `.astro` que importa el componente, no dentro del `.tsx`.

| Directiva | Cuándo |
| --- | --- |
| `client:load` | Tiene que ser interactivo en cuanto carga la página |
| `client:idle` | Puede esperar a que el hilo principal esté libre |
| `client:visible` | Solo si el usuario llega a verlo (el curso lo usa cuando la tarjeta cambia de imagen al pasar el mouse) |
| `client:media` | Solo bajo una media query |
| `client:only="react"` | No hay HTML de servidor; se pinta solo en el cliente |

Las props que cruzan hacia una isla tienen que ser serializables: objetos, arrays, strings y números. Nada de funciones ni clases.

## Más de un framework JSX

Con un solo framework (este caso) no hace falta `include`. Si más adelante entran Preact o Solid, cada integración delimita sus archivos:

```js
react({ include: ["**/react/*"] })
```

## Checklist

- [ ] El paquete está en `package.json` y la llamada está en `integrations`.
- [ ] `tsconfig.json` tiene `jsx` y `jsxImportSource` si el componente es React.
- [ ] El `.tsx` se importa desde un `.astro` con alias `@/`.
- [ ] Hay `client:*` solo cuando el componente necesita JavaScript en el navegador.

## Referencias

- [Usar integraciones](https://docs.astro.build/en/guides/integrations/)
- [Integración de React](https://docs.astro.build/en/guides/integrations-guide/react/)
- [Componentes de framework e hidratación](https://docs.astro.build/en/guides/framework-components/)
