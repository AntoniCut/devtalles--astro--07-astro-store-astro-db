/*
    *  -------------------------------------------------  *
    *  -----  auth.config.ts  --  /auth.config.ts  -----  *
    *  -------------------------------------------------  *
 */

//  -----  cargar el proveedor de credenciales  -----
import Credentials from "@auth/core/providers/credentials";


//  -----  cargar el proveedor de google  -----
import Google from "@auth/core/providers/google";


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
        //  -----  ingresar con la cuenta de google  -----
        Google({
            clientId: import.meta.env.GOOGLE_CLIENT_ID,
            clientSecret: import.meta.env.GOOGLE_CLIENT_SECRET,
        }),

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
        //  -----  alta automática del usuario que entra con google  -----
        signIn: async ({ user, account, profile }) => {

            //  -----  dejar pasar los proveedores que no son google  -----
            if (account?.provider !== "google") return true;

            //  -----  rechazar el correo que google no marca como verificado  -----
            if (profile?.email_verified !== true) {
                //  -----  avisar del correo sin verificar  -----
                console.error("Google signIn: unverified email");

                //  -----  negar el acceso  -----
                return false;
            }

            /** - `correo verificado por google` */
            const email = user.email;

            //  -----  si no hay correo, no hay cuenta que asociar  -----
            if (!email) return false;

            /** - `usuario de la base con ese correo` */
            const [existing] = await db
                .select()
                .from(User)
                .where(eq(User.email, email));

            //  -----  si ya está dado de alta, dejarlo pasar  -----
            if (existing) return true;

            //  -----  intentar el alta del usuario nuevo  -----
            try {

                //  -----  crear el usuario con el rol de usuario  -----
                await db.insert(User).values({
                    id: crypto.randomUUID(),
                    name: user.name ?? email,
                    email,
                    password: bcrypt.hashSync(crypto.randomUUID()),
                    role: "user",
                });
            }

            catch (error) {

                //  -----  si el alta falla, revisar si fue una carrera  -----
                //  -----  avisar del fallo de alta  -----
                console.error("Google signIn: user insert failed", error);

                /** - `usuario que pudo crear la petición concurrente` */
                const [created] = await db
                    .select()
                    .from(User)
                    .where(eq(User.email, email));

                //  -----  dejar pasar solo si el usuario ya existe  -----
                return !!created;
            }

            //  -----  dejar pasar con la cuenta recién creada  -----
            return true;

        },

        //  -----  guardar el usuario y su rol en el token  -----
        jwt: async ({ token, user }) => {

            //  -----  si acaba de autenticarse, copiar el usuario al token  -----
            if (user) {
                //  -----  dejar el usuario dentro del token  -----
                token.user = user;
            }

            /** - `usuario guardado en el token` */
            const tokenUser = token.user as AdapterUser | undefined;

            //  -----  si el token todavía no tiene correo, devolverlo  -----
            if (!tokenUser?.email) return token;

            /** - `usuario de la base con el rol de la tienda` */
            const [dbUser] = await db
                .select()
                .from(User)
                .where(eq(User.email, tokenUser.email));

            //  -----  si no está en la base, no darle ningún rol  -----
            if (!dbUser) {
                //  -----  quitar el rol de un token viejo  -----
                token.user = { ...tokenUser, role: undefined };

                //  -----  devolver el token sin permisos  -----
                return token;
            }

            //  -----  fusionar el id y el rol de la base en el token  -----
            token.user = { ...tokenUser, id: dbUser.id, role: dbUser.role };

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
