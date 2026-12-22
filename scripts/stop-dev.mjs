/*
    *  -----------------------------------------------------  *
    *  -----  stop-dev.mjs  --  /scripts/stop-dev.mjs  -----  *
    *  -----------------------------------------------------  *
 */

import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";


/** - `raíz del proyecto` */
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");



/**
 * ---------------------------------------
 * -----  `isAstroDevCommand(line)`  -----
 * ---------------------------------------
 * - `true si la línea de procesos arranca el servidor de este proyecto`
 * @param {string} line - Línea `pid args` del listado de procesos.
 * @return {boolean} - `true` si es un `astro dev` del proyecto.
 */
const isAstroDevCommand = (line) => {

    /** - `línea sin la ruta del proyecto` */
    const command = line.replaceAll(projectRoot, "");

    //  -----  exigir el binario de astro seguido del comando dev  -----
    return /\bastro(?:\.m?js)?\s+dev(?:\s|$)/.test(command);

};



/**
 * -----------------------------
 * -----  `listDevPids()`  -----
 * -----------------------------
 * - `procesos de astro dev de este proyecto`
 */
const listDevPids = () => {

    /** - `listado de procesos` */
    const listing = execFileSync("ps", ["-eo", "pid=,args="], {
        encoding: "utf8",
    });

    //  -----  devolver los pid de astro dev de este proyecto  -----
    return listing
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.includes(projectRoot) && isAstroDevCommand(line))
        .map((line) => Number(line.split(/\s+/, 1)[0]))
        .filter((pid) => Number.isInteger(pid) && pid > 0);

};



/** - `procesos de desarrollo a detener` */
const devPids = listDevPids();

//  -----  si no hay servidor, avisar y salir  -----
if (devPids.length === 0) {
    //  -----  avisar que no había servidor  -----
    console.log("No Astro dev server is running for this project.");

    //  -----  salir  -----
    process.exit(0);
}

//  -----  terminar cada servidor de desarrollo  -----
for (const pid of devPids) {
    //  -----  intentar cerrar el proceso  -----
    try {

        //  -----  enviar la señal de cierre  -----
        process.kill(pid, "SIGTERM");

        //  -----  confirmar el cierre  -----
        console.log(`Stopped Astro dev process ${pid}.`);
    }

    catch {

        //  -----  si el proceso ya no existe, seguir  -----
        //  -----  avisar que ese proceso ya no estaba  -----
        console.log(`Astro dev process ${pid} was already gone.`);
    }
}
