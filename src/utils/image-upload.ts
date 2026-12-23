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

    /**
     * ------------------------------------
     * -----  `delete(image: string)`  -----
     * ------------------------------------
     * - Elimina una imagen de Cloudinary a partir de su url segura.
     */
    static async delete(image: string): Promise<boolean> {
        /** - `nombre del archivo con extensión, último segmento de la url` */
        const imageName = image.split("/").pop() ?? "";

        /** - `public_id de cloudinary, sin la extensión` */
        const imageId = imageName.split(".")[0];

        //  -----  intentar borrar el asset en cloudinary  -----
        try {

            /** - `respuesta del destroy de cloudinary` */
            const resp = await cloudinary.uploader.destroy(imageId);

            //log  -----  ver el resultado de la eliminación  -----
            log.debug("imagen eliminada => ", resp);
            //log  ---------------------------------------------

            //  -----  indicar que la eliminación fue correcta  -----
            return true;
        }

        catch (error) {

            //  -----  si falló la eliminación, avisar y devolver false  -----
            //  -----  si cloudinary falla, avisar y devolver false  -----
            //log  -----  registrar el error de la eliminación  -----
            log.error("error al eliminar imagen => ", error);
            //log  -----------------------------------------------

            //  -----  indicar que no se eliminó  -----
            return false;
        }
    }
}
