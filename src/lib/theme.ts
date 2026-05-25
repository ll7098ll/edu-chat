/**
 * Helper to dynamically shift the OKLCH brand theme color coordinates in document.documentElement.
 * Maps theme choices to hue and chroma coordinates optimized for Light and Dark modes.
 */
export type ThemeColorType = "indigo" | "violet" | "emerald" | "rose";

export function applyThemeColor(themeColor?: ThemeColorType) {
  const root = document.documentElement;
  if (!themeColor) {
    root.style.removeProperty("--theme-hue");
    root.style.removeProperty("--theme-chroma-light");
    root.style.removeProperty("--theme-chroma-dark");
    return;
  }

  // Oklch mapping for premium visual harmony
  const themeMap: Record<ThemeColorType, { hue: string; chromaLight: string; chromaDark: string }> = {
    indigo: { hue: "260", chromaLight: "0.22", chromaDark: "0.25" },
    violet: { hue: "295", chromaLight: "0.20", chromaDark: "0.22" },
    emerald: { hue: "150", chromaLight: "0.18", chromaDark: "0.20" },
    rose: { hue: "25", chromaLight: "0.22", chromaDark: "0.24" },
  };

  const selected = themeMap[themeColor] || themeMap.indigo;
  root.style.setProperty("--theme-hue", selected.hue);
  root.style.setProperty("--theme-chroma-light", selected.chromaLight);
  root.style.setProperty("--theme-chroma-dark", selected.chromaDark);
}
