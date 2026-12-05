"use client";

import { useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { PageSettings } from "@/types/builder";
import { formatColor, hsvaToRgba, parseColor, readColorInput, rgbaToHex, rgbaToHsva, STANDARD_SWATCHES, type HSVA } from "@/lib/color-utils";
import AnchoredPopup from "../anchored-popup";
import pickerStyles from "./color-picker.module.css";

export type ColorFormat = "hex" | "rgb" | "hsl";

interface ColorPickerPopoverProps {
  anchor: HTMLButtonElement;
  value: string;
  onChange: (value: string) => void;
  format: ColorFormat;
  onFormatChange: (format: ColorFormat) => void;
  themePalette?: PageSettings["themePalette"];
  onClose: () => void;
}

const colorNames = ["White", "Black", "Transparent", "Slate", "Red", "Orange", "Amber", "Green", "Cyan", "Blue", "Violet", "Pink"];
const themeColors = [
  ["darkSlate", "Dark background"], ["deepTeal", "Muted text"], ["cyanActive", "Primary accent"],
  ["skyBlue", "Highlight"], ["iceBlue", "Soft accent"],
] as const;

const hueTrack = "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)";
const alphaChecks = "conic-gradient(#d4d4d8 25%, #fff 0 50%, #d4d4d8 0 75%, #fff 0) left center / 8px 8px repeat";
const colorKey = (color: string) => {
  const rgba = parseColor(color);
  return rgba.a === 0 ? "transparent" : rgbaToHex(rgba);
};
const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));

export default function ColorPickerPopover({
  anchor, value, onChange, format, onFormatChange, themePalette, onClose,
}: ColorPickerPopoverProps) {
  const [text, setText] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [channels, setChannels] = useState<{ value: string; hsva: HSVA } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const instructionsId = useId();
  const hsva = channels?.value === value ? channels.hsva : rgbaToHsva(parseColor(value));
  const currentHex = formatColor(hsva, "hex");
  const { r, g, b } = hsvaToRgba(hsva);
  const opaque = `rgb(${r}, ${g}, ${b})`;
  const opacity = Math.round(hsva.a * 100);
  const selectedColor = colorKey(currentHex);
  const swatchGroups = [
    ...(themePalette ? [{
      label: "Theme colors",
      columns: "grid-cols-5",
      swatches: themeColors.map(([key, label]) => ({ key, label, color: themePalette[key] })),
    }] : []),
    {
      label: "Presets",
      columns: "grid-cols-6",
      swatches: STANDARD_SWATCHES.map((color, index) => ({ key: color, label: colorNames[index], color })),
    },
  ];
  const selectedSwatch = swatchGroups.flatMap(group => group.swatches).find(swatch => colorKey(swatch.color) === selectedColor)?.key;

  const clearText = () => {
    setText(null);
    setInvalid(false);
  };

  const updateChannels = (update: Partial<HSVA>) => {
    const next = { ...hsva, ...update };
    const hex = formatColor(next, "hex");
    setChannels({ value: hex === currentHex ? value : hex, hsva: next });
    clearText();
    if (hex !== currentHex) onChange(hex);
  };

  const selectSwatch = (color: string) => {
    if (color === "transparent") {
      const next = { ...hsva, a: 0 };
      const hex = formatColor(next, "hex");
      setChannels({ value: hex, hsva: next });
      onChange(hex);
    } else {
      setChannels(null);
      onChange(color);
    }
    clearText();
  };

  const pickFromArea = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    updateChannels({
      s: Math.round(clamp((event.clientX - rect.left) / rect.width, 1) * 100),
      v: Math.round((1 - clamp((event.clientY - rect.top) / rect.height, 1)) * 100),
    });
  };

  return (
    <AnchoredPopup anchor={anchor} onClose={onClose} width={272} maxHeight={494}
      className="flex flex-col gap-2.5 p-3">
      <div>
        <p id={instructionsId} className="sr-only">Use left and right arrows for saturation, and up and down for brightness.</p>
        <div
          role="group"
          aria-label={`Saturation ${Math.round(hsva.s)}%, brightness ${Math.round(hsva.v)}%`}
          aria-describedby={instructionsId}
          tabIndex={0}
          data-popup-initial-focus
          onPointerDown={event => {
            if (event.button !== 0 || !event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            pickFromArea(event);
          }}
          onPointerMove={event => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) pickFromArea(event);
          }}
          onPointerUp={event => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) pickFromArea(event);
          }}
          onKeyDown={event => {
            const step = event.shiftKey ? 10 : 1;
            const direction = event.key;
            if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(direction)) return;
            event.preventDefault();
            if (direction === "ArrowLeft" || direction === "ArrowRight") {
              updateChannels({ s: clamp(Math.round(hsva.s) + (direction === "ArrowLeft" ? -step : step), 100) });
            } else {
              updateChannels({ v: clamp(Math.round(hsva.v) + (direction === "ArrowDown" ? -step : step), 100) });
            }
          }}
          style={{ background: `linear-gradient(to bottom, transparent, #000), linear-gradient(to right, #fff, transparent), hsl(${hsva.h}, 100%, 50%)` }}
          data-builder-cursor="crosshair"
          className="relative h-25 w-full touch-none rounded-lg select-none"
        >
          <span aria-hidden="true"
            className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#27272a]"
            style={{ left: `${hsva.s}%`, top: `${100 - hsva.v}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div aria-hidden="true" className={`relative size-8 shrink-0 overflow-hidden rounded-full border border-panel-border ${pickerStyles.checkerboard}`}>
          <span className="absolute inset-0" style={{ backgroundColor: formatColor(hsva, "rgb") }} />
        </div>
        <div className="min-w-0 flex-1">
          <label className="block text-xs font-medium text-foreground">
            <span className="flex items-center justify-between"><span>Hue</span><span aria-hidden="true" className="text-text-muted">{Math.round(hsva.h)}°</span></span>
            <input type="range" min={0} max={360} value={Math.round(hsva.h)} aria-valuetext={`${Math.round(hsva.h)} degrees`}
              onChange={event => updateChannels({ h: event.target.valueAsNumber })} className={pickerStyles.range}
              style={{ "--color-track": hueTrack } as CSSProperties} />
          </label>
          <label className="block text-xs font-medium text-foreground">
            <span className="flex items-center justify-between"><span>Opacity</span><span aria-hidden="true" className="text-text-muted">{opacity}%</span></span>
            <input type="range" min={0} max={100} value={opacity} aria-valuetext={`${opacity}%`}
              onChange={event => updateChannels({ a: event.target.valueAsNumber / 100 })} className={pickerStyles.range}
              style={{ "--color-track": `linear-gradient(to right, rgba(${r}, ${g}, ${b}, 0), ${opaque}), ${alphaChecks}` } as CSSProperties} />
          </label>
        </div>
      </div>

      <form
        onSubmit={event => {
          event.preventDefault();
          if (text === null) return;
          const next = readColorInput(text);
          inputRef.current?.focus({ preventScroll: true });
          if (!next) { setInvalid(true); return; }
          setChannels(null);
          onChange(next);
          clearText();
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-foreground">Color value</span>
          <select aria-label="Color format" value={format} onChange={event => onFormatChange(event.target.value as ColorFormat)}
            className="rounded border border-panel-border bg-background px-1 py-0.5 text-xs text-foreground">
            <option value="hex">HEX</option>
            <option value="rgb">RGB</option>
            <option value="hsl">HSL</option>
          </select>
        </div>
        <div className="mt-1 flex gap-1.5">
          <input ref={inputRef} type="text" aria-label="Color value" autoComplete="off" autoCapitalize="off" spellCheck={false}
            value={text ?? formatColor(hsva, format)} aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined}
            onChange={event => { setText(event.target.value); setInvalid(false); }}
            className="h-8 min-w-0 flex-1 rounded-md border border-panel-border bg-background px-2 font-mono text-xs text-foreground" />
          <button type="submit" disabled={text === null} className="h-8 shrink-0 rounded-md bg-accent-soft px-2 text-xs font-semibold text-foreground enabled:hover:bg-accent-highlight disabled:opacity-50">
            Apply
          </button>
        </div>
        {invalid && <p id={errorId} role="alert" className="mt-1 text-xs text-text-muted">Enter a valid HEX, RGB, or HSL color.</p>}
      </form>

      {swatchGroups.map(group => (
        <div key={group.label} role="group" aria-label={group.label} className="border-t border-panel-border pt-2">
          <p className="mb-1.5 text-xs font-semibold text-text-muted">{group.label}</p>
          <div className={`grid gap-1.5 ${group.columns}`}>
            {group.swatches.map(({ key, color, label }) => {
              const selected = selectedSwatch === key;
              const name = label === "Transparent" ? label : `${label} (${color})`;
              return (
                <button key={key} type="button" aria-label={name} aria-pressed={selected} title={name} onClick={() => selectSwatch(color)}
                  className={`relative h-6 overflow-hidden rounded-md border ${pickerStyles.checkerboard} ${selected ? "border-accent-primary ring-1 ring-accent-primary" : "border-panel-border hover:border-accent-primary"}`}>
                  <span aria-hidden="true" className="absolute inset-0" style={{ backgroundColor: color }} />
                  {selected && <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-xs font-bold text-white [text-shadow:0_1px_3px_#000,0_0_3px_#000]">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </AnchoredPopup>
  );
}
