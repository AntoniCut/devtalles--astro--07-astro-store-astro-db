/*
    *  ------------------------------------------  *
    *  -----  config.ts  --  /db/config.ts  -----  *
    *  ------------------------------------------  *
 */

import { column, defineDb, defineTable } from "astro:db";


/**
 * -----------------------
 * -----  `Role {}`  -----
 * -----------------------
 * - Tabla de roles de la tienda.
 */
const Role = defineTable({
    columns: {
        /** - `identificador del rol` */
        id: column.text({
            primaryKey: true,
        }),

        /** - `nombre visible del rol` */
        name: column.text(),
    },
});

/**
 * -----------------------
 * -----  `User {}`  -----
 * -----------------------
 * - Tabla de usuarios de la tienda.
 */
const User = defineTable({
    columns: {
        /** - `identificador del usuario` */
        id: column.text({
            primaryKey: true,
            unique: true,
        }),

        /** - `nombre del usuario` */
        name: column.text(),

        /** - `correo único` */
        email: column.text({
            unique: true,
        }),

        /** - `contraseña hasheada` */
        password: column.text(),

        /** - `fecha de alta` */
        createdAt: column.date({
            default: new Date(),
        }),

        /** - `rol, apunta a Role.id` */
        role: column.text({
            references: () => Role.columns.id,
        }),
    },
});

//  -----  exportar las tablas de la base  -----
export default defineDb({
    tables: {
        User,
        Role,
    },
});
