import type { Config } from "@react-router/dev/config";
import { readdirSync, renameSync, rmdirSync } from "node:fs";
import { join } from "node:path";
import { templateIds } from "./app/templates/manifest";

export default {
  ssr: false,
  // Set only in the GitHub Pages build (the project page lives at
  // /print-template/); unset locally so dev and tests run at root.
  basename: process.env.BASE_PATH ?? "/",
  // Every static route, each template (a dynamic route, which
  // getStaticPaths() can't list), and the not-found page (the "*" route)
  // rendered at /404.
  async prerender({ getStaticPaths }) {
    return [
      ...getStaticPaths(),
      ...templateIds.map((id) => `/template/${id}`),
      "/404",
    ];
  },
  async buildEnd({ reactRouterConfig }) {
    const client = join(reactRouterConfig.buildDirectory, "client");

    // With a basename, pages are written under it (build/client/print-template/)
    // while assets and public files are not. GitHub Pages serves the artifact
    // at the basename, so move the pages up: build/client is then exactly what
    // deploys. Their index.html replaces React Router's SPA fallback, which
    // the basename build writes there.
    const segments = reactRouterConfig.basename.split("/").filter(Boolean);
    if (segments.length) {
      const nested = join(client, ...segments);
      for (const entry of readdirSync(nested)) {
        renameSync(join(nested, entry), join(client, entry));
      }
      for (let i = segments.length; i > 0; i--) {
        rmdirSync(join(client, ...segments.slice(0, i)));
      }
    }

    // GitHub Pages answers unknown paths with the site's 404.html and a 404
    // status.
    renameSync(join(client, "404", "index.html"), join(client, "404.html"));
    rmdirSync(join(client, "404"));
  },
} satisfies Config;
