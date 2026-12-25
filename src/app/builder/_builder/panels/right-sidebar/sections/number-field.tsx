"use client";

import { useId, useState } from "react";
import { inputClass, SettingsField } from "../settings-panel";

interface NumberFieldProps {
  label: string;
  name: string;
  value: number;
  min: number;
  max: number;
  unit: "%" | "px";
  allowDecimal?: boolean;
  onChange: (value: number) => void;
}

// Commit once per edit so an empty or partially typed value never reaches the canvas.
export function NumberField(props: NumberFieldProps) {
  return <NumberDraft key={props.value} {...props} />;
}

function NumberDraft({ label, name, value, min, max, unit, allowDecimal, onChange }: NumberFieldProps) {
  const errorId = useId();
  const [invalid, setInvalid] = useState(false);
  return (
    <SettingsField label={label} hint={invalid && (
      <span id={errorId} role="alert" className="text-red-500">Use a {allowDecimal ? "number" : "whole number"} from {min} to {max}.</span>
    )}>
      <div className="relative">
        <input
          className={`${inputClass} pr-8`}
          aria-label={name}
          aria-describedby={invalid ? errorId : undefined}
          aria-invalid={invalid || undefined}
          type="number" min={min} max={max} step={allowDecimal ? "any" : 1} required defaultValue={value}
          onChange={event => setInvalid(!event.currentTarget.validity.valid)}
          onBlur={event => {
            const field = event.currentTarget;
            if (!field.validity.valid) field.value = String(value);
            else if (field.valueAsNumber !== value) onChange(field.valueAsNumber);
            setInvalid(false);
          }}
          onKeyDown={event => {
            if (event.key === "Escape") {
              event.stopPropagation();
              event.currentTarget.value = String(value);
              setInvalid(false);
            }
            if (event.key === "Enter" && event.currentTarget.validity.valid) event.currentTarget.blur();
          }}
        />
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-xs text-text-muted">{unit}</span>
      </div>
    </SettingsField>
  );
}
