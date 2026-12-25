import CustomSelect from "../custom-select";
import { SettingsField } from "../settings-panel";

export default function ShadowField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <SettingsField label="Shadow">
      <CustomSelect label="Shadow" value={value} onChange={onChange} options={[
        { value: "none", label: "None" },
        { value: "sm", label: "Small" },
        { value: "md", label: "Medium" },
        { value: "lg", label: "Large" },
        { value: "xl", label: "Extra large" },
        { value: "2xl", label: "2X large" },
        { value: "glow", label: "Glow" },
      ]} />
    </SettingsField>
  );
}
