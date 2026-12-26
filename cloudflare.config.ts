import { createWorkersResponseStoreSelfContainedConfig } from "@vinext/cloudflare/cache/config";
import { bindings, defineConfig, defineWorker } from "cf/config";

const cache = await createWorkersResponseStoreSelfContainedConfig({
  worker: "anicoy",
  bucket: "anicoy-response-store-cache-bodies",
});

export default defineConfig(({ mode, isPreview }) => ({
  worker: defineWorker({
    ...cache,
    name: "anicoy",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-25",
    domains: ["anicoy.party"],
    workersDev: false,
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ...cache.env,
      ASSETS: bindings.assets(),
      ANNICT_TOKEN: bindings.secret(),
      OG_IMAGE_PROXY_SECRET: bindings.secret(),
      ...(mode === "production" && {
        APP_ENV: bindings.text(isPreview ? "preview" : "production"),
        APP_URL: bindings.text("https://anicoy.party"),
      }),
    },
  }),
}));
