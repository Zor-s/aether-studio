"use client";

import SpacingSection from "./sections/spacing-section";
import TypographySection from "./sections/typography-section";
import BorderSection from "./sections/border-section";
import TextTypeField from "./sections/text-type-field";

export default function StyleInspectorTab() {
  return (
    <>
      <TypographySection fontWeightLabel="Block font weight">
        <TextTypeField />
      </TypographySection>
      <SpacingSection />
      <BorderSection />
    </>
  );
}
