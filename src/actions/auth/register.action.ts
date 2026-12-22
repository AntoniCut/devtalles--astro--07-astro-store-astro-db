/*
    *  --------------------------------------------------------------------------  *
    *  -----  register.action.ts  --  /src/actions/auth/register.action.ts  -----  *
    *  --------------------------------------------------------------------------  *
 */

import type { AstroCookies } from "astro";


//  -----  cargar la definición de acciones y el error de acción  -----
import { ActionError, defineAction } from "astro:actions";
import { z } from "astro/zod";


//  -----  cargar la base y la tabla de usuarios  -----
import { db, eq, User } from "astro:db";


//  -----  cargar el hash de contraseñas  -----
import bcrypt from "bcryptjs";


/**
 * -------------------------------
 * -----  `registerUser {}`  -----
 * -------------------------------
 * - Registra un usuario nuevo en Astro DB.
 */
export const registerUser = defineAction({

    accept: "form",

    //  -----  validar nombre, correo y contraseña  -----
    input: z.object({
        /** - `nombre del formulario` */
        name: z
            .string({ message: "El nombre es obligatorio" })
            .min(2, { message: "El nombre debe tener al menos 2 caracteres" }),

        /** - `correo del formulario` */
        email: z.email({ message: "Ingresá un correo electrónico válido" }),

        /** - `contraseña del formulario` */
        password: z.string({ message: "La contraseña es obligatoria" }).min(6, {
            message: "La contraseña debe tener al menos 6 caracteres",
        }),

        /** - `true si marcó recordarme` */
        remember_me: z.boolean().optional(),
    }),

    //  -----  crear el usuario y guardar la cookie del correo  -----
    handler: async (input, context) => {

        //  -----  desestructuración de los datos del formulario  -----
        const { email, password, name, remember_me } = input;

        //  -----  desestructuración de los datos del contexto  -----
        const { cookies } = context;

        /** - `usuario existente con ese correo` */
        const [existing] = await db
            .select()
            .from(User)
            .where(eq(User.email, email));

        //  -----  si el correo ya está registrado, cortar  -----
        if (existing) {
            //  -----  avisar que el correo ya está en uso  -----
            throw new ActionError({
                code: "CONFLICT",
                message: "Correo electronico ya esta en uso",
            });
        }

        /** - `identificador único del usuario` */
        const id = crypto.randomUUID();

        /** - `contraseña hasheada antes de guardarla` */
        const hashedPassword = await bcrypt.hash(password, 10);

        //  -----  intentar guardar el usuario nuevo  -----
        try {

            //  -----  insertar el usuario con el rol de sistema  -----
            await db.insert(User).values({
                id,
                name,
                email,
                password: hashedPassword,
                createdAt: new Date(),
                role: "user",
            });
        }

        catch {

            //  -----  si falló la inserción, buscar si otra petición ya creó ese correo  -----
            //  -----  buscar si otra petición ya creó ese correo  -----
            try {

                /** - `usuario creado por una petición concurrente` */
                const [created] = await db
                    .select()
                    .from(User)
                    .where(eq(User.email, email));

                //  -----  si el correo ya existe, avisar  -----
                if (created) {
                    //  -----  informar que el correo ya está en uso  -----
                    throw new ActionError({
                        code: "CONFLICT",
                        message: "Correo electronico ya esta en uso",
                    });
                }
            }

            catch (error) {

                //  -----  si falló la lectura, avisar  -----
                //  -----  si la lectura también falla, seguir con el error genérico  -----
                //  -----  dejar pasar el conflicto ya detectado  -----
                if (error instanceof ActionError) {
                    //  -----  relanzar el conflicto  -----
                    throw error;
                }
            }

            //  -----  si falló otra cosa, no filtrar el detalle interno  -----
            throw new ActionError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Error al crear el usuario. Algo salió mal.",
            });
        }

        //  -----  guardar o borrar la cookie del correo  -----
        handleCookies({ email, remember_me }, cookies);

        //  -----  devolver solo datos serializables (POJO)  -----
        return {
            ok: true,
            message: "Usuario creado",
            id,
            email,
            name,
        };

    },

});



/**
 * ---------------------------------------------
 * -----  `handleCookies(input, cookies)`  -----
 * ---------------------------------------------
 * - Guarda o borra la cookie del correo según "recuérdame".
 */
const handleCookies = (
    input: {
        /** - `correo del usuario registrado` */
        email: string;

        /** - `true si marcó recordarme` */
        remember_me?: boolean;
    },
    cookies: AstroCookies,
): void => {

    //  -----  desestructuración de la entrada  -----
    const { email, remember_me } = input;

    /** - `milisegundos que tiene un año` */
    const msPerYear = 1000 * 60 * 60 * 24 * 365;

    //  -----  si marcó recordar, guardar el correo en una cookie  -----
    if (remember_me) {
        //  -----  guardar la cookie por un año  -----
        cookies.set("email", email, {
            expires: new Date(Date.now() + msPerYear),
            path: "/",
        });
    }
    //  -----  si no lo marcó, eliminar la cookie del correo  -----
    else {
        //  -----  borrar la cookie existente  -----
        cookies.delete("email", {
            path: "/",
        });
    }

};
