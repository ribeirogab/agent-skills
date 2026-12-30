let sketchTheme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
try {
  sketchTheme = localStorage.getItem("sketch-theme") ?? sketchTheme;
} catch {}
document.documentElement.dataset.theme = document.documentElement.dataset.themeOnly || sketchTheme;
