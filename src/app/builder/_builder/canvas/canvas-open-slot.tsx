import { useLayoutEffect, useState, type RefObject } from "react";
import styles from "./canvas-open-slot.module.css";

export default function CanvasOpenSlot({
  anchorRef,
  textRef,
  canDrop,
}: {
  anchorRef: RefObject<HTMLElement | null>;
  textRef: RefObject<HTMLElement | null>;
  canDrop: boolean;
}) {
  const [inline, setInline] = useState(false);
  const [hasGripSpace, setHasGripSpace] = useState(true);

  useLayoutEffect(() => {
    const block = anchorRef.current;
    const text = textRef.current;
    if (!block) return;
    const canvas = block.closest("[data-canvas-scroll]");
    const measure = () => {
      const bounds = block.getBoundingClientRect();
      const clip = canvas?.getBoundingClientRect();
      const left = Math.max(0, clip?.left ?? 0);
      const right = Math.min(window.innerWidth, clip?.right ?? window.innerWidth);
      setHasGripSpace(bounds.left - left >= 24);
      if (text) {
        const range = text.ownerDocument.createRange();
        range.selectNodeContents(text);
        const content = range.getBoundingClientRect();
        const typography = getComputedStyle(text);
        // Keep the drop label clear of the text without changing its wrapping.
        setInline(
          text.offsetHeight <= (parseFloat(typography.lineHeight) || text.offsetHeight) + 1
          && Math.min(bounds.right, right) - content.right >= 72,
        );
      }
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(block);
    if (text) resize.observe(text);
    if (canvas) resize.observe(canvas);
    canvas?.addEventListener("scroll", measure);
    return () => {
      resize.disconnect();
      canvas?.removeEventListener("scroll", measure);
    };
  }, [anchorRef, textRef]);

  return (
    <div className={styles.chrome} data-editor-controls data-open-slot-chrome data-inline={inline} data-grip-in-gutter={hasGripSpace} aria-hidden="true">
      <span className={styles.frame} />
      <span className={styles.grip}>
        <svg width="14" height="16" viewBox="0 0 16 16" fill="currentColor">
          {[6, 10].flatMap(x => [4, 8, 12].map(y => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" />))}
        </svg>
      </span>
      {canDrop && <span className={styles.cue} data-open-slot-label>Drop here</span>}
    </div>
  );
}
