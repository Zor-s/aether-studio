import {
  changeTextRole, clearTextTypeOverrides, getTextTag, hasTextTypeOverrides, TEXT_ROLE_OPTIONS,
} from "@/lib/text-presentation";
import { useBlockSettings } from "../block-settings-panel";
import CustomSelect from "../custom-select";
import { SettingsField } from "../settings-panel";

export default function TextTypeField() {
  const { element, onUpdate } = useBlockSettings();
  const { id, styles } = element;
  return (
    <SettingsField label="Text type" action={hasTextTypeOverrides(styles) && (
      <button
        type="button"
        className="rounded-sm text-xs text-accent-primary hover:underline"
        title="Restore the size, weight, and line height for this text type"
        onClick={() => onUpdate(id, {
          textRole: getTextTag(element.textRole),
          styles: clearTextTypeOverrides(styles),
        })}
      >
        Use type defaults
      </button>
    )}>
      <CustomSelect label="Text type" value={getTextTag(element.textRole)} options={TEXT_ROLE_OPTIONS}
        onChange={value => {
          const updates = changeTextRole(element, value);
          if (updates) onUpdate(id, updates);
        }}
      />
    </SettingsField>
  );
}
