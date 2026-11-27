/*
    *  -----------------------------------------------------  *
    *  -----  astro.config.mjs  --  /astro.config.mjs  -----  *
    *  -----------------------------------------------------  *
 */

// @ts-check

import db from "@astrojs/db";
import netlify from "@astrojs/netlify";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";


//  -----  exportar la configuración de astro  -----
export default defineConfig({
    output: "server",

    adapter: netlify(),

    integrations: [db()],

    vite: {
        plugins: [tailwindcss()],
    },
});
