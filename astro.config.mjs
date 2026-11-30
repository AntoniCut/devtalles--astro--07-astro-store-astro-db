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


//  -----  integración de auth.js  -----
import auth from "auth-astro";


//  -----  exportar la configuración de astro  -----
export default defineConfig({

    output: "server",

    adapter: netlify(),

    integrations: [db(), auth()],

    vite: {
        plugins: [tailwindcss()],
    },

});
