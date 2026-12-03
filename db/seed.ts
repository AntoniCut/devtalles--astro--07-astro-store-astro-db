/*
    *  --------------------------------------  *
    *  -----  seed.ts  --  /db/seed.ts  -----  *
    *  --------------------------------------  *
 */

import { db, Role, User, Product, ProductImage } from "astro:db";
import bcrypt from "bcryptjs";
import { v4 as UUID } from "uuid";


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
    id: UUID(),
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
    id: UUID(),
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
 * - Inserta los roles y los dos usuarios de prueba.
 * - Product y ProductImage se poblan en la clase 14-05 (db.batch).
 */
const seed = async (): Promise<void> => {

    //  -----  guardar los roles  -----
    await db.insert(Role).values(roles);

    //  -----  guardar los usuarios  -----
    await db.insert(User).values([johnDoe, janeDoe]);

    //  -----  guardar los productos  -----
    //await db.insert(Product).values(Product);

    //  -----  guardar las imágenes de los productos  -----
    //await db.insert(ProductImage).values(seedProductImages);

};

export default seed;
