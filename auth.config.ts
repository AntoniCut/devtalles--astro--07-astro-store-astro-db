/*
    *  -------------------------------------------------  *
    *  -----  auth.config.ts  --  /auth.config.ts  -----  *
    *  -------------------------------------------------  *
 */

//  -----  cargar el proveedor de credenciales  -----
import Credentials from "@auth/core/providers/credentials";


//  -----  cargar la configuración de auth.js  -----
import { defineConfig } from "auth-astro";


//  -----  cargar la base y la tabla de usuarios  -----
import { db, eq, User } from "astro:db";


//  -----  cargar la comparación del hash  -----
import bcrypt from "bcryptjs";


//  -----  cargar el usuario del adaptador para el tipado de la sesión  -----
import type { AdapterUser } from "@auth/core/adapters";


// import GitHub from "@auth/core/providers/github";

//  -----  exportar la configuración de auth.js  -----
export default defineConfig({

    providers: [
        // TODO: incorporar proveedores de terceros
        // GitHub({
        //     clientId: import.meta.env.GITHUB_CLIENT_ID,
        //     clientSecret: import.meta.env.GITHUB_CLIENT_SECRET,
        // }),

        //  -----  ingresar con el correo y la contraseña propios  -----
        Credentials({
            credentials: {
                /** - `correo del formulario de auth.js` */
                email: { label: "Correo", type: "email" },

                /** - `contraseña del formulario de auth.js` */
                password: { label: "Contraseña", type: "password" },
            },

            //  -----  confirmar el usuario y armar la sesión  -----
            authorize: async ({ email, password }) => {

                /** - `correo recibido como texto` */
                const emailAddress = `${email}`;

                /** - `contraseña recibida como texto` */
                const plainPassword = `${password}`;

                /** - `usuario encontrado por el correo` */
                const [user] = await db
                    .select()
                    .from(User)
                    .where(eq(User.email, emailAddress));

                //  -----  si no existe, cortar  -----
                if (!user) {
                    //  -----  avisar que el usuario no está  -----
                    throw new Error("User not found");
                }

                /** - `si la contraseña coincide con el hash` */
                const passwordMatches = bcrypt.compareSync(
                    plainPassword,
                    user.password,
                );

                //  -----  si la contraseña no coincide, cortar  -----
                if (!passwordMatches) {
                    //  -----  avisar que la contraseña no coincide  -----
                    throw new Error("Invalid password");
                }

                /** - `usuario sin la contraseña, para la sesión` */
                const { password: _password, ...rest } = user;

                //  -----  ver el usuario que entra en la sesión  -----
                console.log({ rest });

                //  -----  devolver el usuario sin la contraseña  -----
                return rest;

            },
        }),
    ],

    callbacks: {
        //  -----  guardar el usuario en el token  -----
        jwt: ({ token, user }) => {

            //  -----  si acaba de autenticarse, copiar el usuario al token  -----
            if (user) {
                //  -----  dejar el usuario dentro del token  -----
                token.user = user;
            }

            //  -----  devolver el token  -----
            return token;

        },

        //  -----  copiar el usuario del token a la sesión  -----
        session: ({ session, token }) => {

            //  -----  publicar el usuario guardado en el token  -----
            session.user = token.user as AdapterUser;

            //  -----  ver el usuario de la sesión  -----
            console.log({ SessionUser: session.user });

            //  -----  devolver la sesión  -----
            return session;

        },
    },

});
