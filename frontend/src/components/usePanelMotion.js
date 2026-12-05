import { useLayoutEffect, useRef } from "react";

// Measure the old layout just before React commits the new order. Animate only panels
// near the viewport, so a long investigation queue never flies across the entire page.
export function usePanelMotion(layout, highContrast) {
  const container = useRef(null);
  const previous = useRef(null);
  function capturePositions() {
    previous.current = new Map(Array.from(container.current?.querySelectorAll("[data-panel]") || [],
      panel => [panel.id, panel.getBoundingClientRect()]));
  }
  useLayoutEffect(() => {
    const positions = previous.current;
    previous.current = null;
    if (!positions || highContrast || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animations = [];
    for (const panel of container.current?.querySelectorAll("[data-panel]") || []) {
      const current = panel.getBoundingClientRect();
      if (current.bottom < 0 || current.top > innerHeight || !panel.animate) continue;
      const before = positions.get(panel.id);
      const nearby = before && Math.abs(before.top - current.top) < innerHeight;
      if (nearby && before.left === current.left && before.top === current.top) continue;
      const from = nearby ? { transform: `translate(${before.left-current.left}px, ${before.top-current.top}px)` }
        : { opacity: 0, transform: "translateY(14px)" };
      animations.push(panel.animate([from, { opacity: 1, transform: "translate(0,0)" }],
        { duration: 360, easing: "cubic-bezier(.2,.8,.2,1)" }));
    }
    return () => animations.forEach(animation => animation.cancel());
  }, [layout, highContrast]);
  return { container, capturePositions };
}
