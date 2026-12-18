/**
 * `KUMO_DOCS_NOW=<ISO date>` pins the server's clock, so server-rendered
 * dates (a DatePicker's month, chart timestamps) match the fixed browser
 * clock the docs parity check sets. Vite renders pages in this process, so
 * replacing the global `Date` here covers them.
 */
export const fixClock = (iso: string | undefined) => {
  if (!iso) return;
  const fixed = Date.parse(iso);
  if (Number.isNaN(fixed)) throw new Error(`KUMO_DOCS_NOW: bad date ${iso}`);
  const RealDate = Date;
  class FixedDate extends RealDate {
    constructor(...args: ConstructorParameters<DateConstructor> | []) {
      if (args.length === 0) super(fixed);
      else super(...(args as ConstructorParameters<DateConstructor>));
    }
    static override now() {
      return fixed;
    }
  }
  globalThis.Date = FixedDate as DateConstructor;
};
