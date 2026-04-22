import * as esbuild from "esbuild";

const watch = process.argv.includes("--watch");
const prod = process.argv.includes("--prod");

/** @type {esbuild.BuildOptions} */
const extensionConfig = {
  entryPoints: ["src/extension.ts"],
  bundle: true,
  outfile: "dist/extension.js",
  external: ["vscode"],
  format: "cjs",
  platform: "node",
  target: "node18",
  sourcemap: !prod,
  minify: prod,
};

/** @type {esbuild.BuildOptions} */
const previewConfig = {
  entryPoints: ["preview/index.ts"],
  bundle: true,
  outfile: "dist/preview.js",
  format: "iife",
  platform: "browser",
  target: "es2020",
  sourcemap: !prod,
  minify: prod,
};

async function main() {
  if (watch) {
    const ctx1 = await esbuild.context(extensionConfig);
    const ctx2 = await esbuild.context(previewConfig);
    await Promise.all([ctx1.watch(), ctx2.watch()]);
    console.log("Watching for changes...");
  } else {
    await Promise.all([
      esbuild.build(extensionConfig),
      esbuild.build(previewConfig),
    ]);
    console.log("Build complete.");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
