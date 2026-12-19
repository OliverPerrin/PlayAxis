const matches = (query) => window.matchMedia?.(query).matches ?? false;

export const canHover = () => matches("(hover: hover)");
export const prefersReducedMotion = () =>
  matches("(prefers-reduced-motion: reduce)");
