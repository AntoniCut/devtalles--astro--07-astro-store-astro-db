/*
    *  -------------------------------------------------------------  *
    *  -----  image-upload.ts  --  /src/utils/image-upload.ts  -----  *
    *  -------------------------------------------------------------  *
 */

import { createLogger } from "@antonydevtech/dev-logger";
import { v2 as cloudinary } from "cloudinary";


/** - `logger del adaptador de imágenes` */
const log = createLogger({
    scope: "ImageUpload",
});

//  -----  configurar el sdk con las llaves del servidor  -----
cloudinary.config({
    /** - `nombre de la nube` */
    cloud_name: import.meta.env.CLOUDINARY_CLOUD_NAME,

    /** - `llave pública de la cuenta` */
    api_key: import.meta.env.CLOUDINARY_API_KEY,

    /** - `secreto de la cuenta, solo vive en el servidor` */
    api_secret: import.meta.env.CLOUDINARY_API_SECRET,

    /** - `entregar siempre por https` */
    secure: true,
});

/**
 * ---------------------------------
 * -----  class `ImageUpload`  -----
 * ---------------------------------
 * `@class`
 *  - `adaptador de carga de imágenes: hoy Cloudinary, mañana el servicio que se elija`
 */
export class ImageUpload {
    /**
     * ----------------------------------
     * -----  `upload(file: File)`  -----
     * ----------------------------------
     * - Sube un archivo y devuelve la url segura de la imagen.
     */
    static async upload(file: File): Promise<string> {
        /** - `contenido binario del archivo` */
        const buffer = await file.arrayBuffer();

        /** - `imagen codificada en base64` */
        const base64Image = Buffer.from(buffer).toString("base64");

        /** - `subtipo del mime: image/png deja png` */
        const imageType = file.type.split("/")[1];

        /** - `data uri que acepta el sdk` */
        const dataUri = `data:image/${imageType};base64,${base64Image}`;

        /** - `respuesta de la carga en cloudinary` */
        const response = await cloudinary.uploader.upload(dataUri);

        //log  -----  ver todo lo que devuelve el servicio  -----
        log.debug("respuesta => ", response);
        //log  -----------------------------------------------

        //log  -----  registrar la url de la imagen subida  -----
        log.success("imagen subida => ", response.secure_url);
        //log  -----------------------------------------------

        //  -----  devolver la url segura de la imagen  -----
        return response.secure_url;
    }
}
