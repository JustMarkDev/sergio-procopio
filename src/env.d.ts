/// <reference types="astro/client" />

declare module "*.astro" {
  import type { AstroComponentFactory } from "astro/runtime/server/index.js";

  const component: AstroComponentFactory;
  export default component;
}

declare module "@fontsource/inter" {
  const content: any;
  export default content;
}

declare module "@fontsource/playfair-display" {
  const content: any;
  export default content;
}
