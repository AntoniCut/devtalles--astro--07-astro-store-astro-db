/*
    *  -------------------------------------------------------------  *
    *  -----  formatter.ts  --  /src/utils/formatter.ts  -----  *
    *  -------------------------------------------------------------  *
 */

/**
 * -------------------------------
 * -----  class `Formatter`  -----
 * -------------------------------
 * `@class`
 *  - `formatea montos de dinero para mostrarlos en pantalla`
 */
export class Formatter {
   
    /**
     * -------------------------------------------------
     * -----  `currency(value, decimals): string`  -----
     * -------------------------------------------------
     * - Devuelve el valor como moneda de Estados Unidos.
     */
    static currency(value: number, decimals = 2): string {
                
        /** - `formateador de moneda` */
        const formatter = new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "usd",
            maximumFractionDigits: decimals,
        });

        //  -----  devolver el valor formateado  -----
        return formatter.format(value);
    }
}
