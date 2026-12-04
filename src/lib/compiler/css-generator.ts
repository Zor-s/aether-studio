import { CanvasElement, PageSettings } from "@/types/builder";
import { BASE_ONLY_STYLE_KEYS, ElementStyleKey, formatFontFamily, TEXT_COLOR_BLOCKS, usesInheritedTextStyle } from "@/lib/style-scope";
import { getResolvedStyles, getStyleProps, mapColor } from "./style-utils";
import { MOBILE_MAX_WIDTH, TABLET_MAX_WIDTH } from "@/lib/responsive";
import { readTextLineHeight, TEXT_LINE_HEIGHTS } from "@/lib/text-presentation";
import { getColumnCount, getResponsiveColumnCount } from "@/lib/columns";
import { fillsBlockWidth, getBlockMarginStyles, getBlockPaddingCSS, getQuotePaddingVariables, readExplicitSpacing, spacingDeclarations } from "@/lib/spacing";
import {
  FONT_SIZE_MAP,
  LAYOUT_ELEMENT_TYPES,
  FONT_WEIGHT_MAP,
  BORDER_RADIUS_MAP,
  LETTER_SPACING_MAP,
  SPACE_MAP,
} from "./style-maps";

/** Resolve the whole appearance so color changes cannot turn outlines solid. */
export function getButtonAppearanceCSS(styles: CanvasElement["styles"], palette: PageSettings["themePalette"], important = false): string {
  const variant = styles.buttonVariant || "solid";
  const color = styles.color ? mapColor(styles.color, palette) : "var(--brand-cyan-active)";
  const light = ["#d4f0fc", "#89d6fb", "var(--brand-ice-blue)", "var(--brand-sky-blue)"].includes((styles.color || "").toLowerCase().trim());
  let background = color;
  let foreground = light ? "var(--brand-dark-slate)" : "#ffffff";
  let borderStyle = styles.borderStyle || "none";
  let borderWidth = `${styles.borderWidth || 0}px`;
  let borderColor = styles.borderColor ? mapColor(styles.borderColor, palette) : color;
  let filter = "none";
  if (variant === "outline") {
    background = "transparent"; foreground = color; borderStyle = "solid"; borderWidth = `${styles.borderWidth || "1.5"}px`;
  } else if (variant === "ghost") {
    background = "transparent"; foreground = color; borderStyle = "none";
  } else if (variant === "soft") {
    background = "var(--accent-soft, rgba(2, 169, 247, 0.15))"; foreground = color;
  } else if (variant === "glass") {
    background = "rgba(255, 255, 255, 0.15)"; foreground = color; filter = "blur(8px)";
    borderStyle = "solid"; borderWidth = "1px"; borderColor = "rgba(255, 255, 255, 0.25)";
  }
  const shadow = ["outline", "ghost", "soft"].includes(variant) ? "none" : "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)";
  return Object.entries({ "background-color": background, color: foreground, "border-style": borderStyle, "border-width": borderWidth, "border-color": borderColor, "backdrop-filter": filter, "-webkit-backdrop-filter": filter, "box-shadow": shadow })
    .map(([key, value]) => `${key}: ${value}${important ? " !important" : ""};`).join(" ");
}

export function getCSSDeclaration(
  key: string,
  value: string,
  elType: string,
  palette: PageSettings["themePalette"]
): string {
  if (value === undefined || value === null) return "";

  if (elType === "divider" && key === "borderWidth") return `border-width: 0 !important; border-top-width: ${value}px !important;`;
  if (key === "margin") {
    if (["section", "container", "grid-2"].includes(elType)) {
      const val = SPACE_MAP[value] || value;
      return `margin-top: ${val} !important; margin-bottom: ${val} !important;`;
    }
    return `margin: ${SPACE_MAP[value] || value} !important;`;
  }

  if (key === "padding") {
    return `padding: ${SPACE_MAP[value] || value} !important;`;
  }

  if (key === "fontSize") {
    return `font-size: ${FONT_SIZE_MAP[value] || value} !important;`;
  }

  if (key === "lineHeight" && elType === "paragraph") {
    const lineHeight = readTextLineHeight(value);
    return lineHeight ? `line-height: ${TEXT_LINE_HEIGHTS[lineHeight].value} !important;` : "";
  }

  if (key === "align") {
    return `text-align: ${value} !important;`;
  }

  if (key === "borderRadius") {
    return `border-radius: ${BORDER_RADIUS_MAP[value] || value} !important;`;
  }

  if (key === "fontWeight") {
    return `font-weight: ${FONT_WEIGHT_MAP[value] || value} !important;`;
  }

  if (key === "letterSpacing") {
    return `letter-spacing: ${LETTER_SPACING_MAP[value] || value} !important;`;
  }

  if (key === "color") {
    const mapped = mapColor(value, palette);
    if (elType === "button" || LAYOUT_ELEMENT_TYPES.has(elType)) return "";
    if (TEXT_COLOR_BLOCKS.has(elType) && usesInheritedTextStyle(value)) return "color: inherit !important;";
    return `color: ${mapped} !important;`;
  }

  if (key === "quoteLineColor") return `--quote-color: ${mapColor(value, palette)} !important;`;

  if (key === "backgroundColor") {
    return `background-color: ${mapColor(value, palette)} !important;`;
  }

  if (key === "borderStyle") {
    return `border-style: ${value} !important;`;
  }

  if (key === "borderWidth") {
    return `border-width: ${value}px !important;`;
  }

  if (key === "borderColor") {
    return `border-color: ${mapColor(value, palette)} !important;`;
  }

  if (key === "fontFamily") {
    return `font-family: ${formatFontFamily(value)} !important;`;
  }

  if (key === "direction") {
    return `flex-direction: ${value === "row" ? "row" : "column"} !important;`;
  }

  if (key === "justify") {
    const justifyMap: Record<string, string> = {
      center: "center",
      start: "flex-start",
      end: "flex-end",
      between: "space-between",
    };
    return `justify-content: ${justifyMap[value] || value} !important;`;
  }

  if (key === "alignItems") {
    const alignMap: Record<string, string> = {
      center: "center",
      start: "flex-start",
      end: "flex-end",
      stretch: "stretch",
    };
    return `align-items: ${alignMap[value] || value} !important;`;
  }

  if (key === "gap") {
    return `gap: ${SPACE_MAP[value] || value} !important;`;
  }

  if (key === "widthMode") {
    if (value === "full") return `max-width: 100% !important; margin-left: 0 !important; margin-right: 0 !important; width: 100% !important;`;
    const widthMap: Record<string, string> = {
      "boxed-sm": "384px",
      "boxed-md": "448px",
      "boxed-lg": "512px",
      "boxed-xl": "576px",
    };
    return `max-width: ${widthMap[value] || value} !important; margin-left: auto !important; margin-right: auto !important; width: 100% !important;`;
  }

  if (key === "minHeight") {
    const heightMap: Record<string, string> = {
      auto: "auto",
      screen: "100vh",
      "h-300": "300px",
      "h-500": "500px",
      "h-700": "700px",
    };
    return `min-height: ${heightMap[value] || value} !important;`;
  }

  if (key === "buttonWidth") {
    return `width: ${value === "full" ? "100%" : "auto"} !important;`;
  }

  if (key === "buttonSize") {
    const SIZE_CSS: Record<string, string> = {
      sm: "height: 2rem !important; padding-left: 0.75rem !important; padding-right: 0.75rem !important; font-size: 0.78125rem !important;",
      md: "height: 2.5rem !important; padding-left: 1.5rem !important; padding-right: 1.5rem !important; font-size: 0.78125rem !important;",
      lg: "height: 3rem !important; padding-left: 2rem !important; padding-right: 2rem !important; font-size: 0.90625rem !important;",
      xl: "height: 3.5rem !important; padding-left: 2.5rem !important; padding-right: 2.5rem !important; font-size: 1rem !important;",
    };
    return SIZE_CSS[value] || SIZE_CSS.md;
  }

  if (key === "buttonVariant") {
    if (value === "outline" || value === "ghost") {
      return `background-color: transparent !important;`;
    }
    if (value === "soft") {
      return `background-color: var(--accent-soft, rgba(2, 169, 247, 0.15)) !important;`;
    }
    if (value === "glass") {
      return `background-color: rgba(255, 255, 255, 0.15) !important; backdrop-filter: blur(8px) !important; -webkit-backdrop-filter: blur(8px) !important;`;
    }
  }

  if (key === "buttonState") {
    if (value === "disabled") {
      return `opacity: 0.5 !important; pointer-events: none !important; cursor: not-allowed !important;`;
    }
    if (value === "loading") {
      return `opacity: 0.8 !important; pointer-events: none !important; cursor: wait !important;`;
    }
  }

  if (key === "imageWidth") {
    const widthMap: Record<string, string> = {
      full: "100%",
      "3/4": "75%",
      "1/2": "50%",
      "1/3": "33.333%",
      auto: "auto",
    };
    return `width: ${widthMap[value] || value} !important;`;
  }

  if (key === "aspectRatio") {
    const ratioMap: Record<string, string> = {
      "16/9": "16 / 9",
      "4/3": "4 / 3",
      "1/1": "1 / 1",
      "3/4": "3 / 4",
      "21/9": "21 / 9",
      auto: "auto",
    };
    return `aspect-ratio: ${ratioMap[value] || value} !important;`;
  }

  if (key === "objectFit") {
    return `object-fit: ${value} !important;`;
  }

  if (key === "imageShadow") {
    const shadowMap: Record<string, string> = {
      none: "none",
      sm: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
      md: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
      lg: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
      xl: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
      "2xl": "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
      glow: "0 0 20px rgba(2, 169, 247, 0.35)",
    };
    return `box-shadow: ${shadowMap[value] || value} !important;`;
  }

  return "";
}

export function generateResponsiveCSS(
  elements: CanvasElement[],
  palette: PageSettings["themePalette"]
): string {
  const baseRules: string[] = [];
  const tabletRules: string[] = [];
  const mobileRules: string[] = [];

  for (const el of elements) {
    if (el.type === "grid-2") {
      const count = getColumnCount(elements, el.id);
      const columns = (device: "desktop" | "tablet" | "mobile") => `#${el.id} { grid-template-columns: repeat(${getResponsiveColumnCount(count, device)}, minmax(0, 1fr)) !important; }`;
      baseRules.push(columns("desktop"));
      tabletRules.push(columns("tablet"));
      mobileRules.push(columns("mobile"));
    }

    for (const [device, rules] of [["tablet", tabletRules], ["mobile", mobileRules]] as const) {
      const overrides = el.styles[device];
      if (!overrides) continue;
      const targets = new Map<string, string[]>();
      const resolved = getResolvedStyles(el, device);
      const wider = getResolvedStyles(el, device === "mobile" ? "tablet" : "desktop");
      const usesExplicitMargin = Boolean(readExplicitSpacing(resolved.margin));
      const changesMargin = (overrides.margin !== undefined || overrides.widthMode !== undefined)
        && (usesExplicitMargin || Boolean(readExplicitSpacing(wider.margin)));
      const usesExplicitPadding = Boolean(readExplicitSpacing(resolved.padding));
      const resetsButtonPadding = el.type === "button" && overrides.padding !== undefined
        && !usesExplicitPadding && readExplicitSpacing(wider.padding);
      const setsButtonPadding = el.type === "button" && usesExplicitPadding
        && (overrides.padding !== undefined || overrides.buttonSize !== undefined);
      for (const [key, value] of Object.entries(overrides)) {
        if (BASE_ONLY_STYLE_KEYS.has(key as ElementStyleKey)) continue;
        if (key === "margin" && changesMargin) continue;
        if (el.type !== "button" && LAYOUT_ELEMENT_TYPES.has(el.type) && (key === "color" || key === "backgroundColor")) continue;
        let selector = `#${el.id}`;
        let declaration: string;
        if (key === "padding" && el.type === "blockquote") {
          declaration = spacingDeclarations(getQuotePaddingVariables(resolved.padding), true);
        } else if (key === "padding" && (usesExplicitPadding || readExplicitSpacing(wider.padding))) {
          if (el.type === "button") continue;
          declaration = `padding: ${getBlockPaddingCSS(value as string, el.type === "list" ? "1.25rem" : "")} !important;`;
        } else if (key === "align" && (el.type === "button" || el.type === "image")) {
          if (el.type === "button") selector += "-wrapper";
          declaration = `justify-content: ${value === "center" ? "center" : value === "right" ? "flex-end" : "flex-start"} !important;`;
        } else {
          if (el.type === "image") {
            if (key === "imageWidth") selector += "-image";
            else if (["aspectRatio", "imageShadow", "borderRadius"].includes(key)) selector += "-media";
            else if (key === "objectFit") selector += "-img";
          }
          declaration = getCSSDeclaration(key, value as string, el.type, palette);
        }
        if (!declaration) continue;
        targets.set(selector, [...(targets.get(selector) || []), declaration]);
      }
      if (changesMargin && el.type !== "button") {
        const selector = `#${el.id}`;
        const marginStyles = getBlockMarginStyles(el.type, resolved, fillsBlockWidth(el.type, resolved));
        targets.set(selector, [...(targets.get(selector) || []), spacingDeclarations(marginStyles, true)]);
      }
      if (el.type === "paragraph" && resolved.borderStyle && resolved.borderStyle !== "none" &&
          ("borderStyle" in overrides || "borderWidth" in overrides || "borderColor" in overrides)) {
        const selector = `#${el.id}`;
        const declarations = targets.get(selector) || [];
        const { borderWidth, borderColor } = getStyleProps(el, device, palette);
        if (!resolved.borderWidth) declarations.push(`border-width: ${borderWidth} !important;`);
        if (!resolved.borderColor) declarations.push(`border-color: ${borderColor} !important;`);
        targets.set(selector, declarations);
      }
      if (el.type !== "button" && LAYOUT_ELEMENT_TYPES.has(el.type) &&
          ("color" in overrides || "backgroundColor" in overrides)) {
        const { color, backgroundColor } = getStyleProps(el, device, palette);
        const selector = `#${el.id}`;
        targets.set(selector, [...(targets.get(selector) || []),
          `background-color: ${backgroundColor || "transparent"} !important; color: ${color || "inherit"} !important;`]);
      }
      if (el.type === "button") {
        const selector = `#${el.id}`;
        const wrapperSelector = `${selector}-wrapper`;
        if (Object.keys(overrides).some(key => ["color", "buttonVariant", "borderStyle", "borderWidth", "borderColor"].includes(key))) {
          targets.set(`#${el.id}`, [...(targets.get(`#${el.id}`) || []), getButtonAppearanceCSS(resolved, palette, true)]);
        }
        if (overrides.buttonWidth || overrides.align) {
          const align = resolved.buttonWidth === "full" ? "center" : resolved.align === "right" ? "flex-end" : resolved.align === "center" ? "center" : "flex-start";
          targets.set(wrapperSelector, [`justify-content: ${align} !important;`]);
        }
        if (changesMargin) {
          const wrapperMargin = usesExplicitMargin ? getBlockMarginStyles(el.type, resolved, true) : { width: "100%", margin: "0" };
          const innerMargin = usesExplicitMargin ? "margin: 0 !important;" : getCSSDeclaration("margin", resolved.margin || "space-none", el.type, palette);
          targets.set(wrapperSelector, [...(targets.get(wrapperSelector) || []), spacingDeclarations(wrapperMargin, true)]);
          targets.set(selector, [...(targets.get(selector) || []), innerMargin]);
        }
        if (resetsButtonPadding || setsButtonPadding || overrides.buttonSize) {
          const declarations = targets.get(selector) || [];
          if (resetsButtonPadding) declarations.push(getCSSDeclaration("buttonSize", resolved.buttonSize || "md", el.type, palette));
          if (resolved.padding && (setsButtonPadding || resetsButtonPadding)) declarations.push(`padding: ${getBlockPaddingCSS(resolved.padding)} !important;`);
          if (setsButtonPadding) declarations.push("height: auto !important;");
          if (resolved.fontSize) declarations.push(getCSSDeclaration("fontSize", resolved.fontSize, el.type, palette));
          if (resolved.fontWeight) declarations.push(getCSSDeclaration("fontWeight", resolved.fontWeight, el.type, palette));
          targets.set(selector, declarations);
        }
      }
      for (const [selector, declarations] of targets) rules.push(`${selector} { ${declarations.join(" ")} }`);
    }
  }

  return [
    baseRules.join("\n"),
    tabletRules.length ? `@media (max-width: ${TABLET_MAX_WIDTH}px) {\n${tabletRules.join("\n")}\n}` : "",
    mobileRules.length ? `@media (max-width: ${MOBILE_MAX_WIDTH}px) {\n${mobileRules.join("\n")}\n}` : "",
  ].filter(Boolean).join("\n");
}
