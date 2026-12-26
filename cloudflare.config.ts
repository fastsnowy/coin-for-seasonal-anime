import { createWorkersResponseStoreSelfContainedConfig } from "@vinext/cloudflare/cache/config";
import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig(async ({ mode, isPreview }) => {
  // プレビューから本番のキャッシュを参照・更新させない
  const cache = isPreview
    ? undefined
    : await createWorkersResponseStoreSelfContainedConfig({
        worker: "anicoy",
        bucket: "anicoy-response-store-cache-bodies",
      });

  return {
    worker: defineWorker({
      ...cache,
      name: "anicoy",
      entrypoint: "vinext/server/fetch-handler",
      compatibilityDate: "2026-12-25",
      domains: ["anicoy.party"],
      workersDev: false,
      previewUrls: true,
      assets: {
        htmlHandling: "none",
        notFoundHandling: "none",
        runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
      },
      env: {
        ...cache?.env,
        ASSETS: bindings.assets(),
        ANNICT_TOKEN: bindings.secret(),
        OG_IMAGE_PROXY_SECRET: bindings.secret(),
        ...(mode === "production" && {
          APP_ENV: bindings.text(isPreview ? "preview" : "production"),
          APP_URL: bindings.text("https://anicoy.party"),
        }),
      },
    }),
  };
});
