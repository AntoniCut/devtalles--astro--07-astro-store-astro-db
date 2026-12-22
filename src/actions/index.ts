/*
    *  -------------------------------------------------  *
    *  -----  index.ts  --  /src/actions/index.ts  -----  *
    *  -------------------------------------------------  *
 */

import { loginUser } from "@/src/actions/auth/login.action";
import { logout } from "@/src/actions/auth/logout.action";
import { registerUser } from "@/src/actions/auth/register.action";
import { loadProductsFromCart } from "@/src/actions/cart/load-products-from-cart.action";
import { createUpdateProduct } from "@/src/actions/products/create-update-product.action";
import { deleteProductImage } from "@/src/actions/products/delete-product-image.action";
import { getProductBySlug } from "@/src/actions/products/get-product-by-slug.action";
import { getProductsByPage } from "@/src/actions/products/get-products-by-page.action";


/**
 * ---------------------------
 * -----  `server = {}`  -----
 * ---------------------------
 * - Acciones de autenticación registradas en el servidor.
 */
export const server = {
    //  -----  Auth  -----
    loginUser,
    logout,
    registerUser,

    //  -----  Products  -----
    getProductsByPage,
    getProductBySlug,
    createUpdateProduct,
    deleteProductImage,

    //  -----  Cart  -----
    loadProductsFromCart,
};
