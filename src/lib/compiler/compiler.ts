import { isColumnLayout } from "@/lib/columns";
import { collectPageFonts, formatFontFamily } from "@/lib/style-scope";
import { CanvasElement, PageSettings } from "@/types/builder";
import { fillsBlockWidth, getBlockMarginStyles, getBlockPaddingCSS, getQuotePaddingVariables, readExplicitSpacing, spacingDeclarations } from "@/lib/spacing";
import {
  mapColor,
  getStyleClasses,
  getStyleProps,
  isOrderedListType,
  parseNestedListItems,
  getNestedMarkerType,
  buildListTree,
  ListNode,
  formatHref,
} from "./style-utils";
import { LETTER_SPACING_MAP, SPACE_MAP } from "./style-maps";
import { generateResponsiveCSS, getButtonAppearanceCSS } from "./css-generator";
import { buildDocumentHtml } from "./document-template";
import { getTextRuns } from "@/lib/text-marks";
import { readTextRole } from "@/lib/text-presentation";

import {
  getButtonIconHtml,
} from "./button-icons";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function compileTextContent(element: CanvasElement) {
  const runs = getTextRuns(element.content, element.textMarks);
  return runs.map(({ text, bold, italic, href }, index) => {
    let content = escapeHtml(text);
    if (bold) content = `<strong>${content}</strong>`;
    if (italic) content = `<em>${content}</em>`;
    // Keep a single focusable link even if some of its text is also bold or italic.
    if (href && runs[index - 1]?.href !== href) content = `<a href="${escapeHtml(href)}">${content}`;
    if (href && runs[index + 1]?.href !== href) content += "</a>";
    return content;
  }).join("");
}

function compileTreeNodesToHtml(
  nodes: ListNode[],
  rootListType: string,
  resolvedMarkerColor?: string,
  isCustomSymbol?: boolean,
  itemMarginClass?: string
): string {
  const isOrdered = isOrderedListType(rootListType);
  const subTag = isOrdered ? "ol" : "ul";

  return nodes
    .map((node) => {
      const escaped = escapeHtml(node.text);
      const markerType = getNestedMarkerType(rootListType, node.level);
      const listStyleTypeAttr = isCustomSymbol ? "none" : markerType;

      const childrenHtml =
        node.children.length > 0
          ? `\n<${subTag} class="flex flex-col pl-6 mt-1">\n${compileTreeNodesToHtml(
              node.children,
              rootListType,
              resolvedMarkerColor,
              isCustomSymbol,
              itemMarginClass
            )}\n</${subTag}>`
          : "";

      if (rootListType === "checkmark") {
        const symbolColor = resolvedMarkerColor || "currentColor";
        return `<li class="${itemMarginClass} flex items-start gap-2" style="list-style-type: none;"><span style="color: ${symbolColor}; font-weight: bold; flex-shrink: 0;">✓</span><span>${escaped}</span>${childrenHtml}</li>`;
      }
      if (rootListType === "dash") {
        const symbolColor = resolvedMarkerColor || "currentColor";
        return `<li class="${itemMarginClass} flex items-start gap-2" style="list-style-type: none;"><span style="color: ${symbolColor}; font-weight: bold; flex-shrink: 0;">–</span><span>${escaped}</span>${childrenHtml}</li>`;
      }
      return `<li class="${itemMarginClass}" style="list-style-type: ${listStyleTypeAttr};">${escaped}${childrenHtml}</li>`;
    })
    .join("\n");
}

function getElementInlineStyles(el: CanvasElement, palette: PageSettings["themePalette"]): string {
  const styles: string[] = [];
  const { padding, margin } = el.styles;
  const base = getStyleProps(el, "desktop", palette);
  const isText = el.type === "paragraph";

  if (el.type !== "button" && (readExplicitSpacing(margin) || (isText && margin && Object.hasOwn(SPACE_MAP, margin)))) {
    styles.push(spacingDeclarations(getBlockMarginStyles(el.type, el.styles, fillsBlockWidth(el.type, el.styles))).slice(0, -1));
  }
  if (el.type !== "blockquote" && padding && (readExplicitSpacing(padding) || (isText && Object.hasOwn(SPACE_MAP, padding)))) {
    styles.push(`padding: ${getBlockPaddingCSS(padding, el.type === "list" ? "1.25rem" : "")}`);
    if (el.type === "button") styles.push("height: auto");
  }

  if (el.type === "button") {
    styles.push(getButtonAppearanceCSS(el.styles, palette));
  } else {
    const { color, backgroundColor } = base;
    if (backgroundColor) styles.push(`background-color: ${backgroundColor}`);
    if (color) styles.push(`color: ${color}`);

    if (el.styles.borderStyle && el.styles.borderStyle !== "none") {
      styles.push(`border-style: ${base.borderStyle}`, `border-width: ${base.borderWidth}`, `border-color: ${base.borderColor}`);
    }
  }

  const hasTextRole = isText && readTextRole(el.textRole);
  if (el.styles.fontSize || hasTextRole) styles.push(`font-size: ${base.fontSize}`);
  if (el.styles.fontWeight || hasTextRole) styles.push(`font-weight: ${base.fontWeight}`);
  if (base.lineHeight && (el.styles.lineHeight || hasTextRole)) styles.push(`line-height: ${base.lineHeight}`);
  if (base.textAlign) styles.push(`text-align: ${base.textAlign}`);
  if (el.styles.letterSpacing) styles.push(`letter-spacing: ${LETTER_SPACING_MAP[el.styles.letterSpacing] || el.styles.letterSpacing}`);

  if (el.styles.fontFamily !== undefined) styles.push(`font-family: ${formatFontFamily(el.styles.fontFamily)}`);

  if (el.styles.minHeight) {
    if (el.styles.minHeight === "h-300") styles.push("min-height: 300px");
    else if (el.styles.minHeight === "h-500") styles.push("min-height: 500px");
    else if (el.styles.minHeight === "h-700") styles.push("min-height: 700px");
  }

  if (el.type === "list") {
    const listType = el.styles.listStyleType || "disc";
    const isCustomSymbol = listType === "checkmark" || listType === "dash";
    styles.push(`list-style-type: ${isCustomSymbol ? "none" : listType}`);
  }

  return styles.join("; ");
}

function compileElement(
  el: CanvasElement,
  allElements: CanvasElement[],
  palette: PageSettings["themePalette"],
  pageGap: PageSettings["gap"],
  parentType?: string,
): string {
  const styleClasses = getStyleClasses(el, "desktop", { isColumn: isColumnLayout(el.type, parentType), pageGap });
  const inlineStyles = getElementInlineStyles(el, palette);
  const styleAttr = inlineStyles ? `style="${inlineStyles}"` : "";

  const children = allElements.filter((child) => child.parentId === el.id);
  const childrenHtml = children
    .map((child) => compileElement(child, allElements, palette, pageGap, el.type))
    .join("\n");

  switch (el.type) {
    case "section":
      return `<section id="${el.id}" class="${styleClasses}" ${styleAttr}>
        ${childrenHtml}
      </section>`;

    case "grid-2":
      return `<div id="${el.id}" class="${styleClasses}" ${styleAttr}>
        ${childrenHtml}
      </div>`;

    case "container":
      return `<div id="${el.id}" class="${styleClasses}" ${styleAttr}>
        ${childrenHtml}
      </div>`;

    case "headline":
      return `<h2 id="${el.id}" class="font-extrabold tracking-tight leading-tight ${styleClasses}" ${styleAttr}>${escapeHtml(el.content)}</h2>`;

    case "paragraph": {
      const tag = readTextRole(el.textRole) ?? "p";
      return `<${tag} id="${el.id}" class="text-block-content ${styleClasses}" ${styleAttr}>${compileTextContent(el)}</${tag}>`;
    }

    case "button": {
      const variant = el.styles.buttonVariant || "solid";
      const size = el.styles.buttonSize || "md";
      const widthMode = el.styles.buttonWidth || "auto";
      const icon = el.styles.buttonIcon || "none";
      const iconPos = el.styles.iconPosition || "right";
      const hover = el.styles.hoverEffect || "none";
      const target = el.linkTarget === "_blank" ? '_blank' : '_self';
      const relAttr = target === "_blank" ? ' rel="noopener noreferrer"' : '';

      const SIZE_CLASSES: Record<string, string> = {
        sm: "px-3 h-8 text-xs font-semibold gap-1.5",
        md: "px-6 h-10 text-xs font-bold gap-2",
        lg: "px-8 h-12 text-sm font-bold gap-2.5",
        xl: "px-10 h-14 text-base font-extrabold gap-3",
      };
      const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
      const widthClass = widthMode === "full" ? "w-full" : "w-auto";

      const align =
        widthMode === "full"
          ? "justify-center"
          : el.styles.align === "center"
          ? "justify-center"
          : el.styles.align === "right"
          ? "justify-end"
          : "justify-start";

      let hoverClass = "hover:opacity-90";
      if (hover === "lift") {
        hoverClass = "hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200";
      } else if (hover === "scale") {
        hoverClass = "hover:scale-[1.03] transition-transform duration-200";
      } else if (hover === "glow") {
        hoverClass = "hover:shadow-[0_0_20px_rgba(2,169,247,0.5)] transition-shadow duration-200";
      } else if (hover === "shine") {
        hoverClass = "relative overflow-hidden group";
      }

      const iconHtml = getButtonIconHtml(icon, "w-4 h-4 shrink-0");

      const shineSheenHtml = hover === "shine"
        ? '<span class="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out pointer-events-none"></span>'
        : '';

      const leftIconHtml = iconPos === "left" && iconHtml ? `${iconHtml} ` : '';
      const rightIconHtml = iconPos === "right" && iconHtml ? ` ${iconHtml}` : '';
      const shadowClass = ["ghost", "outline", "soft"].includes(variant) ? "" : "shadow-md";

      const marginAttr = readExplicitSpacing(el.styles.margin)
        ? ` style="${spacingDeclarations(getBlockMarginStyles(el.type, el.styles, true))}"`
        : "";
      return `<div id="${el.id}-wrapper" class="flex w-full ${align}"${marginAttr}>
        <a id="${el.id}" href="${escapeHtml(formatHref(el.link))}" target="${target}"${relAttr} class="select-none ${shadowClass} flex items-center justify-center transition-all duration-200 ${sizeClass} ${widthClass} ${hoverClass} ${styleClasses}" ${styleAttr}>
          ${shineSheenHtml}${leftIconHtml}<span>${escapeHtml(el.content)}</span>${rightIconHtml}
        </a>
      </div>`;
    }

    case "subheading":
      return `<h3 id="${el.id}" class="font-semibold tracking-tight ${styleClasses}" ${styleAttr}>${escapeHtml(el.content)}</h3>`;

    case "blockquote": {
      const quoteLineColorVal = el.styles.quoteLineColor || palette.cyanActive;
      const resolvedQuoteLineColor = mapColor(quoteLineColorVal, palette);
      const variant = el.styles.quoteVariant || "classic";
      const quoteVariables = `${spacingDeclarations(getQuotePaddingVariables(el.styles.padding))} --quote-color: ${resolvedQuoteLineColor}`;
      const padding = "var(--quote-padding-top) var(--quote-padding-right) var(--quote-padding-bottom) var(--quote-padding-left)";

      switch (variant) {
        case "callout": {
          const combinedStyles = [quoteVariables, inlineStyles, `padding: ${padding}`]
            .filter(Boolean)
            .join("; ");
          const watermark = `<span class="absolute text-6xl font-serif text-cyan-active opacity-15 select-none pointer-events-none" style="left: var(--quote-padding-left); top: calc(var(--quote-padding-top) - 0.5rem);">“</span>`;
          const alignClass = el.styles.align ? "" : "text-center";

          return `<blockquote id="${el.id}" class="relative overflow-hidden ${alignClass} ${styleClasses}" style="${combinedStyles}">
            ${watermark}
            <p class="relative z-10 italic font-medium m-0 w-full">${escapeHtml(el.content)}</p>
          </blockquote>`;
        }

        case "elegant": {
          const paddingLeft = `calc(var(--quote-padding-left) + 1.75rem)`;
          const paddingRight = `calc(var(--quote-padding-right) + 1.75rem)`;
          const paddingTop = `calc(var(--quote-padding-top) + 0.25rem)`;
          const paddingBottom = `calc(var(--quote-padding-bottom) + 0.25rem)`;
          const combinedStyles = [
            quoteVariables,
            inlineStyles,
            `padding-left: ${paddingLeft}`,
            `padding-right: ${paddingRight}`,
            `padding-top: ${paddingTop}`,
            `padding-bottom: ${paddingBottom}`,
          ]
            .filter(Boolean)
            .join("; ");

          const topQuote = `<span class="absolute text-5xl font-serif font-black leading-none select-none opacity-60" style="left: var(--quote-padding-left); top: var(--quote-padding-top); color: var(--quote-color);">“</span>`;
          const bottomQuote = `<span class="absolute text-5xl font-serif font-black leading-none select-none opacity-60" style="right: var(--quote-padding-right); bottom: calc(var(--quote-padding-bottom) - 0.5rem); color: var(--quote-color);">”</span>`;

          return `<blockquote id="${el.id}" class="relative w-full italic ${styleClasses}" style="${combinedStyles}">
            ${topQuote}
            <p class="m-0 leading-relaxed font-medium w-full">${escapeHtml(el.content)}</p>
            ${bottomQuote}
          </blockquote>`;
        }

        case "banner": {
          const combinedStyles = [
            quoteVariables,
            `border-top: 2px solid var(--quote-color)`,
            `border-bottom: 2px solid var(--quote-color)`,
            inlineStyles,
            `padding: ${padding}`,
          ]
            .filter(Boolean)
            .join("; ");
          const alignClass = el.styles.align ? "" : "text-center";

          return `<blockquote id="${el.id}" class="tracking-wide italic font-medium ${alignClass} ${styleClasses}" style="${combinedStyles}">
            “ ${escapeHtml(el.content)} ”
          </blockquote>`;
        }

        case "classic":
        default: {
          const paddingLeft = `calc(var(--quote-padding-left) + 1rem)`;
          const combinedStyles = [
            quoteVariables,
            inlineStyles,
            `padding: ${padding}`,
            `padding-left: ${paddingLeft}`,
          ]
            .filter(Boolean)
            .join("; ");
          const accentLine = `<span class="absolute rounded-full" style="left: var(--quote-padding-left); top: var(--quote-padding-top); bottom: var(--quote-padding-bottom); width: 4px; background-color: var(--quote-color);"></span>`;

          return `<blockquote id="${el.id}" class="relative italic ${styleClasses}" style="${combinedStyles}">
            ${accentLine}
            ${escapeHtml(el.content)}
          </blockquote>`;
        }
      }
    }

    case "list": {
      const parsedItems = parseNestedListItems(el.content);
      const displayItems =
        parsedItems.length > 0
          ? parsedItems
          : [{ text: "List item bullet point", level: 0 }];

      const treeNodes = buildListTree(displayItems);
      const rootListType = el.styles.listStyleType || "disc";
      const isOrdered = isOrderedListType(rootListType);
      const isCustomSymbol = rootListType === "checkmark" || rootListType === "dash";

      const GAP_CLASSES: Record<string, string> = {
        "space-none": "mb-0",
        "space-xs": "mb-1",
        "space-sm": "mb-2",
        "space-md": "mb-4",
        "space-lg": "mb-6",
      };
      const itemMarginClass = GAP_CLASSES[el.styles.itemSpacing || "space-xs"] || "mb-1";

      const tag = isOrdered ? "ol" : "ul";
      const startAttr = isOrdered && el.styles.startNumber ? ` start="${el.styles.startNumber}"` : "";

      const resolvedMarkerColor = el.styles.markerColor ? mapColor(el.styles.markerColor, palette) : undefined;
      const markerStyleRule = resolvedMarkerColor && !isCustomSymbol
        ? `<style>#${el.id}::marker, #${el.id} li::marker { color: ${resolvedMarkerColor}; }</style>\n`
        : "";

      const itemsHtml = compileTreeNodesToHtml(
        treeNodes,
        rootListType,
        resolvedMarkerColor,
        isCustomSymbol,
        itemMarginClass
      );

      return `${markerStyleRule}<${tag} id="${el.id}"${startAttr} class="flex flex-col pl-5 ${styleClasses}" ${styleAttr}>\n${itemsHtml}\n</${tag}>`;
    }

    case "divider": {
      const dividerStyles = [getElementInlineStyles(el, palette), "border-right-width: 0", "border-bottom-width: 0", "border-left-width: 0"].filter(Boolean).join("; ");
      return `<hr id="${el.id}" class="w-full border-t ${styleClasses}" style="${dividerStyles}" />`;
    }

    case "image": {
      const src = el.src || "";
      const alt = escapeHtml(el.alt || "Image asset");
      const caption = el.caption ? escapeHtml(el.caption) : "";

      const widthMode = el.styles.imageWidth || "full";
      const aspectRatio = el.styles.aspectRatio || "16/9";
      const objectFit = el.styles.objectFit || "cover";
      const borderRadius = el.styles.borderRadius || "rounded-xl";
      const imageShadow = el.styles.imageShadow || "none";
      const hoverEffect = el.styles.imageHover || "none";
      const loading = el.styles.loading || "lazy";

      const align = el.styles.align || "center";
      const containerAlign = align === "center" ? "justify-center" : align === "right" ? "justify-end" : "justify-start";

      const WIDTH_CLASSES: Record<string, string> = {
        full: "w-full",
        "3/4": "w-3/4",
        "1/2": "w-1/2",
        "1/3": "w-1/3",
        auto: "w-auto max-w-full",
      };
      const widthClass = WIDTH_CLASSES[widthMode] || "w-full";

      const ASPECT_CLASSES: Record<string, string> = {
        auto: "aspect-auto",
        "16/9": "aspect-[16/9]",
        "4/3": "aspect-[4/3]",
        "1/1": "aspect-square",
        "3/4": "aspect-[3/4]",
        "21/9": "aspect-[21/9]",
      };
      const aspectClass = ASPECT_CLASSES[aspectRatio] || "aspect-auto";

      const FIT_CLASSES: Record<string, string> = {
        cover: "object-cover",
        contain: "object-contain",
        fill: "object-fill",
        none: "object-none",
        "scale-down": "object-scale-down",
      };
      const fitClass = FIT_CLASSES[objectFit] || "object-cover";

      const SHADOW_CLASSES: Record<string, string> = {
        none: "",
        sm: "shadow-sm",
        md: "shadow-md",
        lg: "shadow-lg",
        xl: "shadow-xl",
        "2xl": "shadow-2xl",
        glow: "shadow-[0_0_20px_rgba(2,169,247,0.35)]",
      };
      const shadowClass = SHADOW_CLASSES[imageShadow] || "";

      let hoverClass = "transition-all duration-300";
      if (hoverEffect === "zoom") {
        hoverClass = "hover:scale-[1.03] transition-transform duration-300 ease-out";
      } else if (hoverEffect === "lift") {
        hoverClass = "hover:-translate-y-1 hover:shadow-xl transition-all duration-300 ease-out";
      } else if (hoverEffect === "glow") {
        hoverClass = "hover:shadow-[0_0_25px_rgba(2,169,247,0.5)] transition-shadow duration-300";
      } else if (hoverEffect === "grayscale") {
        hoverClass = "grayscale hover:grayscale-0 transition-all duration-300 ease-out";
      } else if (hoverEffect === "opacity") {
        hoverClass = "hover:opacity-80 transition-opacity duration-300";
      }

      const imgTag = `<img id="${el.id}-img" src="${escapeHtml(src)}" alt="${alt}" loading="${loading}" class="w-full h-full block ${fitClass} ${hoverClass}" />`;
      
      const imgContent = el.link
        ? `<a href="${escapeHtml(formatHref(el.link))}" target="${el.linkTarget === "_blank" ? "_blank" : "_self"}"${el.linkTarget === "_blank" ? ' rel="noopener noreferrer"' : ""} class="block w-full">${imgTag}</a>`
        : imgTag;

      const figcaptionHtml = caption
        ? `<figcaption class="text-xs text-slate-500 mt-1 px-1 text-center font-medium italic leading-normal">${caption}</figcaption>`
        : "";

      return `<figure id="${el.id}" class="w-full flex ${containerAlign} ${styleClasses}" ${styleAttr}>
        <div id="${el.id}-image" class="flex flex-col ${widthClass} items-${align === "right" ? "end" : align === "center" ? "center" : "start"}">
          <div id="${el.id}-media" class="relative overflow-hidden w-full ${aspectClass} ${borderRadius} ${shadowClass}">
            ${imgContent}
          </div>
          ${figcaptionHtml}
        </div>
      </figure>`;
    }

    default:
      return "";
  }
}

export function compileLayout(
  elements: CanvasElement[],
  settings: PageSettings,
  { editorPreview = false }: { editorPreview?: boolean } = {}
): string {
  const uniqueFonts = collectPageFonts(elements, settings);

  const fontImports =
    uniqueFonts.length > 0
      ? uniqueFonts
          .map(
            (f) =>
              `@import url('https://fonts.googleapis.com/css2?family=${encodeURIComponent(
                f
              )}:wght@300;400;500;600;700;800&display=swap');`
          )
          .join("\n")
      : "";

  const rootElements = elements.filter(
    (el) => !el.parentId || !elements.some((p) => p.id === el.parentId)
  );
  const elementsHtml = rootElements
    .map((el) => compileElement(el, elements, settings.themePalette, settings.gap))
    .join("\n");

  const responsiveCSS = generateResponsiveCSS(elements, settings.themePalette);

  return buildDocumentHtml(elementsHtml, fontImports, responsiveCSS, settings, editorPreview);
}
