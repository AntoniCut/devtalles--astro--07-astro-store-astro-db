/*
    *  -----------------------------------------  *
    *  -----  env.d.ts  --  /src/env.d.ts  -----  *
    *  -----------------------------------------  *
 */

/// <reference path="../.astro/types.d.ts" />
/// <reference path="../.astro/db-types.d.ts" />
/// <reference path="../.astro/actions.d.ts" />
/// <reference types="astro/client" />

//  -----  tipos publicados por el logger de desarrollo  -----
/// <reference path="../node_modules/@antonydevtech/dev-logger/types/dev-logger-package.d.ts" />

//  -----  css de swiper en frontmatter de astro  -----
declare module "swiper/css";
declare module "swiper/css/navigation";
declare module "swiper/css/pagination";



/**
 * ----------------------------------
 * -----  interface  -  `User`  -----
 * ----------------------------------
 * - `usuario publicado en locals`
 */
interface User {

    /** - `nombre visible` */
    name: string;

    /** - `correo de la cuenta` */
    email: string;
}



/**
 * -------------------------------------------
 * -----  interface  -  `ImportMetaEnv`  -----
 * -------------------------------------------
 * - `variables de entorno del servidor`
 */
interface ImportMetaEnv {

    /** - `id de cliente de google` */
    readonly GOOGLE_CLIENT_ID: string;

    /** - `secreto de cliente de google` */
    readonly GOOGLE_CLIENT_SECRET: string;
}



declare namespace App {



    /**
     * ------------------------------------
     * -----  interface  -  `Locals`  -----
     * ------------------------------------
     * - `estado de la sesión en cada request`
     */
    interface Locals {

        /** - `true cuando hay sesión` */
        isLoggedIn: boolean;

        /** - `true cuando el rol es admin` */
        isAdmin: boolean;

        /** - `usuario de la sesión, o null` */
        user: User | null;
    }



}
