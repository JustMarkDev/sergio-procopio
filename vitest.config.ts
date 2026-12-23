import { getViteConfig } from "astro/config";

export default getViteConfig({
  test: {
    dir: "src",
    include: ["**/*.test.ts"],
    forceRerunTriggers: [
      "**/package.json",
      "**/vitest.config.*",
      "**/vite.config.*",
      "**/src/content/**",
      "**/public/llms.txt",
      "**/public/sitemap.md",
    ],
  },
});
