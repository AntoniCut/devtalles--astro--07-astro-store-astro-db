/*
    *  --------------------------------------  *
    *  -----  seed.ts  --  /db/seed.ts  -----  *
    *  --------------------------------------  *
 */

import { db, Product, ProductImage, Role, User } from "astro:db";
import bcrypt from "bcryptjs";
import { v4 as UUID } from "uuid";
import { seedProducts } from "./seed-data";


/** - `roles de administrador y de usuario` */
const roles = [
    {
        id: "admin",
        name: "Administrador",
    },
    {
        id: "user",
        name: "Usuario de sistema",
    },
];

/**
 * --------------------------
 * -----  `johnDoe {}`  -----
 * --------------------------
 * - Usuario administrador de prueba.
 */
const johnDoe = {
    id: "ABC-123-JOHN", //UUID(),
    name: "John Doe",
    email: "john.doe@google.com",
    password: bcrypt.hashSync("123456"),
    role: "admin",
};

/**
 * --------------------------
 * -----  `janeDoe {}`  -----
 * --------------------------
 * - Usuario común de prueba.
 */
const janeDoe = {
    id: "ABC-123-JANE", //UUID(),
    name: "Jane Doe",
    email: "jane.doe@google.com",
    password: bcrypt.hashSync("123456"),
    role: "user",
};



/**
 * -----------------------
 * -----  `seed()`  -----
 * -----------------------
 * `@async`
 * - Inserta roles, usuarios y catálogo (Product + ProductImage en batch).
 */
const seed = async (): Promise<void> => {

    //*  -----  guardar los roles  -----
    await db.insert(Role).values(roles);

    //*  -----  guardar los usuarios  -----
    await db.insert(User).values([johnDoe, janeDoe]);

    //*  -----  Query para insertar productos y sus imágenes  -----

    /** - `un insert encolado; el arreglo empieza vacío y db.batch exige al menos un ítem` */
    type SeedBatchQuery = Parameters<typeof db.batch>[0][number];

    /** - `inserciones en lote antes de ejecutar db.batch` */
    const queries: SeedBatchQuery[] = [];

    //  -----  armar insert de producto e imágenes por cada ítem del seed  -----
    seedProducts.forEach((p) => {

        /** - `fila Product alineada al esquema (sizes/tags como texto)` */
        const product = {
            id: UUID(),
            description: p.description,
            gender: p.gender,
            price: p.price,
            sizes: p.sizes.join(","),
            slug: p.slug,
            stock: p.stock,
            tags: p.tags.join(","),
            title: p.title,
            type: p.type,
            user: johnDoe.id,
        };

        //  -----  encolar insert del producto  -----
        queries.push(db.insert(Product).values(product));

        //  -----  encolar un insert por imagen del producto  -----
        p.images.forEach((img) => {

            /** - `fila ProductImage enlazada al producto creado arriba` */
            const image = {
                id: UUID(),
                image: img,
                productId: product.id,
            };

            //  -----  añadir insert de imagen al batch  -----
            queries.push(db.insert(ProductImage).values(image));

        });

    });

    //  -----  omitir batch si no hay productos en el material  -----
    if (queries.length === 0) {
        return;
    }

    //  -----  ejecutar todas las inserciones en una transacción por lote  -----
    await db.batch([queries[0], ...queries.slice(1)]);

};

export default seed;
