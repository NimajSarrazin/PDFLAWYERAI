/** react-pdf v9/v10 text layer class names */
export function getPageTextLayer(pageEl: HTMLElement): HTMLElement | null {
  return (
    pageEl.querySelector<HTMLElement>(".textLayer") ??
    pageEl.querySelector<HTMLElement>(".react-pdf__Page__textContent")
  );
}

export function readVisibleTextColor(computed: CSSStyleDeclaration): string {
  const color = computed.color;
  if (
    !color ||
    color === "transparent" ||
    color === "rgba(0, 0, 0, 0)" ||
    color === "rgba(0,0,0,0)"
  ) {
    return "#111827";
  }
  return color;
}
