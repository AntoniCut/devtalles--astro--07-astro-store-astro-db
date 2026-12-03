/*
    *  ---------------------------------------  *
    *  -----  auth.d.ts  --  /auth.d.ts  -----  *
    *  ---------------------------------------  *
 */

import type { DefaultUser, DefaultSession } from "@auth/core/types";


declare module "@auth/core/types" {



    /**
     * ----------------------------------
     * -----  interface  -  `User`  -----
     * ----------------------------------
     * - `usuario de auth.js con el rol de la tienda`
     */
    interface User extends DefaultUser {

        /** - `rol de la cuenta, admin o user` */
        role?: string;
    }



/**
     * -------------------------------------
     * -----  interface  -  `Session`  -----
     * -------------------------------------
     * - `sesión con el usuario de la tienda`
     */
    interface Session extends DefaultSession {

        /** - `usuario con el rol` */
        user: User;
    }



}
