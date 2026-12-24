/*
    *  -------------------------------------------  *
    *  -----  dev.mjs  --  /scripts/dev.mjs  -----  *
    *  -------------------------------------------  *
 */

import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, openSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";


/** - `raíz del proyecto` */
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** - `carpeta de archivos generados` */
const generatedDir = resolve(projectRoot, ".astro");

/** - `archivo de log del servidor` */
const logFile = resolve(generatedDir, "dev.log");

/** - `ejecutable de astro instalado` */
const astroBin = resolve(projectRoot, "node_modules/.bin/astro");

/** - `dirección local del servidor` */
const localUrl = "http://localhost:4321/";

/** - `true si hay que seguir el log en esta terminal` */
const followLogs =
    process.argv.includes("--logs") || process.argv.includes("-f");

/** - `true si el servidor usa Astro DB remoto (Turso)` */
const useRemoteDb = process.argv.includes("--remote");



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
 * -----------------------
 * -----  `followLog()`  -----
 * -----------------------
 * - Sigue el log del servidor en la terminal y resuelve al cortarlo.
 * @return {Promise<number>} - `Código de salida de tail`.
 */
const followLog = () =>
    new Promise((resolveExit) => {

        //  -----  avisar cómo se corta el seguimiento  -----
        console.log(
            `Siguiendo ${logFile}. Ctrl+C corta solo esto; \`pnpm stop\` detiene el servidor.`,
        );

        /** - `proceso de tail en primer plano` */
        const tail = spawn("tail", ["-n", "30", "-f", logFile], {
            stdio: "inherit",
        });

        //  -----  resolver cuando se corta el seguimiento  -----
        tail.on("exit", (code) => resolveExit(code ?? 0));

    });



/**
 * -----------------------------
 * -----  `listDevPids()`  -----
 * -----------------------------
 * - `procesos de astro dev de este proyecto`
 * @return {number[]} - Los pid encontrados.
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



/**
 * ---------------------------------------------------
 * -----  `waitForServer(url, attempts, delay)`  -----
 * ---------------------------------------------------
 * - Espera a que el servidor responda en la url.
 * @param {string} url - Dirección a sondear.
 * @param {number} attempts - Cantidad de intentos.
 * @param {number} delay - Milisegundos entre intentos.
 * @return {Promise<boolean>} - `true` si respondió.
 */
const waitForServer = async (url, attempts, delay) => {

    //  -----  sondear hasta agotar los intentos  -----
    for (let attempt = 1; attempt <= attempts; attempt++) {
        //  -----  intentar una petición al servidor  -----
        try {

            /** - `respuesta del servidor` */
            const response = await fetch(url, {
                signal: AbortSignal.timeout(1000),
            });

            //  -----  si hay respuesta, el servidor está arriba  -----
            if (response.status > 0) return true;
        }

        catch {

            //  -----  si todavía no responde, esperar  -----

            //  -----  dejar pasar este intento  -----
        }

        //  -----  esperar antes del siguiente intento  -----
        await new Promise((done) => setTimeout(done, delay));
    }

    //  -----  avisar que no respondió a tiempo  -----
    return false;

};



/** - `procesos de desarrollo en marcha` */
const runningPids = listDevPids();

//  -----  si ya hay un servidor, avisar y salir  -----
if (runningPids.length > 0) {
    //  -----  mostrar los procesos que ya estaban  -----
    console.log(
        `Astro dev is already running (pid ${runningPids.join(", ")}).`,
    );

    //  -----  mostrar la dirección local  -----
    console.log(`Local: ${localUrl}`);

    //  -----  seguir el log si se pidió, sin arrancar un duplicado  -----
    if (followLogs)
        //  -----  quedar en primer plano hasta cortar el seguimiento  -----
        process.exitCode = await followLog();
    //  -----  salir sin arrancar un duplicado  -----
    else process.exit(0);
}

//  -----  si astro no está instalado, avisar y salir  -----
if (!existsSync(astroBin)) {
    //  -----  avisar que faltan las dependencias  -----
    console.error("Astro is not installed. Run `pnpm install` first.");

    //  -----  salir con error  -----
    process.exit(1);
}

//  -----  asegurar la carpeta del log  -----
mkdirSync(generatedDir, { recursive: true });

/** - `descriptor del archivo de log` */
const logFd = openSync(logFile, "w");

/** - `argumentos de astro: dev, --remote opcional y --open` */
const astroArgs = useRemoteDb
    ? ["dev", "--remote", "--open"]
    : ["dev", "--open"];

//  -----  arrancar el servidor desprendido del terminal  -----
const child = spawn(astroBin, astroArgs, {
    cwd: projectRoot,
    detached: true,
    stdio: ["ignore", logFd, logFd],
});

//  -----  soltar la referencia para que sobreviva al proceso padre  -----
child.unref();

//  -----  avisar que el servidor arrancó  -----
console.log(
    useRemoteDb
        ? `Astro dev started with Turso --remote (pid ${child.pid}).`
        : `Astro dev started (pid ${child.pid}).`,
);

/** - `true si el servidor ya responde` */
const ready = await waitForServer(localUrl, 30, 1000);

//  -----  avisar si el servidor todavía no responde  -----
if (!ready) {
    //  -----  indicar dónde ver el arranque  -----
    console.log(`Astro dev is still starting. Check the log: ${logFile}`);

    //  -----  salir sin error  -----
    process.exit(0);
}

//  -----  mostrar la dirección local ya operativa  -----
console.log(`Astro dev is ready: ${localUrl}`);

//  -----  seguir el log en la terminal si se pidió  -----
if (followLogs)
    //  -----  quedar en primer plano hasta cortar el seguimiento  -----
    process.exitCode = await followLog();
