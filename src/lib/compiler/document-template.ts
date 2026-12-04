import { getPageScrollbarGutter } from "@/lib/responsive";
import { formatFontFamily } from "@/lib/style-scope";
import { getPagePaddingCSS } from "@/lib/spacing";
import { getTextDefaults, TEXT_LINE_HEIGHTS } from "@/lib/text-presentation";
import { PageSettings } from "@/types/builder";
import { mapColor } from "./style-utils";
import { FONT_SIZE_MAP, FONT_WEIGHT_MAP, PAGE_WIDTH_MAP, SPACE_MAP } from "./style-maps";

const legacyText = getTextDefaults(undefined);

function escapeHtmlAttr(str: string): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeScriptTag(jsCode: string): string {
  if (!jsCode) return "";
  return jsCode.replace(/<\/script>/gi, "<\\/script>");
}

export function buildDocumentHtml(
  elementsHtml: string,
  fontImports: string,
  responsiveCSS: string,
  settings: PageSettings,
  editorPreview: boolean
): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtmlAttr(settings.seoTitle || "Portfolio")}</title>
  <meta name="description" content="${escapeHtmlAttr(settings.seoDescription || "")}">
  ${
    settings.faviconUrl
      ? `<link rel="icon" href="${escapeHtmlAttr(settings.faviconUrl)}" type="image/x-icon">`
      : ""
  }
  
  <!-- Tailwind CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            'ice-blue': 'var(--brand-ice-blue)',
            'sky-blue': 'var(--brand-sky-blue)',
            'cyan-active': 'var(--brand-cyan-active)',
            'deep-teal': 'var(--brand-deep-teal)',
            'dark-slate': 'var(--brand-dark-slate)',
          }
        }
      }
    }
  </script>

  <style>
    ${fontImports}

    *, *::before, *::after {
      box-sizing: border-box;
    }

    html { scrollbar-gutter: ${getPageScrollbarGutter(settings)}; }
    ${editorPreview ? `html { scrollbar-width: thin; scrollbar-color: #c4c5cc transparent; }
    html::-webkit-scrollbar { width: 6px; height: 6px; }
    html::-webkit-scrollbar-thumb { background: #c4c5cc; border-radius: 9999px; }
    html::-webkit-scrollbar-thumb:hover { background: #999ba5; }` : ""}

    html, body {
      max-width: 100%;
      overflow-x: hidden;
      margin: 0;
    }

    :root {
      --brand-ice-blue: ${settings.themePalette.iceBlue};
      --brand-sky-blue: ${settings.themePalette.skyBlue};
      --brand-cyan-active: ${settings.themePalette.cyanActive};
      --brand-deep-teal: ${settings.themePalette.deepTeal};
      --brand-dark-slate: ${settings.themePalette.darkSlate};
    }

    .text-block-content {
      margin: 0;
      min-width: 0;
      min-height: 1lh;
      font-size: ${FONT_SIZE_MAP[legacyText.fontSize]};
      font-weight: ${FONT_WEIGHT_MAP[legacyText.fontWeight]};
      line-height: ${TEXT_LINE_HEIGHTS[legacyText.lineHeight].value};
      white-space: pre-wrap;
      overflow-wrap: break-word;
    }
    .text-block-content a { color: inherit; text-decoration: underline; }

    /* Use the editor's type and gap tokens rather than CDN defaults. */
    ${Object.entries(FONT_SIZE_MAP).map(([token, value]) => `.${token} { font-size: ${value}; }`).join("\n    ")}
    ${Object.entries(SPACE_MAP).map(([token, value]) => `.gap-${token.replace("space-", "")} { gap: ${value}; }`).join("\n    ")}

    /* Spacing Overrides */
    .m-none { margin: 0; }
    .m-xs { margin: 0.25rem; }
    .m-sm { margin: 0.5rem; }
    .m-md { margin: 1rem; }
    .m-lg { margin: 1.5rem; }
    .m-xl { margin: 2rem; }
    .m-2xl { margin: 3rem; }

    .my-none { margin-top: 0; margin-bottom: 0; }
    .my-xs { margin-top: 0.25rem; margin-bottom: 0.25rem; }
    .my-sm { margin-top: 0.5rem; margin-bottom: 0.5rem; }
    .my-md { margin-top: 1rem; margin-bottom: 1rem; }
    .my-lg { margin-top: 1.5rem; margin-bottom: 1.5rem; }
    .my-xl { margin-top: 2rem; margin-bottom: 2rem; }
    .my-2xl { margin-top: 3rem; margin-bottom: 3rem; }

    .p-none { padding: 0; }
    .p-xs { padding: 0.25rem; }
    .p-sm { padding: 0.5rem; }
    .p-md { padding: 1rem; }
    .p-lg { padding: 1.5rem; }
    .p-xl { padding: 2rem; }
    .p-2xl { padding: 3rem; }

    /* Custom Base settings */
    body {
      background-color: ${mapColor(
        settings.backgroundColor || "#ffffff",
        settings.themePalette
      )};
      color: ${mapColor(settings.textColor || "#01303f", settings.themePalette)};
      font-family: ${formatFontFamily(settings.fontFamily || "Inter")};
      min-height: 100vh;
      width: 100%;
      margin: 0;
      overflow-x: hidden;
      padding: ${getPagePaddingCSS(settings.padding)};
      display: flex;
      justify-content: center;
      align-items: flex-start;
    }
    
    .portfolio-wrapper {
      overflow-wrap: anywhere;
      min-width: 0;
      width: 100%;
      max-width: ${PAGE_WIDTH_MAP[settings.widthMode] ?? "768px"};
      display: flex;
      flex-direction: column;
      overflow-x: hidden;
      gap: ${SPACE_MAP[settings.gap] ?? "1.5rem"};
    }
    ${responsiveCSS}
  </style>

  ${settings.customJs ? `<script>${escapeScriptTag(settings.customJs)}</script>` : ""}
</head>
<body>
  <div class="portfolio-wrapper">
    ${elementsHtml}
  </div>
</body>
</html>`;
}
