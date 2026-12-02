## Development

Start the dev server in the background:

```
pnpm dev
```

`scripts/dev.mjs` launches Astro detached from the terminal, writes its output to `.astro/dev.log`, and returns once the server at `http://localhost:4321/` responds.

Manage the server with:

- `pnpm stop` — stops the background server.
- `tail -f .astro/dev.log` — follows the server log.

Astro 6.4.8 has no `astro dev --background`, `astro dev stop`, or `astro dev status` commands; `pnpm dev` and `pnpm stop` wrap them.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
