import type MarkdownIt from "markdown-it";
import * as vscode from "vscode";

export function activate(_context: vscode.ExtensionContext) {
  return {
    extendMarkdownIt(md: MarkdownIt) {
      const defaultFence =
        md.renderer.rules.fence ||
        function (tokens: any, idx: any, options: any, _env: any, self: any) {
          return self.renderToken(tokens, idx, options);
        };

      md.renderer.rules.fence = (tokens: any, idx: any, options: any, env: any, self: any) => {
        const token = tokens[idx];
        const info = token.info.trim().toLowerCase();

        if (info === "excalidraw") {
          const content = token.content;
          const encoded = Buffer.from(content, "utf-8").toString("base64");
          const escaped = encoded.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
          return `<div class="excalidraw-container" data-excalidraw="${escaped}"></div>`;
        }

        return defaultFence(tokens, idx, options, env, self);
      };

      return md;
    },
  };
}

export function deactivate() {}
