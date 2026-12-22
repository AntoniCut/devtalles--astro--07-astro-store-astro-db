/*
    *  ---------------------------------------------------------------------------  *
    *  -----  post-prettier-style.mjs  --  /scripts/post-prettier-style.mjs  -----  *
    *  ---------------------------------------------------------------------------  *
 */

import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";


/** @type {string} - `raíz del proyecto` */
const ROOT = process.cwd();

/** @type {Set<string>} - `extensiones de archivos formateables` */
const EXTENSIONS = new Set([".js", ".ts", ".tsx", ".astro", ".mjs"]);

/** @type {Set<string>} - `directorios ignorados` */
const IGNORED_DIRS = new Set(["node_modules", "dist", ".astro"]);



/**
 * ---------------------------------------------
 * -----  `collectFiles(dir, files = [])`  -----
 * ---------------------------------------------
 * Recorre el proyecto y devuelve rutas de archivos formateables.
 * @param {string} dir - Directorio a recorrer.
 * @param {string[]} files - Archivos formateables.
 * @returns {string[]} - Archivos formateables.
 */
function collectFiles(dir, files = []) {

    //  -----  recorrer cada entrada del directorio  -----
    for (const /** @type {string} */ entry of readdirSync(dir)) {
        /** @type {string} - `ruta absoluta de la entrada` */
        const filePath = join(dir, entry);

        /** @type {import("node:fs").Stats} - `metadatos del sistema de archivos de la entrada` */
        const stats = statSync(filePath);

        //  -----  si la entrada es un directorio  -----
        if (stats.isDirectory()) {
            //  -----  descender solo si no está en la lista de ignorados  -----
            if (!IGNORED_DIRS.has(entry)) {
                collectFiles(filePath, files);
            }

            //  -----  omitir el resto del bucle para directorios  -----
            continue;
        }

        //  -----  incluir archivos con extensión formateable  -----
        if (EXTENSIONS.has(extname(entry))) {
            //  -----  guardar la ruta del archivo  -----
            files.push(filePath);
        }
    }

    //  -----  devolver el acumulador de rutas  -----
    return files;

}



/**
 * ----------------------------------------
 * -----  `fixBannerIndent(content)`  -----
 * ----------------------------------------
 * Restaura la indentación interna del banner del archivo.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido del archivo con la indentación interna del banner restaurada.
 */
function fixBannerIndent(content) {

    //  -----  reemplazar banners con indentación interna corregida  -----
    return content.replace(
        /\/\*\n((?: \*[^\n]*\n){3}) \*\//g,
        (/** @type {string} */ _match, /** @type {string} */ innerLines) => {

            /** @type {string} - `líneas internas con cuatro espacios de indentación` */
            const fixedInnerLines = innerLines.replace(/^ /gm, "    ");
            //  -----  devolver el bloque banner reconstruido  -----
            return `/*\n${fixedInnerLines} */`;

        },
    );

}



/**
 * ---------------------------------------------------
 * -----  `fixDoubleBlankAfterImports(content)`  -----
 * ---------------------------------------------------
 * Garantiza dos líneas en blanco antes de exports de módulo tras un bloque.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido del archivo con dos líneas en blanco tras un bloque de imports.
 */
function fixDoubleBlankAfterImports(content) {

    /** @type {string[]} - `contenido del archivo dividido por líneas` */
    const lines = content.split("\n");

    /** @type {string[]} - `líneas acumuladas del resultado formateado` */
    const result = [];

    /** @type {number} - `índice de recorrido sobre el array de líneas` */
    let index = 0;

    //  -----  recorrer todas las líneas del archivo  -----
    while (index < lines.length) {
        //  -----  copiar líneas que no son import  -----
        if (!lines[index].startsWith("import ")) {
            result.push(lines[index]);
            index += 1;
            //  -----  pasar a la siguiente línea  -----
            continue;
        }

        //  -----  copiar el bloque completo de imports consecutivos  -----
        while (index < lines.length && lines[index].startsWith("import ")) {
            result.push(lines[index]);
            index += 1;
        }

        /** @type {number} - `número de líneas en blanco consecutivas tras el bloque de imports` */
        let blankCount = 0;

        //  -----  contar líneas en blanco tras los imports  -----
        while (index < lines.length && lines[index].trim() === "") {
            blankCount += 1;
            index += 1;
        }

        //  -----  forzar dos líneas en blanco si faltan  -----
        if (index < lines.length && blankCount < 2) {
            result.push("");
            result.push("");
        }

        //  -----  conservar las líneas en blanco ya existentes  -----
        else {
            //  -----  copiar cada línea en blanco ya contada  -----
            for (
                /** @type {number} */ let blankIndex = 0;
                blankIndex < blankCount;
                blankIndex += 1
            ) {
                result.push("");
            }
        }
    }

    //  -----  unir líneas y devolver el contenido  -----
    return result.join("\n");

}



/**
 * ---------------------------------------------------
 * -----  `fixDoubleBlankBeforeExport(content)`  -----
 * ---------------------------------------------------
 * Garantiza dos líneas en blanco antes de exports de módulo tras un bloque.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido del archivo con dos líneas en blanco antes de exports de módulo tras un bloque.
 */
function fixDoubleBlankBeforeExport(content) {

    //  -----  normalizar espaciado antes de export tras cierre de bloque  -----
    return content.replace(
        /(\}\);)\n(\n*)(export )/g,
        (
            /** @type {string} */ match,
            /** @type {string} */ close,
            /** @type {string} */ middle,
            /** @type {string} */ exportKeyword,
        ) => {

            /** @type {number} - `total de saltos de línea entre cierre y export` */
            const totalNewlines = 1 + middle.length;

            //  -----  no modificar si ya hay suficiente separación  -----
            if (totalNewlines >= 3) {
                //  -----  devolver la coincidencia sin cambios  -----
                return match;
            }

            //  -----  insertar tres saltos de línea antes del export  -----
            return `${close}\n\n\n${exportKeyword}`;

        },
    );
}

/**
 * --------------------------------------------
 * -----  `fixBlankAfterBanner(content)`  -----
 * --------------------------------------------
 * Garantiza una línea en blanco tras el banner y antes del primer import.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido del archivo con una línea en blanco tras el banner y antes del primer import.
 */
function fixBlankAfterBanner(content) {
    //  -----  insertar línea en blanco entre banner e import  -----
    return content.replace(/( \*\/)\n(import )/g, "$1\n\n$2");
}

/**
 * -------------------------------------
 * -----  `groupImports(content)`  -----
 * -------------------------------------
 * Quita las líneas en blanco entre imports consecutivos.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido con los imports consecutivos en un solo bloque.
 */
function groupImports(content) {
    //  -----  unir imports separados solo por líneas en blanco  -----
    return content.replace(/^(import[\s\S]*?;)\n+(?=import\s)/gm, "$1\n");
}

/**
 * ----------------------------------------
 * -----  `groupScriptImports(body)`  -----
 * ----------------------------------------
 * Agrupa los imports sin comentario de un script y separa el primero de la etiqueta.
 * @param {string} body - Contenido interno de la etiqueta script.
 * @returns {string} - Cuerpo del script con los imports agrupados.
 */
function groupScriptImports(body) {
    /** @type {string[]} - `líneas del script` */
    const lines = body.split("\n");

    /** @type {number} - `índice del primer import` */
    const firstImport = lines.findIndex((line) =>
        /^\s*import(?:\s|\{|\*|["'])/.test(line),
    );

    //  -----  un script sin imports no cambia  -----
    if (firstImport === -1) {
        //  -----  devolver el cuerpo igual  -----
        return body;
    }

    /** @type {number} - `índice donde empieza el comentario del primer import, o el import` */
    let firstLead = firstImport;

    /** @type {number} - `cursor para subir por el comentario` */
    let commentCursor = firstImport - 1;

    //  -----  saltar las líneas en blanco pegadas al primer import  -----
    while (commentCursor >= 0 && lines[commentCursor].trim() === "") {
        commentCursor -= 1;
    }

    //  -----  incluir el comentario que está encima del primer import  -----
    while (commentCursor >= 0 && isCommentLine(lines[commentCursor])) {
        firstLead = commentCursor;
        commentCursor -= 1;
    }

    /** @type {string[]} - `texto anterior al primer import` */
    const prefix = lines.slice(0, firstLead);

    /** @type {boolean} - `true si antes del primer import hay código` */
    const prefixHasCode = prefix.some((line) => line.trim() !== "");

    /** @type {{ hasComment: boolean, lines: string[] }[]} - `imports del script con su comentario` */
    const units = [];

    /** @type {number} - `índice de lectura del cuerpo` */
    let cursor = firstLead;

    //  -----  tomar cada import mientras sigan al inicio del script  -----
    while (cursor < lines.length) {
        /** @type {number} - `índice del siguiente contenido` */
        let scan = cursor;

        //  -----  saltar el hueco que separa este import del anterior  -----
        while (scan < lines.length && lines[scan].trim() === "") {
            scan += 1;
        }

        //  -----  el script ya no sigue en la zona de imports  -----
        if (scan >= lines.length) {
            //  -----  dejar el resto para después  -----
            break;
        }

        /** @type {number} - `inicio del comentario de este import` */
        let lead = scan;

        /** @type {number} - `inicio de la sentencia import` */
        let importAt = scan;

        //  -----  este import trae un comentario encima  -----
        if (isCommentLine(lines[scan])) {
            /** @type {number} - `fin del bloque de comentario` */
            let afterComment = scan;

            //  -----  consumir las líneas del comentario  -----
            while (
                afterComment < lines.length &&
                isCommentLine(lines[afterComment])
            ) {
                afterComment += 1;
            }

            /** @type {number} - `primera línea con texto tras el comentario` */
            let afterBlank = afterComment;

            //  -----  saltar el hueco entre el comentario y el import  -----
            while (
                afterBlank < lines.length &&
                lines[afterBlank].trim() === ""
            ) {
                afterBlank += 1;
            }

            //  -----  el comentario no pertenece a un import  -----
            if (
                afterBlank >= lines.length ||
                !/^\s*import(?:\s|\{|\*|["'])/.test(lines[afterBlank])
            ) {
                //  -----  dejar este comentario en el resto del script  -----
                break;
            }

            importAt = afterBlank;
        }
        //  -----  la siguiente sentencia ya no es un import  -----
        else if (!/^\s*import(?:\s|\{|\*|["'])/.test(lines[scan])) {
            //  -----  dejar el resto del script  -----
            break;
        }

        /** @type {number} - `última línea de la sentencia import` */
        let importEnd = importAt;

        //  -----  incluir las líneas de un import partido  -----
        while (
            importEnd + 1 < lines.length &&
            !lines[importEnd].trim().endsWith(";")
        ) {
            importEnd += 1;
        }

        /** @type {string[]} - `comentario del import, sin líneas en blanco` */
        const commentLines = lines
            .slice(lead, importAt)
            .filter((line) => line.trim() !== "");

        //  -----  guardar el import y si trae comentario  -----
        units.push({

            hasComment: commentLines.length > 0,
            lines: [...commentLines, ...lines.slice(importAt, importEnd + 1)],

        });

        cursor = importEnd + 1;
    }

    /** @type {string[]} - `cuerpo reescrito` */
    const emitted = [];

    //  -----  dejar una línea en blanco entre la etiqueta y el primer import  -----
    if (!prefixHasCode) {
        emitted.push("");
        emitted.push("");
    }
    //  -----  conservar el código que ya había antes del primer import  -----
    else {
        emitted.push(...prefix);
    }

    //  -----  escribir cada import  -----
    for (
        /** @type {number} */ let index = 0;
        index < units.length;
        index += 1
    ) {
        /** @type {{ hasComment: boolean, lines: string[] }} - `import actual` */
        const unit = units[index];

        //  -----  un comentario separa este import del grupo anterior  -----
        if (index > 0 && unit.hasComment) {
            emitted.push("");
        }

        emitted.push(...unit.lines);
    }

    //  -----  conservar el resto del script  -----
    emitted.push(...lines.slice(cursor));

    //  -----  devolver el cuerpo del script  -----
    return emitted.join("\n");
}

/**
 * ----------------------------------------------
 * -----  `fixAstroScriptImports(content)`  -----
 * ----------------------------------------------
 * Aplica la agrupación de imports dentro de cada etiqueta script.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido con los imports de cada script agrupados.
 */
function fixAstroScriptImports(content) {
    //  -----  reescribir cada etiqueta script  -----
    return content.replace(
        /<script\b([^>]*)>([\s\S]*?)<\/script>/g,
        (
            /** @type {string} */ _match,
            /** @type {string} */ attrs,
            /** @type {string} */ body,
        ) => {

            //  -----  agrupar los imports de este script  -----
            return `<script${attrs}>${groupScriptImports(body)}</script>`;

        },
    );
}

/**
 * ---------------------------------------------------
 * -----  `fixAstroFrontmatterSpacing(content)`  -----
 * ---------------------------------------------------
 * Garantiza una línea en blanco tras el --- inicial y antes del --- final.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido del archivo con una línea en blanco tras el --- inicial y antes del --- final.
 */
function fixAstroFrontmatterSpacing(content) {
    /** @type {RegExpMatchArray | null} - `coincidencia del frontmatter delimitado por ---` */
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---\n/);

    //  -----  salir si no hay frontmatter de Astro  -----
    if (!frontmatterMatch) {
        //  -----  devolver contenido sin cambios  -----
        return content;
    }

    /** @type {string} - `código del frontmatter sin líneas en blanco al inicio o final` */
    const body = frontmatterMatch[1].replace(/^\n+/, "").replace(/\n+$/, "");
    /** @type {string} - `contenido del archivo tras el cierre del frontmatter` */
    const rest = content.slice(frontmatterMatch[0].length);

    //  -----  devolver frontmatter con líneas en blanco internas  -----
    return `---\n\n${body}\n\n---\n${rest}`;
}

/**
 * ---------------------------------------------------
 * -----  `skipSpaceAndComments(source, index)`  -----
 * ---------------------------------------------------
 * Avanza el índice hasta el siguiente carácter que no es espacio ni comentario.
 * @param {string} source - Contenido del archivo.
 * @param {number} index - Índice de inicio.
 * @returns {number} - Índice del siguiente carácter significativo.
 */
function skipSpaceAndComments(source, index) {
    /** @type {number} - `índice de lectura` */
    let cursor = index;

    //  -----  saltar espacios y comentarios  -----
    while (cursor < source.length) {
        //  -----  saltar espacio en blanco  -----
        if (/\s/.test(source[cursor])) {
            cursor += 1;

            continue;
        }

        //  -----  saltar comentario de línea  -----
        if (source.startsWith("//", cursor)) {
            /** @type {number} - `fin de la línea del comentario` */
            const lineBreak = source.indexOf("\n", cursor);

            cursor = lineBreak === -1 ? source.length : lineBreak + 1;

            continue;
        }

        //  -----  saltar comentario de bloque  -----
        if (source.startsWith("/*", cursor)) {
            /** @type {number} - `cierre del comentario de bloque` */
            const blockEnd = source.indexOf("*/", cursor + 2);

            cursor = blockEnd === -1 ? source.length : blockEnd + 2;

            continue;
        }

        break;
    }

    //  -----  devolver el índice ya situado  -----
    return cursor;
}

/**
 * ------------------------------------------------------
 * -----  `initializerIsFunction(source, eqIndex)`  -----
 * ------------------------------------------------------
 * Indica si el inicializador de un const/let/var es una función.
 * @param {string} source - Contenido del archivo.
 * @param {number} eqIndex - Índice del signo igual del inicializador.
 * @returns {boolean} - True si el valor asignado es una función.
 */
function initializerIsFunction(source, eqIndex) {
    /** @type {number} - `inicio del inicializador` */
    let cursor = skipSpaceAndComments(source, eqIndex + 1);

    //  -----  saltar el modificador async  -----
    if (
        source.startsWith("async", cursor) &&
        !/[A-Za-z0-9_$]/.test(source[cursor + 5] ?? "")
    ) {
        cursor = skipSpaceAndComments(source, cursor + 5);

        //  -----  función clásica asíncrona  -----
        if (source.startsWith("function", cursor)) {
            //  -----  el inicializador es una función  -----
            return true;
        }
    }

    //  -----  función clásica  -----
    if (source.startsWith("function", cursor)) {
        //  -----  el inicializador es una función  -----
        return true;
    }

    //  -----  el inicializador no abre parámetros ni agrupación  -----
    if (source[cursor] !== "(") {
        //  -----  el inicializador no es una función  -----
        return false;
    }

    /** @type {number} - `posición tras el paréntesis de apertura` */
    const innerStart = skipSpaceAndComments(source, cursor + 1);

    /** @type {number} - `posición tras el grupo de paréntesis balanceado` */
    const afterGroup = skipBalanced(source, cursor, "(", ")");

    /** @type {number} - `primer carácter tras el grupo` */
    const afterCursor = skipSpaceAndComments(source, afterGroup);

    //  -----  flecha justo después de los parámetros  -----
    if (source.startsWith("=>", afterCursor)) {
        //  -----  el inicializador es una flecha  -----
        return true;
    }

    //  -----  tipo de retorno entre los parámetros y la flecha  -----
    if (source[afterCursor] === ":") {
        /** @type {number} - `índice dentro del tipo de retorno` */
        let typeCursor = afterCursor + 1;

        /** @type {number} - `profundidad de genéricos del tipo de retorno` */
        let angleDepth = 0;

        //  -----  buscar la flecha que cierra el tipo de retorno  -----
        while (typeCursor < source.length) {
            //  -----  flecha de la función  -----
            if (source.startsWith("=>", typeCursor) && angleDepth === 0) {
                //  -----  el inicializador es una flecha con tipo de retorno  -----
                return true;
            }

            //  -----  abrir genérico  -----
            if (source[typeCursor] === "<") {
                angleDepth += 1;
            }
            //  -----  cerrar genérico  -----
            else if (source[typeCursor] === ">") {
                angleDepth -= 1;
            }
            //  -----  el tipo terminó sin flecha  -----
            else if (
                (source[typeCursor] === ";" || source[typeCursor] === "{") &&
                angleDepth === 0
            ) {
                //  -----  el inicializador no es una función  -----
                return false;
            }

            typeCursor += 1;
        }
    }

    /** @type {string} - `texto interior del primer grupo de paréntesis` */
    const innerText = source.slice(cursor, afterGroup);

    //  -----  agrupación de una función, como `(async () => {})`  -----
    if (
        (source.startsWith("async", innerStart) ||
            source.startsWith("function", innerStart) ||
            source[innerStart] === "(") &&
        innerText.includes("=>")
    ) {
        //  -----  el inicializador es una función agrupada  -----
        return true;
    }

    //  -----  el valor asignado no es una función  -----
    return false;
}

/**
 * ----------------------------------------------------------------
 * -----  `skipBalanced(source, index, openChar, closeChar)`  -----
 * ----------------------------------------------------------------
 * Devuelve el índice siguiente al cierre que equilibra el carácter de apertura.
 * @param {string} source - Contenido del archivo.
 * @param {number} index - Índice del carácter de apertura.
 * @param {string} openChar - Carácter de apertura.
 * @param {string} closeChar - Carácter de cierre.
 * @returns {number} - Índice siguiente al cierre balanceado.
 */
function skipBalanced(source, index, openChar, closeChar) {
    /** @type {number} - `profundidad del par que se equilibra` */
    let depth = 0;

    /** @type {number} - `índice de lectura` */
    let cursor = index;

    /** @type {boolean} - `true dentro de una cadena simple` */
    let inSingle = false;

    /** @type {boolean} - `true dentro de una cadena doble` */
    let inDouble = false;

    /** @type {boolean} - `true dentro de una plantilla` */
    let inTemplate = false;

    /** @type {boolean} - `true si el carácter anterior escapa el actual` */
    let escaped = false;

    //  -----  avanzar hasta cerrar el grupo  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        //  -----  consumir el escape dentro de una cadena  -----
        if (escaped) {
            escaped = false;
            cursor += 1;

            continue;
        }

        //  -----  cadena simple  -----
        if (inSingle) {
            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena simple  -----
            else if (char === "'") {
                inSingle = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena doble  -----
        if (inDouble) {
            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena doble  -----
            else if (char === '"') {
                inDouble = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  plantilla  -----
        if (inTemplate) {
            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar plantilla  -----
            else if (char === "`") {
                inTemplate = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  abrir cadena o plantilla  -----
        if (char === "'") {
            inSingle = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir cadena doble  -----
        if (char === '"') {
            inDouble = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir plantilla  -----
        if (char === "`") {
            inTemplate = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir otro nivel del mismo grupo  -----
        if (char === openChar) {
            depth += 1;
        }
        //  -----  cerrar un nivel del grupo  -----
        else if (char === closeChar) {
            depth -= 1;

            //  -----  este cierre equilibra la apertura inicial  -----
            if (depth === 0) {
                //  -----  devolver la posición tras el cierre  -----
                return cursor + 1;
            }
        }

        cursor += 1;
    }

    //  -----  no hubo cierre: devolver el final del texto  -----
    return source.length;
}

/**
 * --------------------------------------------
 * -----  `leadStart(source, declIndex)`  -----
 * --------------------------------------------
 * Incluye el comentario pegado justo encima de la declaración.
 * @param {string} source - Contenido del archivo.
 * @param {number} declIndex - Índice donde empieza la declaración.
 * @returns {number} - Índice donde empieza el comentario asociado, o la declaración.
 */
function leadStart(source, declIndex) {
    /** @type {number} - `inicio del bloque declaración más su comentario` */
    let start = declIndex;

    //  -----  subir por las líneas de comentario contiguas  -----
    while (start > 0) {
        /** @type {number} - `cursor hacia atrás desde el inicio actual` */
        let cursor = start - 1;

        //  -----  ignorar espacios horizontales  -----
        while (
            cursor >= 0 &&
            (source[cursor] === " " || source[cursor] === "\t")
        ) {
            cursor -= 1;
        }

        //  -----  hace falta un salto de línea para mirar la línea anterior  -----
        if (cursor < 0 || source[cursor] !== "\n") {
            break;
        }

        /** @type {number} - `fin de la línea anterior` */
        const lineEnd = cursor;

        /** @type {number} - `inicio de la línea anterior` */
        const lineStart = source.lastIndexOf("\n", lineEnd - 1) + 1;

        /** @type {string} - `texto de la línea anterior sin espacios extremos` */
        const trimmed = source.slice(lineStart, lineEnd).trim();

        //  -----  una línea en blanco separa el comentario de otra cosa  -----
        if (trimmed === "") {
            break;
        }

        /** @type {boolean} - `true si la línea anterior es un comentario` */
        const isCommentLine =
            trimmed.startsWith("//") ||
            trimmed.startsWith("/*") ||
            trimmed.startsWith("*") ||
            trimmed.startsWith("*/");

        //  -----  la línea anterior no documenta esta declaración  -----
        if (!isCommentLine) {
            break;
        }

        start = lineStart;
    }

    //  -----  devolver el inicio del comentario o de la declaración  -----
    return start;
}

/**
 * -------------------------------------------
 * -----  `collectDeclarations(source)`  -----
 * -------------------------------------------
 * Localiza variables, funciones, interfaces y alias de tipo.
 * @param {string} source - Contenido del archivo.
 * @returns {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }[]} - Declaraciones encontradas.
 */
function collectDeclarations(source) {
    /** @type {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }[]} - `declaraciones acumuladas` */
    const declarations = [];

    /** @type {number} - `índice de lectura` */
    let cursor = 0;

    /** @type {number} - `profundidad de llaves` */
    let braceDepth = 0;

    /** @type {number} - `profundidad de paréntesis` */
    let parenDepth = 0;

    /** @type {number} - `profundidad de corchetes` */
    let bracketDepth = 0;

    /** @type {boolean} - `true dentro de un comentario de línea` */
    let inLineComment = false;

    /** @type {boolean} - `true dentro de un comentario de bloque` */
    let inBlockComment = false;

    /** @type {boolean} - `true dentro de una cadena simple` */
    let inSingle = false;

    /** @type {boolean} - `true dentro de una cadena doble` */
    let inDouble = false;

    /** @type {boolean} - `true dentro de una plantilla` */
    let inTemplate = false;

    /** @type {boolean} - `true si el carácter anterior escapa el actual` */
    let escaped = false;

    /** @type {number[]} - `profundidad de llaves al abrir cada interpolación` */
    const templateMarks = [];

    //  -----  recorrer el archivo  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        /** @type {string} - `carácter siguiente` */
        const nextChar = source[cursor + 1] ?? "";

        //  -----  comentario de línea  -----
        if (inLineComment) {
            //  -----  el salto de línea cierra el comentario  -----
            if (char === "\n") {
                inLineComment = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  comentario de bloque  -----
        if (inBlockComment) {
            //  -----  cerrar comentario de bloque  -----
            if (char === "*" && nextChar === "/") {
                inBlockComment = false;
                cursor += 2;

                continue;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena simple  -----
        if (inSingle) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena simple  -----
            else if (char === "'") {
                inSingle = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena doble  -----
        if (inDouble) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena doble  -----
            else if (char === '"') {
                inDouble = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  plantilla  -----
        if (inTemplate) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
                cursor += 1;

                continue;
            }

            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
                cursor += 1;

                continue;
            }

            //  -----  cerrar plantilla  -----
            if (char === "`") {
                inTemplate = false;
                cursor += 1;

                continue;
            }

            //  -----  entrar en la interpolación  -----
            if (char === "$" && nextChar === "{") {
                templateMarks.push(braceDepth);
                inTemplate = false;
                braceDepth += 1;
                cursor += 2;

                continue;
            }

            cursor += 1;

            continue;
        }

        //  -----  cerrar interpolación y volver a la plantilla  -----
        if (
            char === "}" &&
            templateMarks.length > 0 &&
            braceDepth - 1 === templateMarks[templateMarks.length - 1]
        ) {
            braceDepth -= 1;
            templateMarks.pop();
            inTemplate = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir comentario de línea  -----
        if (char === "/" && nextChar === "/") {
            inLineComment = true;
            cursor += 2;

            continue;
        }

        //  -----  abrir comentario de bloque  -----
        if (char === "/" && nextChar === "*") {
            inBlockComment = true;
            cursor += 2;

            continue;
        }

        //  -----  abrir cadena simple  -----
        if (char === "'") {
            inSingle = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir cadena doble  -----
        if (char === '"') {
            inDouble = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir plantilla  -----
        if (char === "`") {
            inTemplate = true;
            cursor += 1;

            continue;
        }

        /** @type {boolean} - `true si aquí puede empezar una sentencia` */
        const atStatement =
            parenDepth === 0 &&
            bracketDepth === 0 &&
            templateMarks.length === 0;

        //  -----  probar si aquí empieza una variable o una función  -----
        if (atStatement) {
            /** @type {RegExpMatchArray | null} - `coincidencia de export, async y la palabra clave` */
            const keywordMatch = source
                .slice(cursor)
                .match(
                    /^(export\s+)?(default\s+)?(async\s+)?(declare\s+)?(function|const|let|var|interface|type)\b/,
                );

            /** @type {string} - `carácter significativo anterior` */
            const previous = previousSignificant(source, cursor);

            /** @type {boolean} - `true si el carácter anterior cierra una sentencia` */
            const boundary =
                previous === "" ||
                previous === ";" ||
                previous === "{" ||
                previous === "}";

            //  -----  registrar la declaración y saltar hasta su final  -----
            if (
                keywordMatch &&
                boundary &&
                !(keywordMatch[2] && keywordMatch[5] !== "function")
            ) {
                /** @type {string} - `palabra clave de la declaración` */
                const keyword = keywordMatch[5];

                /** @type {"fn" | "var" | "iface" | "type"} - `clase de declaración` */
                const kind =
                    keyword === "interface"
                        ? "iface"
                        : keyword === "type"
                          ? "type"
                          : keyword === "function" ||
                              declarationIsFunction(source, cursor, braceDepth)
                            ? "fn"
                            : "var";

                /** @type {number} - `fin exclusivo de la sentencia` */
                const end = statementEnd(source, cursor, braceDepth);

                declarations.push({

                    kind,
                    start: cursor,
                    end,
                    depth: braceDepth,

                });

                cursor = end;

                continue;
            }
        }

        //  -----  actualizar profundidades del código  -----
        if (char === "{") {
            braceDepth += 1;
        }
        //  -----  cerrar llave  -----
        else if (char === "}") {
            braceDepth -= 1;
        }
        //  -----  abrir paréntesis  -----
        else if (char === "(") {
            parenDepth += 1;
        }
        //  -----  cerrar paréntesis  -----
        else if (char === ")") {
            parenDepth -= 1;
        }
        //  -----  abrir corchete  -----
        else if (char === "[") {
            bracketDepth += 1;
        }
        //  -----  cerrar corchete  -----
        else if (char === "]") {
            bracketDepth -= 1;
        }

        cursor += 1;
    }

    //  -----  devolver las declaraciones en orden  -----
    return declarations;
}

/**
 * --------------------------------------------------
 * -----  `previousSignificant(source, index)`  -----
 * --------------------------------------------------
 * Devuelve el carácter significativo anterior, saltando comentarios.
 * @param {string} source - Contenido del archivo.
 * @param {number} index - Índice de referencia.
 * @returns {string} - Carácter anterior o cadena vacía.
 */
function previousSignificant(source, index) {
    /** @type {number} - `cursor hacia atrás` */
    let cursor = index - 1;

    //  -----  retroceder hasta un carácter que no sea espacio ni comentario  -----
    while (cursor >= 0) {
        //  -----  saltar espacio  -----
        if (/\s/.test(source[cursor])) {
            cursor -= 1;

            continue;
        }

        //  -----  saltar comentario de bloque  -----
        if (source[cursor] === "/" && source[cursor - 1] === "*") {
            /** @type {number} - `inicio del comentario de bloque` */
            const blockStart = source.lastIndexOf("/*", cursor - 1);

            cursor = blockStart - 1;

            continue;
        }

        /** @type {number} - `inicio de la línea actual` */
        const lineStart = source.lastIndexOf("\n", cursor) + 1;

        /** @type {number} - `posición de un comentario de línea en esta línea` */
        const lineComment = source.slice(lineStart, cursor + 1).indexOf("//");

        //  -----  saltar comentario de línea  -----
        if (lineComment !== -1) {
            cursor = lineStart + lineComment - 1;

            continue;
        }

        //  -----  devolver el carácter encontrado  -----
        return source[cursor];
    }

    //  -----  no hay carácter anterior  -----
    return "";
}

/**
 * ----------------------------------------------------------------
 * -----  `declarationIsFunction(source, start, braceDepth)`  -----
 * ----------------------------------------------------------------
 * Indica si un const/let/var asigna una función.
 * @param {string} source - Contenido del archivo.
 * @param {number} start - Índice de la palabra clave.
 * @param {number} braceDepth - Profundidad de llaves de la sentencia.
 * @returns {boolean} - True si el valor asignado es una función.
 */
function declarationIsFunction(source, start, braceDepth) {
    /** @type {number} - `índice de lectura` */
    let cursor = start;

    /** @type {number} - `profundidad de llaves relativa a la sentencia` */
    let brace = braceDepth;

    /** @type {number} - `profundidad de paréntesis` */
    let paren = 0;

    /** @type {number} - `profundidad de corchetes` */
    let bracket = 0;

    //  -----  buscar el igual del inicializador en el nivel de la sentencia  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        //  -----  igual del inicializador  -----
        if (
            char === "=" &&
            brace === braceDepth &&
            paren === 0 &&
            bracket === 0
        ) {
            //  -----  comprobar si el valor asignado es una función  -----
            return initializerIsFunction(source, cursor);
        }

        //  -----  la sentencia terminó antes del igual  -----
        if (
            char === ";" &&
            brace === braceDepth &&
            paren === 0 &&
            bracket === 0
        ) {
            //  -----  la sentencia no asigna una función  -----
            return false;
        }

        //  -----  abrir llave  -----
        if (char === "{") {
            brace += 1;
        }
        //  -----  cerrar llave  -----
        else if (char === "}") {
            brace -= 1;
        }
        //  -----  abrir paréntesis  -----
        else if (char === "(") {
            paren += 1;
        }
        //  -----  cerrar paréntesis  -----
        else if (char === ")") {
            paren -= 1;
        }
        //  -----  abrir corchete  -----
        else if (char === "[") {
            bracket += 1;
        }
        //  -----  cerrar corchete  -----
        else if (char === "]") {
            bracket -= 1;
        }

        cursor += 1;
    }

    //  -----  no hay inicializador de función  -----
    return false;
}

/**
 * -------------------------------------------------------
 * -----  `statementEnd(source, start, braceDepth)`  -----
 * -------------------------------------------------------
 * Devuelve el índice exclusivo donde termina la sentencia.
 * @param {string} source - Contenido del archivo.
 * @param {number} start - Índice de inicio de la sentencia.
 * @param {number} braceDepth - Profundidad de llaves al empezar la sentencia.
 * @returns {number} - Índice exclusivo del final.
 */
function statementEnd(source, start, braceDepth) {
    /** @type {number} - `índice de lectura` */
    let cursor = start;

    /** @type {number} - `profundidad de llaves` */
    let brace = braceDepth;

    /** @type {number} - `profundidad de paréntesis` */
    let paren = 0;

    /** @type {number} - `profundidad de corchetes` */
    let bracket = 0;

    /** @type {boolean} - `true si la sentencia abrió un bloque` */
    let openedBlock = false;

    /** @type {boolean} - `true dentro de un comentario de línea` */
    let inLineComment = false;

    /** @type {boolean} - `true dentro de un comentario de bloque` */
    let inBlockComment = false;

    /** @type {boolean} - `true dentro de una cadena simple` */
    let inSingle = false;

    /** @type {boolean} - `true dentro de una cadena doble` */
    let inDouble = false;

    /** @type {boolean} - `true dentro de una plantilla` */
    let inTemplate = false;

    /** @type {boolean} - `true si el carácter anterior escapa el actual` */
    let escaped = false;

    /** @type {number[]} - `profundidad de llaves al abrir cada interpolación` */
    const templateMarks = [];

    //  -----  avanzar hasta el cierre de la sentencia  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        /** @type {string} - `carácter siguiente` */
        const nextChar = source[cursor + 1] ?? "";

        //  -----  comentario de línea  -----
        if (inLineComment) {
            //  -----  el salto de línea cierra el comentario  -----
            if (char === "\n") {
                inLineComment = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  comentario de bloque  -----
        if (inBlockComment) {
            //  -----  cerrar comentario de bloque  -----
            if (char === "*" && nextChar === "/") {
                inBlockComment = false;
                cursor += 2;

                continue;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena simple  -----
        if (inSingle) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena simple  -----
            else if (char === "'") {
                inSingle = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena doble  -----
        if (inDouble) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena doble  -----
            else if (char === '"') {
                inDouble = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  plantilla  -----
        if (inTemplate) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
                cursor += 1;

                continue;
            }

            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
                cursor += 1;

                continue;
            }

            //  -----  cerrar plantilla  -----
            if (char === "`") {
                inTemplate = false;
                cursor += 1;

                continue;
            }

            //  -----  entrar en la interpolación  -----
            if (char === "$" && nextChar === "{") {
                templateMarks.push(brace);
                inTemplate = false;
                brace += 1;
                cursor += 2;

                continue;
            }

            cursor += 1;

            continue;
        }

        //  -----  cerrar interpolación  -----
        if (
            char === "}" &&
            templateMarks.length > 0 &&
            brace - 1 === templateMarks[templateMarks.length - 1]
        ) {
            brace -= 1;
            templateMarks.pop();
            inTemplate = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir comentario de línea  -----
        if (char === "/" && nextChar === "/") {
            inLineComment = true;
            cursor += 2;

            continue;
        }

        //  -----  abrir comentario de bloque  -----
        if (char === "/" && nextChar === "*") {
            inBlockComment = true;
            cursor += 2;

            continue;
        }

        //  -----  abrir cadena simple  -----
        if (char === "'") {
            inSingle = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir cadena doble  -----
        if (char === '"') {
            inDouble = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir plantilla  -----
        if (char === "`") {
            inTemplate = true;
            cursor += 1;

            continue;
        }

        //  -----  punto y coma al nivel de la sentencia  -----
        if (
            char === ";" &&
            brace === braceDepth &&
            paren === 0 &&
            bracket === 0 &&
            templateMarks.length === 0
        ) {
            //  -----  devolver la posición tras el punto y coma  -----
            return cursor + 1;
        }

        //  -----  abrir llave  -----
        if (char === "{") {
            //  -----  el bloque pertenece a esta sentencia  -----
            if (brace === braceDepth && paren === 0 && bracket === 0) {
                openedBlock = true;
            }

            brace += 1;
        }
        //  -----  cerrar llave  -----
        else if (char === "}") {
            brace -= 1;

            //  -----  cierre del bloque de una función sin punto y coma  -----
            if (
                openedBlock &&
                brace === braceDepth &&
                paren === 0 &&
                bracket === 0 &&
                templateMarks.length === 0
            ) {
                /** @type {number} - `siguiente carácter tras el bloque` */
                const afterBlock = skipSpaceAndComments(source, cursor + 1);

                //  -----  incluir el punto y coma si existe  -----
                if (source[afterBlock] === ";") {
                    //  -----  devolver la posición tras el punto y coma  -----
                    return afterBlock + 1;
                }

                //  -----  devolver la posición tras la llave  -----
                return cursor + 1;
            }
        }
        //  -----  abrir paréntesis  -----
        else if (char === "(") {
            paren += 1;
        }
        //  -----  cerrar paréntesis  -----
        else if (char === ")") {
            paren -= 1;
        }
        //  -----  abrir corchete  -----
        else if (char === "[") {
            bracket += 1;
        }
        //  -----  cerrar corchete  -----
        else if (char === "]") {
            bracket -= 1;
        }

        cursor += 1;
    }

    //  -----  la sentencia llega hasta el final del archivo  -----
    return source.length;
}

/**
 * ---------------------------------------------
 * -----  `fixDeclarationSpacing(source)`  -----
 * ---------------------------------------------
 * Deja tres líneas en blanco entre función y función, variable y función, función y variable, y alrededor de cada interfaz.
 * @param {string} source - Contenido del archivo.
 * @returns {string} - Contenido con el espaciado de declaraciones aplicado.
 */
function fixDeclarationSpacing(source) {
    /** @type {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }[]} - `declaraciones del archivo` */
    const declarations = collectDeclarations(source);

    /** @type {string} - `contenido con los huecos ya reescritos` */
    let result = source;

    //  -----  reescribir desde el final para conservar los índices anteriores  -----
    for (
        /** @type {number} */ let index = declarations.length - 1;
        index >= 1;
        index -= 1
    ) {
        /** @type {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }} - `declaración anterior` */
        const previous = declarations[index - 1];

        /** @type {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }} - `declaración actual` */
        const current = declarations[index];

        //  -----  solo separar declaraciones hermanas  -----
        if (previous.depth !== current.depth) {
            continue;
        }

        /** @type {number} - `inicio del comentario pegado a la declaración actual` */
        const currentLead = leadStart(source, current.start);

        //  -----  el comentario no puede solaparse con la declaración anterior  -----
        if (currentLead < previous.end) {
            continue;
        }

        /** @type {string} - `texto entre las dos declaraciones` */
        const gap = source.slice(previous.end, currentLead);

        //  -----  no hay solo espacio: hay otra sentencia en medio  -----
        if (!/^\s*$/.test(gap)) {
            continue;
        }

        /** @type {boolean} - `true si el par pide tres líneas en blanco` */
        const needsThreeLines =
            previous.kind === "iface" ||
            current.kind === "iface" ||
            (previous.kind === "fn" && current.kind === "fn") ||
            (previous.kind === "var" && current.kind === "fn") ||
            (previous.kind === "fn" && current.kind === "var");

        //  -----  este par no cambia de espaciado  -----
        if (!needsThreeLines) {
            continue;
        }

        result =
            result.slice(0, previous.end) +
            "\n\n\n\n" +
            result.slice(currentLead);
    }

    //  -----  devolver el contenido separado  -----
    return result;
}

/**
 * --------------------------------------------------
 * -----  `fixLeadingBlankInFunctions(source)`  -----
 * --------------------------------------------------
 * Deja una línea en blanco al inicio y al final de cada función, defineAction y defineConfig.
 * @param {string} source - Contenido del archivo.
 * @returns {string} - Contenido con la línea en blanco inicial de cada función.
 */
function fixLeadingBlankInFunctions(source) {
    /** @type {number[]} - `posiciones donde insertar el salto inicial` */
    const inserts = [];

    /** @type {number} - `índice de lectura` */
    let cursor = 0;

    /** @type {number} - `profundidad de paréntesis` */
    let parenDepth = 0;

    /** @type {number} - `profundidad de corchetes` */
    let bracketDepth = 0;

    /** @type {boolean} - `true dentro de un comentario de línea` */
    let inLineComment = false;

    /** @type {boolean} - `true dentro de un comentario de bloque` */
    let inBlockComment = false;

    /** @type {boolean} - `true dentro de una cadena simple` */
    let inSingle = false;

    /** @type {boolean} - `true dentro de una cadena doble` */
    let inDouble = false;

    /** @type {boolean} - `true dentro de una plantilla` */
    let inTemplate = false;

    /** @type {boolean} - `true si el carácter anterior escapa el actual` */
    let escaped = false;

    /** @type {number[]} - `profundidad de llaves al abrir cada interpolación` */
    const templateMarks = [];

    /** @type {number} - `profundidad de llaves` */
    let braceDepth = 0;

    /** @type {number[]} - `profundidad de cada cuerpo de función abierto` */
    const functionDepths = [];

    /** @type {boolean} - `true si la siguiente llave abre el cuerpo de una flecha` */
    let expectArrowBrace = false;

    /** @type {boolean} - `true si la siguiente llave a nivel de sentencia abre un function` */
    let expectFunctionBrace = false;

    /** @type {boolean} - `true si la siguiente llave abre defineAction o defineConfig` */
    let expectConfigBrace = false;

    //  -----  recorrer el archivo  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        /** @type {string} - `carácter siguiente` */
        const nextChar = source[cursor + 1] ?? "";

        //  -----  comentario de línea  -----
        if (inLineComment) {
            //  -----  el salto de línea cierra el comentario  -----
            if (char === "\n") {
                inLineComment = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  comentario de bloque  -----
        if (inBlockComment) {
            //  -----  cerrar comentario de bloque  -----
            if (char === "*" && nextChar === "/") {
                inBlockComment = false;
                cursor += 2;

                continue;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena simple  -----
        if (inSingle) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena simple  -----
            else if (char === "'") {
                inSingle = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena doble  -----
        if (inDouble) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena doble  -----
            else if (char === '"') {
                inDouble = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  plantilla  -----
        if (inTemplate) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
                cursor += 1;

                continue;
            }

            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
                cursor += 1;

                continue;
            }

            //  -----  cerrar plantilla  -----
            if (char === "`") {
                inTemplate = false;
                cursor += 1;

                continue;
            }

            //  -----  entrar en la interpolación  -----
            if (char === "$" && nextChar === "{") {
                templateMarks.push(braceDepth);
                inTemplate = false;
                braceDepth += 1;
                cursor += 2;

                continue;
            }

            cursor += 1;

            continue;
        }

        //  -----  cerrar interpolación  -----
        if (
            char === "}" &&
            templateMarks.length > 0 &&
            braceDepth - 1 === templateMarks[templateMarks.length - 1]
        ) {
            braceDepth -= 1;
            templateMarks.pop();
            inTemplate = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir comentario de línea  -----
        if (char === "/" && nextChar === "/") {
            inLineComment = true;
            cursor += 2;

            continue;
        }

        //  -----  abrir comentario de bloque  -----
        if (char === "/" && nextChar === "*") {
            inBlockComment = true;
            cursor += 2;

            continue;
        }

        //  -----  abrir cadena simple  -----
        if (char === "'") {
            inSingle = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir cadena doble  -----
        if (char === '"') {
            inDouble = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir plantilla  -----
        if (char === "`") {
            inTemplate = true;
            cursor += 1;

            continue;
        }

        //  -----  marcar el cuerpo de una función flecha  -----
        if (char === "=" && nextChar === ">") {
            expectArrowBrace = true;
            cursor += 2;

            continue;
        }

        //  -----  marcar el cuerpo de una función clásica  -----
        if (
            source.startsWith("function", cursor) &&
            !/[A-Za-z0-9_$]/.test(source[cursor - 1] ?? "") &&
            !/[A-Za-z0-9_$]/.test(source[cursor + 8] ?? "")
        ) {
            expectFunctionBrace = true;
            cursor += 8;

            continue;
        }

        //  -----  marcar el objeto de defineAction o defineConfig  -----
        if (
            (source.startsWith("defineAction", cursor) ||
                source.startsWith("defineConfig", cursor)) &&
            !/[A-Za-z0-9_$]/.test(source[cursor - 1] ?? "")
        ) {
            /** @type {number} - `largo del nombre detectado` */
            const nameLength = source.startsWith("defineAction", cursor)
                ? "defineAction".length
                : "defineConfig".length;

            //  -----  el nombre termina en un límite de identificador  -----
            if (!/[A-Za-z0-9_$]/.test(source[cursor + nameLength] ?? "")) {
                expectConfigBrace = true;
                cursor += nameLength;

                //  -----  seguir después del nombre  -----
                continue;
            }
        }

        //  -----  llave que puede abrir un cuerpo de función  -----
        if (char === "{") {
            /** @type {boolean} - `true si esta llave abre el cuerpo de una función` */
            const opensFunction =
                expectArrowBrace ||
                expectConfigBrace ||
                (expectFunctionBrace &&
                    parenDepth === 0 &&
                    bracketDepth === 0 &&
                    templateMarks.length === 0);

            //  -----  la flecha no iba seguida de un bloque  -----
            if (!opensFunction && expectArrowBrace) {
                expectArrowBrace = false;
            }

            //  -----  consumir la llave de la función clásica  -----
            if (opensFunction && expectFunctionBrace) {
                expectFunctionBrace = false;
            }

            //  -----  consumir la llave de la flecha  -----
            if (opensFunction && expectArrowBrace) {
                expectArrowBrace = false;
            }

            //  -----  consumir la llave de defineAction o defineConfig  -----
            if (opensFunction && expectConfigBrace) {
                expectConfigBrace = false;
            }

            //  -----  insertar el salto si el cuerpo ya tiene instrucciones  -----
            if (opensFunction) {
                /** @type {number} - `primer carácter tras la llave` */
                let afterBrace = cursor + 1;

                //  -----  ignorar espacios en la misma línea  -----
                while (
                    source[afterBrace] === " " ||
                    source[afterBrace] === "\t"
                ) {
                    afterBrace += 1;
                }

                //  -----  el cuerpo está en las líneas siguientes  -----
                if (source[afterBrace] === "\n") {
                    /** @type {number} - `primer carácter de la línea siguiente` */
                    let nextLine = afterBrace + 1;

                    //  -----  ignorar la indentación de esa línea  -----
                    while (
                        source[nextLine] === " " ||
                        source[nextLine] === "\t"
                    ) {
                        nextLine += 1;
                    }

                    //  -----  añadir el salto solo si falta y el cuerpo no está vacío  -----
                    if (source[nextLine] !== "\n" && source[nextLine] !== "}") {
                        inserts.push(afterBrace + 1);
                    }
                }
            }

            braceDepth += 1;

            //  -----  recordar la profundidad del cuerpo de la función  -----
            if (opensFunction) {
                functionDepths.push(braceDepth);
            }

            cursor += 1;

            continue;
        }

        //  -----  un token distinto de la llave anula la flecha pendiente  -----
        if (!/\s/.test(char) && expectArrowBrace) {
            expectArrowBrace = false;
        }

        //  -----  un token distinto del paréntesis anula el objeto pendiente  -----
        if (!/\s/.test(char) && char !== "(" && expectConfigBrace) {
            expectConfigBrace = false;
        }

        //  -----  abrir paréntesis  -----
        if (char === "(") {
            parenDepth += 1;
        }
        //  -----  cerrar paréntesis  -----
        else if (char === ")") {
            parenDepth -= 1;
        }
        //  -----  abrir corchete  -----
        else if (char === "[") {
            bracketDepth += 1;
        }
        //  -----  cerrar corchete  -----
        else if (char === "]") {
            bracketDepth -= 1;
        }
        //  -----  cerrar llave que no es interpolación  -----
        else if (char === "}") {
            //  -----  esta llave cierra el cuerpo de una función  -----
            if (
                functionDepths.length > 0 &&
                braceDepth === functionDepths[functionDepths.length - 1]
            ) {
                functionDepths.pop();

                /** @type {number} - `cursor hacia atrás desde la llave de cierre` */
                let beforeBrace = cursor - 1;

                //  -----  ignorar la indentación de la llave  -----
                while (
                    beforeBrace >= 0 &&
                    (source[beforeBrace] === " " ||
                        source[beforeBrace] === "\t")
                ) {
                    beforeBrace -= 1;
                }

                //  -----  la llave está al principio de su línea  -----
                if (source[beforeBrace] === "\n") {
                    /** @type {number} - `inicio de la línea anterior` */
                    const previousLineStart =
                        source.lastIndexOf("\n", beforeBrace - 1) + 1;

                    /** @type {string} - `texto de la línea anterior` */
                    const previousLine = source.slice(
                        previousLineStart,
                        beforeBrace,
                    );

                    //  -----  dejar el salto si la última instrucción no lo tiene  -----
                    if (
                        previousLine.trim() !== "" &&
                        !previousLine.trim().endsWith("{")
                    ) {
                        inserts.push(beforeBrace + 1);
                    }
                }
            }

            braceDepth -= 1;
        }

        cursor += 1;
    }

    /** @type {string} - `contenido con los saltos iniciales ya insertados` */
    let result = source;

    //  -----  insertar desde el final para conservar los índices anteriores  -----
    for (
        /** @type {number} */ let index = inserts.length - 1;
        index >= 0;
        index -= 1
    ) {
        /** @type {number} - `posición del salto a insertar` */
        const insertAt = inserts[index];

        result = result.slice(0, insertAt) + "\n" + result.slice(insertAt);
    }

    //  -----  devolver el contenido con el salto inicial de cada función  -----
    return result;
}

/**
 * ---------------------------------------------
 * -----  `fixTryCatchSpacing(content)`  -----
 * ---------------------------------------------
 * Deja una línea en blanco debajo de las etiquetas try, catch y finally, y otra entre el cierre del bloque y su etiqueta.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido con los saltos de try, catch y finally.
 */
function fixTryCatchSpacing(content) {
    /** @type {string[]} - `líneas del archivo` */
    const lines = content.split("\n");

    //  -----  separar la llave de cierre de la etiqueta pegada a ella  -----
    for (
        /** @type {number} */ let index = lines.length - 1;
        index >= 0;
        index -= 1
    ) {
        /** @type {RegExpMatchArray | null} - `llave y etiqueta en la misma línea` */
        const joined = lines[index].match(
            /^(\s*)\}\s*((?:catch|finally)\b[\s\S]*)$/,
        );

        //  -----  la línea no pega el cierre con catch ni con finally  -----
        if (!joined) {
            continue;
        }

        //  -----  partir la línea en dos, con la misma sangría  -----
        lines.splice(index, 1, `${joined[1]}}`, `${joined[1]}${joined[2]}`);
    }

    /** @type {number[]} - `posiciones donde insertar el salto debajo de la etiqueta` */
    const afterTagInserts = [];

    //  -----  buscar las etiquetas try, catch y finally que abren bloque  -----
    for (
        /** @type {number} */ let index = 0;
        index < lines.length;
        index += 1
    ) {
        /** @type {string} - `línea sin sangría` */
        const trimmed = lines[index].trim();

        //  -----  solo interesan las etiquetas que abren un bloque  -----
        if (
            !/^(?:try|catch|finally)\b/.test(trimmed) ||
            !trimmed.endsWith("{")
        ) {
            continue;
        }

        /** @type {string | undefined} - `línea siguiente a la etiqueta` */
        const nextLine = lines[index + 1];

        //  -----  sin línea siguiente o bloque vacío: no hay nada que separar  -----
        if (nextLine === undefined || nextLine.trim() === "}") {
            continue;
        }

        //  -----  el salto ya está puesto  -----
        if (nextLine.trim() === "") {
            continue;
        }

        //  -----  anotar la posición del salto  -----
        afterTagInserts.push(index + 1);
    }

    //  -----  insertar los saltos desde el final para conservar los índices  -----
    for (
        /** @type {number} */ let index = afterTagInserts.length - 1;
        index >= 0;
        index -= 1
    ) {
        lines.splice(afterTagInserts[index], 0, "");
    }

    /** @type {number[]} - `posiciones donde separar el cierre del bloque y su etiqueta` */
    const beforeTagInserts = [];

    //  -----  buscar las etiquetas catch y finally para separarlas de su cierre  -----
    for (
        /** @type {number} */ let index = 0;
        index < lines.length;
        index += 1
    ) {
        /** @type {string} - `línea sin sangría` */
        const trimmed = lines[index].trim();

        //  -----  solo interesan las etiquetas que abren un bloque  -----
        if (!/^(?:catch|finally)\b/.test(trimmed) || !trimmed.endsWith("{")) {
            continue;
        }

        /** @type {number} - `primera línea del comentario que documenta la etiqueta` */
        let tagStart = index;

        //  -----  subir por el comentario pegado a la etiqueta  -----
        while (tagStart > 0 && isCommentLine(lines[tagStart - 1])) {
            tagStart -= 1;
        }

        /** @type {string | undefined} - `línea anterior al bloque de la etiqueta` */
        const aboveLine = lines[tagStart - 1];

        //  -----  el salto solo hace falta si arriba cierra el bloque del try  -----
        if (aboveLine === undefined || aboveLine.trim() !== "}") {
            continue;
        }

        //  -----  anotar la posición del salto  -----
        beforeTagInserts.push(tagStart);
    }

    //  -----  insertar los saltos desde el final para conservar los índices  -----
    for (
        /** @type {number} */ let index = beforeTagInserts.length - 1;
        index >= 0;
        index -= 1
    ) {
        lines.splice(beforeTagInserts[index], 0, "");
    }

    //  -----  devolver el contenido con los saltos aplicados  -----
    return lines.join("\n");
}

/**
 * ------------------------------------------------
 * -----  `interfaceBodyOpen(source, start)`  -----
 * ------------------------------------------------
 * Localiza la llave que abre el cuerpo de una interfaz.
 * @param {string} source - Contenido del archivo.
 * @param {number} start - Índice de la palabra interface.
 * @returns {number} - Índice de la llave, o -1 si no hay cuerpo.
 */
function interfaceBodyOpen(source, start) {
    /** @type {number} - `índice de lectura` */
    let cursor = start;

    /** @type {number} - `profundidad de genéricos` */
    let angle = 0;

    /** @type {number} - `profundidad de paréntesis` */
    let paren = 0;

    //  -----  buscar la llave del cuerpo  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        //  -----  abrir genérico  -----
        if (char === "<") {
            angle += 1;
        }
        //  -----  cerrar genérico  -----
        else if (char === ">") {
            angle -= 1;
        }
        //  -----  abrir paréntesis  -----
        else if (char === "(") {
            paren += 1;
        }
        //  -----  cerrar paréntesis  -----
        else if (char === ")") {
            paren -= 1;
        }
        //  -----  llave del cuerpo  -----
        else if (char === "{" && angle === 0 && paren === 0) {
            //  -----  devolver el índice de la llave  -----
            return cursor;
        }
        //  -----  la interfaz no tiene cuerpo  -----
        else if (char === ";" && angle === 0 && paren === 0) {
            //  -----  no hay llave  -----
            return -1;
        }

        cursor += 1;
    }

    //  -----  no se encontró el cuerpo  -----
    return -1;
}

/**
 * ---------------------------------------------
 * -----  `fixInterfaceBodyBlank(source)`  -----
 * ---------------------------------------------
 * Deja una línea en blanco tras la llave que abre cada interfaz.
 * @param {string} source - Contenido del archivo.
 * @returns {string} - Contenido con el salto inicial de cada interfaz.
 */
function fixInterfaceBodyBlank(source) {
    /** @type {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }[]} - `interfaces del archivo` */
    const interfaces = collectDeclarations(source).filter((declaration) => {

        //  -----  quedarse solo con las interfaces  -----
        return declaration.kind === "iface";

    });

    /** @type {number[]} - `índices donde insertar el salto` */
    const inserts = [];

    //  -----  revisar el cuerpo de cada interfaz  -----
    for (const declaration of interfaces) {
        /** @type {number} - `llave que abre el cuerpo` */
        const open = interfaceBodyOpen(source, declaration.start);

        //  -----  sin cuerpo no hay salto que añadir  -----
        if (open < 0) {
            continue;
        }

        /** @type {number} - `primer carácter tras la llave` */
        let next = open + 1;

        //  -----  el cuerpo está en la misma línea  -----
        if (source[next] !== "\n") {
            continue;
        }

        /** @type {number} - `inicio de la línea siguiente` */
        const afterNewline = next + 1;

        //  -----  añadir el salto si falta y el cuerpo no está vacío  -----
        if (source[afterNewline] !== "\n" && source[afterNewline] !== "}") {
            inserts.push(afterNewline);
        }
    }

    /** @type {string} - `contenido con los saltos ya insertados` */
    let result = source;

    //  -----  insertar desde el final para conservar los índices  -----
    for (
        /** @type {number} */ let index = inserts.length - 1;
        index >= 0;
        index -= 1
    ) {
        /** @type {number} - `posición del salto` */
        const insertAt = inserts[index];

        result = result.slice(0, insertAt) + "\n" + result.slice(insertAt);
    }

    //  -----  devolver el contenido con el salto inicial de cada interfaz  -----
    return result;
}

/**
 * -------------------------------------------
 * -----  `fixInterfaceMargins(source)`  -----
 * -------------------------------------------
 * Deja tres líneas en blanco antes y después de cada interfaz.
 * @param {string} source - Contenido del archivo.
 * @returns {string} - Contenido con el margen de cada interfaz.
 */
function fixInterfaceMargins(source) {
    /** @type {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }[]} - `interfaces del archivo` */
    const interfaces = collectDeclarations(source).filter((declaration) => {

        //  -----  quedarse solo con las interfaces  -----
        return declaration.kind === "iface";

    });

    /** @type {{ start: number, end: number }[]} - `huecos de espacio que hay que dejar en tres líneas` */
    const gaps = [];

    //  -----  anotar el espacio anterior y posterior de cada interfaz  -----
    for (const declaration of interfaces) {
        /** @type {number} - `inicio del comentario de la interfaz` */
        const lead = leadStart(source, declaration.start);

        /** @type {number} - `fin del contenido anterior` */
        let before = lead;

        //  -----  retroceder por el espacio que precede a la interfaz  -----
        while (before > 0 && /\s/.test(source[before - 1])) {
            before -= 1;
        }

        //  -----  hay contenido antes de la interfaz  -----
        if (before > 0 && before < lead) {
            gaps.push({
                start: before,
                end: lead,
            });
        }

        /** @type {number} - `inicio del contenido posterior` */
        let after = declaration.end;

        //  -----  avanzar por el espacio que sigue a la interfaz  -----
        while (after < source.length && /\s/.test(source[after])) {
            after += 1;
        }

        //  -----  hay contenido después de la interfaz  -----
        if (after < source.length && after > declaration.end) {
            gaps.push({
                start: declaration.end,
                end: after,
            });
        }
    }

    /** @type {{ start: number, end: number }[]} - `huecos unidos cuando se solapan` */
    const merged = [];

    //  -----  unir huecos que describen el mismo espacio  -----
    for (const gap of gaps.sort((left, right) => left.start - right.start)) {
        /** @type {{ start: number, end: number } | undefined} - `último hueco ya unido` */
        const last = merged.at(-1);

        //  -----  ampliar el hueco anterior si se tocan  -----
        if (last && gap.start <= last.end) {
            last.end = Math.max(last.end, gap.end);

            continue;
        }

        merged.push({
            start: gap.start,
            end: gap.end,
        });
    }

    /** @type {string} - `contenido con los márgenes ya reescritos` */
    let result = source;

    //  -----  reescribir desde el final para conservar los índices  -----
    for (
        /** @type {number} */ let index = merged.length - 1;
        index >= 0;
        index -= 1
    ) {
        /** @type {{ start: number, end: number }} - `hueco a normalizar` */
        const gap = merged[index];

        result =
            result.slice(0, gap.start) + "\n\n\n\n" + result.slice(gap.end);
    }

    //  -----  devolver el contenido con tres líneas alrededor de cada interfaz  -----
    return result;
}

/**
 * ------------------------------------------
 * -----  `isDescriptionComment(line)`  -----
 * ------------------------------------------
 * Indica si la línea es un comentario que describe la instrucción siguiente.
 * @param {string} line - Línea del archivo.
 * @returns {boolean} - True si la línea es un comentario descriptivo.
 */
function isDescriptionComment(line) {
    /** @type {string} - `línea sin sangría` */
    const trimmed = line.trim();

    //  -----  comentario de variable en una sola línea  -----
    if (trimmed.startsWith("/**") && trimmed.endsWith("*/")) {
        //  -----  la línea documenta la instrucción de abajo  -----
        return true;
    }

    //  -----  comentario de instrucción con cinco guiones  -----
    if (/^\/\/\s*-----/.test(trimmed)) {
        //  -----  la línea documenta la instrucción de abajo  -----
        return true;
    }

    //  -----  la línea no es un comentario descriptivo  -----
    return false;
}

/**
 * -----------------------------------
 * -----  `isCommentLine(line)`  -----
 * -----------------------------------
 * Indica si la línea pertenece a un comentario.
 * @param {string} line - Línea del archivo.
 * @returns {boolean} - True si la línea es un comentario.
 */
function isCommentLine(line) {
    /** @type {string} - `línea sin sangría` */
    const trimmed = line.trim();

    //  -----  comentario de línea, de bloque o continuación de banner  -----
    return (
        trimmed.startsWith("//") ||
        trimmed.startsWith("/*") ||
        trimmed.startsWith("*") ||
        trimmed.startsWith("*/")
    );
}

/**
 * --------------------------------------------------------
 * -----  `fixBlankAfterDescriptionComment(content)`  -----
 * --------------------------------------------------------
 * Pega el comentario descriptivo a la instrucción, sin línea en blanco.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido con el comentario pegado a la instrucción.
 */
function fixBlankAfterDescriptionComment(content) {
    /** @type {string[]} - `contenido del archivo dividido por líneas` */
    const lines = content.split("\n");

    /** @type {string[]} - `líneas acumuladas del resultado formateado` */
    const result = [];

    //  -----  recorrer cada línea del archivo  -----
    for (
        /** @type {number} */ let index = 0;
        index < lines.length;
        index += 1
    ) {
        /** @type {string} - `línea actual` */
        const line = lines[index];

        //  -----  una línea en blanco puede separar el comentario de la instrucción  -----
        if (line.trim() === "" && result.length > 0) {
            /** @type {string} - `última línea ya conservada` */
            const previousLine = result[result.length - 1];

            //  -----  el comentario descriptivo no lleva espacio antes de la instrucción  -----
            if (isDescriptionComment(previousLine)) {
                /** @type {number} - `índice de la siguiente línea con texto` */
                let lookAhead = index + 1;

                //  -----  saltar el resto de líneas en blanco  -----
                while (
                    lookAhead < lines.length &&
                    lines[lookAhead].trim() === ""
                ) {
                    lookAhead += 1;
                }

                /** @type {string | undefined} - `siguiente línea con texto` */
                const upcomingLine = lines[lookAhead];

                //  -----  la instrucción va pegada al comentario  -----
                if (
                    upcomingLine !== undefined &&
                    !isCommentLine(upcomingLine)
                ) {
                    //  -----  descartar la línea en blanco  -----
                    continue;
                }
            }
        }

        //  -----  conservar la línea  -----
        result.push(line);
    }

    //  -----  unir líneas y devolver el contenido  -----
    return result.join("\n");
}

/**
 * ---------------------------------------------------
 * -----  `fixAstroScriptLeadingBlank(content)`  -----
 * ---------------------------------------------------
 * Deja una línea en blanco al abrir cada función y cada listener del script.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido con el salto inicial en las funciones del script.
 */
function fixAstroScriptLeadingBlank(content) {
    //  -----  aplicar el salto inicial dentro de cada etiqueta script  -----
    return content.replace(
        /<script\b([^>]*)>([\s\S]*?)<\/script>/g,
        (
            /** @type {string} */ _match,
            /** @type {string} */ attrs,
            /** @type {string} */ body,
        ) => {

            //  -----  reconstruir el script con el salto de las funciones  -----
            return `<script${attrs}>${fixLeadingBlankInFunctions(body)}</script>`;

        },
    );
}

/**
 * ---------------------------------------------------
 * -----  `fixAstroTemplateTagSpacing(content)`  -----
 * ---------------------------------------------------
 * Deja tres líneas en blanco encima de script y style, una bajo style y una antes de cada cierre.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido con los saltos de script y style.
 */
function fixAstroTemplateTagSpacing(content) {
    /** @type {RegExpMatchArray | null} - `frontmatter del archivo astro` */
    const frontmatterMatch = content.match(/^---\n[\s\S]*?\n---\n/);

    /** @type {string} - `frontmatter, con su salto final` */
    const head = frontmatterMatch ? frontmatterMatch[0] : "";

    /** @type {string} - `plantilla que sigue al frontmatter` */
    const template = content.slice(head.length);

    /** @type {string[]} - `líneas de la plantilla` */
    const lines = template.split("\n");

    /** @type {string[]} - `plantilla con los saltos ya puestos` */
    const result = [];

    //  -----  recorrer la plantilla  -----
    for (
        /** @type {number} */ let index = 0;
        index < lines.length;
        index += 1
    ) {
        /** @type {string} - `línea actual` */
        const line = lines[index];

        //  -----  una etiqueta script o style abre un bloque  -----
        if (/^\s*<(?:script|style)\b/.test(line)) {
            //  -----  quitar los saltos que ya había encima  -----
            while (
                result.length > 0 &&
                result[result.length - 1].trim() === ""
            ) {
                //  -----  descartar el salto previo  -----
                result.pop();
            }

            //  -----  dejar tres saltos encima de la etiqueta  -----
            result.push("", "", "");
        }

        //  -----  el cierre de script o style lleva un salto antes  -----
        if (/^\s*<\/(?:script|style)>\s*$/.test(line)) {
            //  -----  quitar los saltos que ya había antes del cierre  -----
            while (
                result.length > 0 &&
                result[result.length - 1].trim() === ""
            ) {
                //  -----  descartar el salto previo  -----
                result.pop();
            }

            //  -----  dejar un salto antes de la etiqueta de cierre  -----
            result.push("");
        }

        //  -----  conservar la línea  -----
        result.push(line);

        //  -----  la etiqueta style ya cerró en esta línea  -----
        if (/^\s*<style\b[^>]*>\s*$/.test(line)) {
            //  -----  saltar los saltos que ya había debajo  -----
            while (index + 1 < lines.length && lines[index + 1].trim() === "") {
                //  -----  avanzar hasta el contenido del style  -----
                index += 1;
            }

            //  -----  dejar un salto justo debajo de la etiqueta  -----
            result.push("");
        }
    }

    //  -----  devolver el archivo con los saltos de script y style  -----
    return head + result.join("\n");
}

/**
 * ------------------------------------------
 * -----  `lineIndexAt(source, index)`  -----
 * ------------------------------------------
 * Devuelve la línea que contiene un índice del texto.
 * @param {string} source - Texto completo.
 * @param {number} index - Índice del carácter.
 * @returns {number} - Línea del carácter, empezando en cero.
 */
function lineIndexAt(source, index) {
    //  -----  contar los saltos que hay antes del índice  -----
    return source.slice(0, index).split("\n").length - 1;
}

/**
 * ---------------------------------------------
 * -----  `readOpeningTag(source, start)`  -----
 * ---------------------------------------------
 * Lee una etiqueta de apertura y dice si se cierra sola.
 * @param {string} source - Plantilla del archivo.
 * @param {number} start - Índice del `<` de apertura.
 * @returns {{ end: number, selfClosing: boolean } | null} - Cierre de la apertura, o null.
 */
function readOpeningTag(source, start) {
    /** @type {number} - `índice del carácter actual` */
    let index = start + 1;

    /** @type {string} - `comilla abierta, si hay una` */
    let quote = "";

    /** @type {number} - `llaves abiertas de una expresión` */
    let braces = 0;

    //  -----  avanzar hasta el cierre de la etiqueta de apertura  -----
    while (index < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[index];

        //  -----  una comilla se lee hasta su pareja  -----
        if (quote) {
            //  -----  saltar el carácter escapado  -----
            if (char === "\\") {
                //  -----  avanzar dos posiciones  -----
                index += 2;

                //  -----  seguir dentro de la comilla  -----
                continue;
            }

            //  -----  cerrar la comilla  -----
            if (char === quote) {
                //  -----  volver al texto normal  -----
                quote = "";
            }

            //  -----  avanzar un carácter  -----
            index += 1;

            //  -----  seguir leyendo  -----
            continue;
        }

        //  -----  abrir una comilla  -----
        if (char === '"' || char === "'" || char === "`") {
            //  -----  recordar qué comilla se abrió  -----
            quote = char;

            //  -----  avanzar un carácter  -----
            index += 1;

            //  -----  seguir leyendo  -----
            continue;
        }

        //  -----  una llave abre una expresión  -----
        if (char === "{") {
            //  -----  anotar la expresión abierta  -----
            braces += 1;

            //  -----  avanzar un carácter  -----
            index += 1;

            //  -----  seguir leyendo  -----
            continue;
        }

        //  -----  una llave cierra una expresión  -----
        if (char === "}") {
            //  -----  cerrar la expresión sin pasar de cero  -----
            braces = Math.max(0, braces - 1);

            //  -----  avanzar un carácter  -----
            index += 1;

            //  -----  seguir leyendo  -----
            continue;
        }

        //  -----  el `>` fuera de una expresión cierra la apertura  -----
        if (braces === 0 && char === ">") {
            /** @type {number} - `índice del carácter previo que no es espacio` */
            let lookBehind = index - 1;

            //  -----  ignorar espacios antes del cierre  -----
            while (lookBehind > start && /\s/.test(source[lookBehind])) {
                //  -----  retroceder un carácter  -----
                lookBehind -= 1;
            }

            //  -----  devolver el cierre y si la etiqueta se cierra sola  -----
            return {
                end: index,
                selfClosing: source[lookBehind] === "/",
            };
        }

        //  -----  avanzar un carácter  -----
        index += 1;
    }

    //  -----  la apertura no tiene cierre  -----
    return null;
}

/**
 * ----------------------------------------------------------
 * -----  `findClosingTag(source, tagName, fromIndex)`  -----
 * ----------------------------------------------------------
 * Busca el cierre que corresponde a una etiqueta ya abierta.
 * @param {string} source - Plantilla del archivo.
 * @param {string} tagName - Nombre de la etiqueta.
 * @param {number} fromIndex - Índice donde empieza el interior.
 * @returns {number | null} - Índice del `<` de cierre, o null.
 */
function findClosingTag(source, tagName, fromIndex) {
    /** @type {string} - `nombre escapado para la expresión regular` */
    const escapedName = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    /** @type {RegExp} - `apertura de la misma etiqueta` */
    const openPattern = new RegExp(`^<${escapedName}(?=[\\s>/])`);

    /** @type {RegExp} - `cierre de la misma etiqueta` */
    const closePattern = new RegExp(`^</${escapedName}(?=[\\s>])`);

    /** @type {number} - `índice del carácter actual` */
    let index = fromIndex;

    /** @type {number} - `etiquetas de este nombre que siguen abiertas` */
    let depth = 1;

    /** @type {string} - `comilla abierta, si hay una` */
    let quote = "";

    //  -----  recorrer el interior hasta el cierre de la etiqueta  -----
    while (index < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[index];

        //  -----  una comilla se lee hasta su pareja  -----
        if (quote) {
            //  -----  saltar el carácter escapado  -----
            if (char === "\\") {
                //  -----  avanzar dos posiciones  -----
                index += 2;

                //  -----  seguir dentro de la comilla  -----
                continue;
            }

            //  -----  cerrar la comilla  -----
            if (char === quote) {
                //  -----  volver al texto normal  -----
                quote = "";
            }

            //  -----  avanzar un carácter  -----
            index += 1;

            //  -----  seguir leyendo  -----
            continue;
        }

        //  -----  abrir una comilla  -----
        if (char === '"' || char === "'" || char === "`") {
            //  -----  recordar qué comilla se abrió  -----
            quote = char;

            //  -----  avanzar un carácter  -----
            index += 1;

            //  -----  seguir leyendo  -----
            continue;
        }

        //  -----  saltar un comentario html  -----
        if (source.startsWith("<!--", index)) {
            /** @type {number} - `fin del comentario` */
            const commentEnd = source.indexOf("-->", index + 4);

            //  -----  el comentario no termina  -----
            if (commentEnd === -1) {
                //  -----  no hay cierre fiable  -----
                return null;
            }

            //  -----  continuar después del comentario  -----
            index = commentEnd + 3;

            //  -----  seguir leyendo  -----
            continue;
        }

        //  -----  un carácter que no abre etiqueta  -----
        if (char !== "<") {
            //  -----  avanzar un carácter  -----
            index += 1;

            //  -----  seguir leyendo  -----
            continue;
        }

        /** @type {string} - `texto desde este `<`` */
        const rest = source.slice(index);

        //  -----  un cierre de esta etiqueta baja la profundidad  -----
        if (closePattern.test(rest)) {
            //  -----  cerrar una etiqueta de este nombre  -----
            depth -= 1;

            //  -----  este es el cierre que buscamos  -----
            if (depth === 0) {
                //  -----  devolver el índice del cierre  -----
                return index;
            }

            /** @type {number} - `fin de esta etiqueta de cierre` */
            const tagEnd = source.indexOf(">", index);

            //  -----  continuar después de este cierre  -----
            index = tagEnd === -1 ? source.length : tagEnd + 1;

            //  -----  seguir leyendo  -----
            continue;
        }

        //  -----  otra apertura del mismo nombre sube la profundidad  -----
        if (openPattern.test(rest)) {
            /** @type {{ end: number, selfClosing: boolean } | null} - `apertura anidada` */
            const opened = readOpeningTag(source, index);

            //  -----  la apertura anidada no se puede leer  -----
            if (!opened) {
                //  -----  no hay cierre fiable  -----
                return null;
            }

            //  -----  una etiqueta con cuerpo sigue abierta  -----
            if (!opened.selfClosing) {
                //  -----  anotar la etiqueta anidada  -----
                depth += 1;
            }

            //  -----  continuar después de la apertura  -----
            index = opened.end + 1;

            //  -----  seguir leyendo  -----
            continue;
        }

        //  -----  avanzar un carácter  -----
        index += 1;
    }

    //  -----  la etiqueta no se cierra  -----
    return null;
}

/**
 * ----------------------------------------------
 * -----  `findAstroRootWrapper(template)`  -----
 * ----------------------------------------------
 * Localiza la etiqueta que envuelve el resto de la plantilla.
 * @param {string} template - Plantilla que sigue al frontmatter.
 * @returns {{ openEnd: number, closeAt: number } | null} - Apertura y cierre, o null.
 */
function findAstroRootWrapper(template) {
    /** @type {number} - `índice de búsqueda` */
    let index = 0;

    //  -----  saltar lo que no envuelve la plantilla  -----
    while (index < template.length) {
        //  -----  saltar espacios y saltos  -----
        while (index < template.length && /\s/.test(template[index])) {
            //  -----  avanzar un carácter  -----
            index += 1;
        }

        //  -----  no queda plantilla  -----
        if (index >= template.length) {
            //  -----  no hay etiqueta envolvente  -----
            return null;
        }

        //  -----  saltar un comentario html  -----
        if (template.startsWith("<!--", index)) {
            /** @type {number} - `fin del comentario` */
            const commentEnd = template.indexOf("-->", index + 4);

            //  -----  el comentario no termina  -----
            if (commentEnd === -1) {
                //  -----  no hay etiqueta envolvente  -----
                return null;
            }

            //  -----  continuar después del comentario  -----
            index = commentEnd + 3;

            //  -----  seguir buscando  -----
            continue;
        }

        //  -----  saltar el doctype  -----
        if (/^<!doctype\b/i.test(template.slice(index))) {
            /** @type {number} - `fin del doctype` */
            const doctypeEnd = template.indexOf(">", index);

            //  -----  el doctype no termina  -----
            if (doctypeEnd === -1) {
                //  -----  no hay etiqueta envolvente  -----
                return null;
            }

            //  -----  continuar después del doctype  -----
            index = doctypeEnd + 1;

            //  -----  seguir buscando  -----
            continue;
        }

        /** @type {RegExpMatchArray | null} - `nombre de la etiqueta` */
        const nameMatch = template.slice(index).match(/^<([A-Za-z][\w:.-]*)\b/);

        //  -----  lo que sigue no es una etiqueta  -----
        if (!nameMatch) {
            //  -----  no hay etiqueta envolvente  -----
            return null;
        }

        /** @type {string} - `nombre de la etiqueta` */
        const tagName = nameMatch[1];

        /** @type {{ end: number, selfClosing: boolean } | null} - `apertura leída` */
        const opened = readOpeningTag(template, index);

        //  -----  la apertura no se puede leer  -----
        if (!opened) {
            //  -----  no hay etiqueta envolvente  -----
            return null;
        }

        //  -----  script y style tienen su propio espaciado  -----
        if (tagName === "script" || tagName === "style") {
            //  -----  una etiqueta vacía se salta entera  -----
            if (opened.selfClosing) {
                //  -----  continuar después de la etiqueta  -----
                index = opened.end + 1;

                //  -----  seguir buscando  -----
                continue;
            }

            /** @type {number | null} - `cierre de script o style` */
            const skippedClose = findClosingTag(
                template,
                tagName,
                opened.end + 1,
            );

            //  -----  script o style no se cierra  -----
            if (skippedClose == null) {
                //  -----  no hay etiqueta envolvente  -----
                return null;
            }

            /** @type {number} - `fin de la etiqueta de cierre` */
            const skippedEnd = template.indexOf(">", skippedClose);

            //  -----  continuar después de script o style  -----
            index = skippedEnd + 1;

            //  -----  seguir buscando  -----
            continue;
        }

        //  -----  una etiqueta que se cierra sola no envuelve nada  -----
        if (opened.selfClosing) {
            //  -----  no hay etiqueta envolvente  -----
            return null;
        }

        /** @type {number | null} - `cierre de la etiqueta envolvente` */
        const closeAt = findClosingTag(template, tagName, opened.end + 1);

        //  -----  la etiqueta no se cierra  -----
        if (closeAt == null) {
            //  -----  no hay etiqueta envolvente  -----
            return null;
        }

        //  -----  devolver la apertura y el cierre  -----
        return {
            openEnd: opened.end,
            closeAt,
        };
    }

    //  -----  no hay etiqueta envolvente  -----
    return null;
}

/**
 * ------------------------------------------------
 * -----  `fixAstroDivOpeningBlank(content)`  -----
 * ------------------------------------------------
 * Deja un salto debajo de cada div y cada form que envuelve un bloque.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido con el salto debajo de cada div y cada form.
 */
function fixAstroDivOpeningBlank(content) {
    /** @type {RegExpMatchArray | null} - `frontmatter del archivo astro` */
    const frontmatterMatch = content.match(/^---\n[\s\S]*?\n---\n/);

    /** @type {string} - `frontmatter, con su salto final` */
    const head = frontmatterMatch ? frontmatterMatch[0] : "";

    /** @type {string} - `plantilla que sigue al frontmatter` */
    const template = content.slice(head.length);

    /** @type {Set<string>} - `etiquetas de bloque que llevan salto debajo` */
    const blockTags = new Set(["div", "form"]);

    /** @type {number[]} - `líneas donde termina la apertura de un div o un form` */
    const openLines = [];

    /** @type {number} - `índice de búsqueda` */
    let index = 0;

    //  -----  recorrer las etiquetas de la plantilla  -----
    while (index < template.length) {
        /** @type {number} - `próximo menor que` */
        const next = template.indexOf("<", index);

        //  -----  no quedan etiquetas  -----
        if (next === -1) {
            //  -----  terminar el recorrido  -----
            break;
        }

        //  -----  saltar un comentario html  -----
        if (template.startsWith("<!--", next)) {
            /** @type {number} - `fin del comentario` */
            const commentEnd = template.indexOf("-->", next + 4);

            //  -----  el comentario no termina  -----
            if (commentEnd === -1) {
                //  -----  terminar el recorrido  -----
                break;
            }

            //  -----  continuar después del comentario  -----
            index = commentEnd + 3;

            //  -----  seguir buscando  -----
            continue;
        }

        /** @type {RegExpMatchArray | null} - `nombre de la etiqueta` */
        const nameMatch = template.slice(next).match(/^<([A-Za-z][\w:.-]*)\b/);

        //  -----  el menor que no abre una etiqueta  -----
        if (!nameMatch) {
            //  -----  avanzar un carácter  -----
            index = next + 1;

            //  -----  seguir buscando  -----
            continue;
        }

        /** @type {string} - `nombre de la etiqueta` */
        const tagName = nameMatch[1];

        /** @type {{ end: number, selfClosing: boolean } | null} - `apertura leída` */
        const opened = readOpeningTag(template, next);

        //  -----  la apertura no se puede leer  -----
        if (!opened) {
            //  -----  avanzar un carácter  -----
            index = next + 1;

            //  -----  seguir buscando  -----
            continue;
        }

        //  -----  script y style no son divs de la plantilla  -----
        if (tagName === "script" || tagName === "style") {
            //  -----  una etiqueta vacía se salta entera  -----
            if (opened.selfClosing) {
                //  -----  continuar después de la etiqueta  -----
                index = opened.end + 1;

                //  -----  seguir buscando  -----
                continue;
            }

            /** @type {number | null} - `cierre de script o style` */
            const skippedClose = findClosingTag(
                template,
                tagName,
                opened.end + 1,
            );

            //  -----  script o style no se cierra  -----
            if (skippedClose == null) {
                //  -----  terminar el recorrido  -----
                break;
            }

            /** @type {number} - `fin de la etiqueta de cierre` */
            const skippedEnd = template.indexOf(">", skippedClose);

            //  -----  continuar después de script o style  -----
            index = skippedEnd + 1;

            //  -----  seguir buscando  -----
            continue;
        }

        //  -----  anotar el div o el form que envuelve varias líneas  -----
        if (blockTags.has(tagName.toLowerCase()) && !opened.selfClosing) {
            /** @type {number | null} - `cierre del div o del form` */
            const closeAt = findClosingTag(template, tagName, opened.end + 1);

            //  -----  la etiqueta se cierra en otra línea  -----
            if (
                closeAt != null &&
                lineIndexAt(template, opened.end) !==
                    lineIndexAt(template, closeAt)
            ) {
                //  -----  recordar la línea de la apertura  -----
                openLines.push(lineIndexAt(template, opened.end));
            }
        }

        //  -----  continuar después de la apertura  -----
        index = opened.end + 1;
    }

    //  -----  sin divs ni forms de bloque no hay saltos que dejar  -----
    if (openLines.length === 0) {
        //  -----  devolver el archivo igual  -----
        return content;
    }

    /** @type {string[]} - `líneas de la plantilla` */
    const lines = template.split("\n");

    /** @type {number[]} - `aperturas de la última a la primera` */
    const fromBottom = [...new Set(openLines)].sort((left, right) => {

        //  -----  ordenar de mayor a menor  -----
        return right - left;

    });

    //  -----  dejar un salto debajo de cada apertura  -----
    for (const /** @type {number} */ openLine of fromBottom) {
        //  -----  quitar los saltos que ya había debajo de la apertura  -----
        while (
            openLine + 1 < lines.length &&
            lines[openLine + 1].trim() === ""
        ) {
            //  -----  descartar el salto previo  -----
            lines.splice(openLine + 1, 1);
        }

        //  -----  dejar un salto debajo de la apertura  -----
        lines.splice(openLine + 1, 0, "");
    }

    //  -----  devolver el archivo con el salto de cada div  -----
    return head + lines.join("\n");
}

/**
 * ---------------------------------------------------
 * -----  `fixAstroRootWrapperSpacing(content)`  -----
 * ---------------------------------------------------
 * Deja un salto después de la etiqueta que envuelve la plantilla y otro antes de su cierre.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido con el salto dentro de la etiqueta envolvente.
 */
function fixAstroRootWrapperSpacing(content) {
    /** @type {RegExpMatchArray | null} - `frontmatter del archivo astro` */
    const frontmatterMatch = content.match(/^---\n[\s\S]*?\n---\n/);

    /** @type {string} - `frontmatter, con su salto final` */
    const head = frontmatterMatch ? frontmatterMatch[0] : "";

    /** @type {string} - `plantilla que sigue al frontmatter` */
    const template = content.slice(head.length);

    /** @type {{ openEnd: number, closeAt: number } | null} - `etiqueta que envuelve la plantilla` */
    const wrapper = findAstroRootWrapper(template);

    //  -----  sin etiqueta envolvente no hay nada que separar  -----
    if (!wrapper) {
        //  -----  devolver el archivo igual  -----
        return content;
    }

    /** @type {string[]} - `líneas de la plantilla` */
    const lines = template.split("\n");

    /** @type {number} - `línea donde termina la apertura` */
    const openLine = lineIndexAt(template, wrapper.openEnd);

    /** @type {number} - `línea donde empieza el cierre` */
    let closeLine = lineIndexAt(template, wrapper.closeAt);

    //  -----  una etiqueta en una sola línea no lleva salto interior  -----
    if (openLine === closeLine) {
        //  -----  devolver el archivo igual  -----
        return content;
    }

    //  -----  quitar los saltos que ya había debajo de la apertura  -----
    while (openLine + 1 < lines.length && lines[openLine + 1].trim() === "") {
        //  -----  descartar el salto previo  -----
        lines.splice(openLine + 1, 1);

        //  -----  el cierre sube una línea  -----
        closeLine -= 1;
    }

    //  -----  dejar un salto debajo de la apertura  -----
    lines.splice(openLine + 1, 0, "");

    //  -----  el cierre baja una línea  -----
    closeLine += 1;

    //  -----  quitar los saltos que ya había antes del cierre  -----
    while (closeLine - 1 > openLine && lines[closeLine - 1].trim() === "") {
        //  -----  descartar el salto previo  -----
        lines.splice(closeLine - 1, 1);

        //  -----  el cierre sube una línea  -----
        closeLine -= 1;
    }

    //  -----  dejar un salto antes del cierre  -----
    lines.splice(closeLine, 0, "");

    //  -----  devolver el archivo con el salto de la etiqueta envolvente  -----
    return head + lines.join("\n");
}

/**
 * ----------------------------------------------------
 * -----  `applyProjectStyle(content, filePath)`  -----
 * ----------------------------------------------------
 * Aplica el estilo del proyecto sobre el contenido ya formateado por Prettier.
 * @param {string} content - Contenido del archivo.
 * @param {string} filePath - Ruta del archivo.
 * @returns {string} - Contenido del archivo con el estilo del proyecto aplicado.
 */
function applyProjectStyle(content, filePath) {
    /** @type {string} - `contenido con transformaciones de estilo aplicadas progresivamente` */
    let formatted = content;

    //  -----  corregir indentación del banner del archivo  -----
    formatted = fixBannerIndent(formatted);
    //  -----  añadir línea en blanco tras el banner  -----
    formatted = fixBlankAfterBanner(formatted);

    //  -----  agrupar los imports de cada archivo typescript y tsx  -----
    if (extname(filePath) === ".ts" || extname(filePath) === ".tsx") {
        formatted = groupImports(formatted);
    }

    //  -----  normalizar líneas en blanco tras imports  -----
    formatted = fixDoubleBlankAfterImports(formatted);
    //  -----  normalizar líneas en blanco antes de export  -----
    formatted = fixDoubleBlankBeforeExport(formatted);

    //  -----  aplicar reglas extra solo en archivos .astro  -----
    if (filePath.endsWith(".astro")) {
        //  -----  normalizar espaciado del frontmatter  -----
        formatted = fixAstroFrontmatterSpacing(formatted);
        //  -----  separar declaraciones solo dentro del frontmatter  -----
        formatted = formatted.replace(
            /^---\n([\s\S]*?)\n---\n/,
            (/** @type {string} */ _match, /** @type {string} */ inner) => {

                /** @type {string} - `frontmatter sin líneas en blanco en los extremos` */
                const body = inner.replace(/^\n+/, "").replace(/\n+$/, "");

                //  -----  reconstruir el frontmatter con el espaciado de declaraciones  -----
                return `---\n\n${fixInterfaceBodyBlank(fixLeadingBlankInFunctions(fixInterfaceMargins(fixDeclarationSpacing(body))))}\n\n---\n`;

            },
        );
        //  -----  dejar el salto inicial en las funciones y listeners del script  -----
        formatted = fixAstroScriptLeadingBlank(formatted);
    }
    //  -----  separar variables y funciones en js, mjs y ts  -----
    else {
        formatted = fixInterfaceBodyBlank(
            fixLeadingBlankInFunctions(
                fixInterfaceMargins(fixDeclarationSpacing(formatted)),
            ),
        );
    }

    //  -----  pegar el comentario descriptivo a la instrucción  -----
    formatted = fixBlankAfterDescriptionComment(formatted);

    //  -----  dejar el salto debajo de try, catch y finally, y antes de sus etiquetas  -----
    formatted = fixTryCatchSpacing(formatted);

    //  -----  agrupar los imports de cada script de astro  -----
    if (filePath.endsWith(".astro")) {
        formatted = fixAstroScriptImports(formatted);

        //  -----  dejar los saltos de script y style  -----
        formatted = fixAstroTemplateTagSpacing(formatted);

        //  -----  dejar un salto dentro de la etiqueta que envuelve la plantilla  -----
        formatted = fixAstroRootWrapperSpacing(formatted);

        //  -----  dejar un salto debajo de cada div y cada form que envuelve un bloque  -----
        formatted = fixAstroDivOpeningBlank(formatted);
    }

    //  -----  devolver contenido con estilo del proyecto  -----
    return formatted;
}

/**
 * -------------------------------------
 * -----  `processFile(filePath)`  -----
 * -------------------------------------
 * Procesa un archivo si su contenido cambia tras el post-formateo.
 * @param {string} filePath - Ruta del archivo.
 * @returns {boolean} - True si el archivo se ha actualizado, false en caso contrario.
 */
function processFile(filePath) {
    /** @type {string} - `contenido del archivo leído del disco` */
    const original = readFileSync(filePath, "utf8");

    /** @type {string} - `contenido tras aplicar el estilo del proyecto` */
    const updated = applyProjectStyle(original, filePath);

    //  -----  persistir solo si el contenido cambió  -----
    if (updated !== original) {
        writeFileSync(filePath, updated, "utf8");
        //  -----  indicar que el archivo se actualizó  -----
        return true;
    }

    //  -----  indicar que no hubo cambios  -----
    return false;
}

/** @type {string[]} - `rutas de archivos formateables encontrados en el proyecto` */
const files = collectFiles(ROOT);

/** @type {number} - `cantidad de archivos cuyo contenido cambió tras el post-formateo` */
let changedCount = 0;

//  -----  procesar cada archivo formateable del proyecto  -----
for (const /** @type {string} */ filePath of files) {
    //  -----  incrementar contador si el archivo cambió  -----
    if (processFile(filePath)) {
        changedCount += 1;
    }
}

//  -----  mostrar resumen en consola  -----
console.log(`post-prettier-style: ${changedCount} archivo(s) actualizado(s).`);
