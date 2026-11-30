/*
    *  -------------------------------------------------  *
    *  -----  auth.config.ts  --  /auth.config.ts  -----  *
    *  -------------------------------------------------  *
 */

//  -----  cargar la configuración de auth.js  -----
import { defineConfig } from "auth-astro";


// import GitHub from "@auth/core/providers/github";

//  -----  exportar la configuración mínima de auth.js  -----
export default defineConfig({
    providers: [
        // TODO: incorporar proveedores de terceros
        // GitHub({
        //     clientId: import.meta.env.GITHUB_CLIENT_ID,
        //     clientSecret: import.meta.env.GITHUB_CLIENT_SECRET,
        // }),
    ],
});
