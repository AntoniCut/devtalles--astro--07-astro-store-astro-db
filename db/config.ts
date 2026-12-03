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

/**
 * --------------------------
 * -----  `Product {}`  -----
 * --------------------------
 * - Catálogo de productos de la tienda.
 */
const Product = defineTable({
    columns: {
        /** - `identificador del producto` */
        id: column.text({
            primaryKey: true,
        }),

        /** - `descripción del producto` */
        description: column.text(),

        /** - `género: men, women, kid, unisex` */
        gender: column.text(),

        /** - `precio en dólares` */
        price: column.number(),

        /** - `tallas separadas por coma` */
        sizes: column.text(),

        /** - `slug único para la URL` */
        slug: column.text({
            unique: true,
        }),

        /** - `unidades en inventario` */
        stock: column.number(),

        /** - `etiquetas separadas por coma` */
        tags: column.text(),

        /** - `nombre del producto` */
        title: column.text(),

        /** - `tipo: shirts, pants, hoodies, hats` */
        type: column.text(),

        /** - `usuario creador, apunta a User.id` */
        user: column.text({
            references: () => User.columns.id,
        }),
    },
});



/**
 * -------------------------------
 * -----  `ProductImage {}`  -----
 * -------------------------------
 * - Imágenes asociadas a cada producto.
 */
const ProductImage = defineTable({
    columns: {
        /** - `identificador de la imagen` */
        id: column.text({
            primaryKey: true,
        }),

        /** - `producto al que pertenece, apunta a Product.id` */
        productId: column.text({
            references: () => Product.columns.id,
        }),

        /** - `nombre de archivo o URL de la imagen` */
        image: column.text(),
    },
});

//  -----  exportar las tablas de la base  -----
export default defineDb({
    tables: {
        User,
        Role,
        Product,
        ProductImage,
    },
});
