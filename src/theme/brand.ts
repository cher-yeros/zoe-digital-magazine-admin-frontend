// Theme configuration for Zoe Digital Magazine Admin (deep navy Soft UI)

export const brandColors = {
  navy: {
    50: "#e8eef6",
    100: "#d5dde8",
    200: "#b8c4d6",
    300: "#6b9bd1",
    400: "#1a3a5c",
    500: "#0b1f3a",
    600: "#061428",
    700: "#05101f",
    800: "#040c18",
    900: "#030910",
    950: "#0a1018",
  },

  // Alias: primary scale used as "green" historically
  green: {
    50: "#e8eef6",
    100: "#d5dde8",
    200: "#b8c4d6",
    300: "#6b9bd1",
    400: "#1a3a5c",
    500: "#0b1f3a",
    600: "#061428",
    700: "#05101f",
    800: "#040c18",
    900: "#030910",
    950: "#0a1018",
  },

  gold: {
    50: "#fbf6e8",
    100: "#f5ecc8",
    200: "#ead89a",
    300: "#d4b04a",
    400: "#c9a23a",
    500: "#b8912f",
    600: "#9a7a28",
    700: "#7a6120",
    800: "#5c4918",
    900: "#3d3110",
  },

  blue: {
    50: "#e8eef6",
    100: "#d5dde8",
    200: "#b8c4d6",
    300: "#6b9bd1",
    400: "#1a3a5c",
    500: "#0b1f3a",
    600: "#061428",
    700: "#05101f",
    800: "#040c18",
    900: "#030910",
    950: "#0a1018",
  },

  purple: {
    50: "#fbf6e8",
    100: "#f5ecc8",
    200: "#ead89a",
    300: "#d4b04a",
    400: "#c9a23a",
    500: "#b8912f",
    600: "#9a7a28",
    700: "#7a6120",
    800: "#5c4918",
    900: "#3d3110",
    950: "#1a2e24",
  },

  neutral: {
    50: "#f4f6f9",
    100: "#e8edf4",
    200: "#d5dde8",
    300: "#b8c4d6",
    400: "#8a9aaf",
    500: "#5c6b7a",
    600: "#475569",
    700: "#1e293b",
    800: "#1c2a3d",
    900: "#121a26",
    950: "#0a1018",
  },

  success: {
    50: "#eef5f1",
    500: "#0d9f6e",
    600: "#0b7a54",
    700: "#065f42",
  },

  warning: {
    50: "#fffbeb",
    500: "#f59e0b",
    600: "#d97706",
    700: "#b45309",
  },

  error: {
    50: "#fff1f2",
    500: "#f43f5e",
    600: "#e11d48",
    700: "#be123c",
  },

  info: {
    50: "#e8eef6",
    500: "#3b82f6",
    600: "#2563eb",
    700: "#1d4ed8",
  },
};

export const brandTheme = {
  primary: brandColors.navy[500],
  primaryForeground: "#ffffff",
  secondary: brandColors.gold[400],
  secondaryForeground: "#1a2e24",
  accent: brandColors.navy[50],
  accentForeground: brandColors.navy[500],
  muted: brandColors.neutral[100],
  mutedForeground: brandColors.neutral[500],
  background: brandColors.neutral[50],
  foreground: brandColors.neutral[700],
  card: "#ffffff",
  cardForeground: brandColors.neutral[700],
  border: brandColors.neutral[200],
  input: brandColors.neutral[200],
  ring: brandColors.navy[500],
  destructive: brandColors.error[500],
  destructiveForeground: "#ffffff",
};

export const brandThemeDark = {
  primary: "#6b9bd1",
  primaryForeground: "#0a1018",
  secondary: brandColors.gold[300],
  secondaryForeground: "#0a1018",
  accent: "#182433",
  accentForeground: "#eef2f8",
  muted: "#182433",
  mutedForeground: "#8a9aaf",
  background: "#0a1018",
  foreground: "#d8e0ec",
  card: "#121a26",
  cardForeground: "#eef2f8",
  border: "#1c2a3d",
  input: "#1c2a3d",
  ring: "#6b9bd1",
  destructive: "#fb7185",
  destructiveForeground: "#ffffff",
};

export const gradients = {
  primary: `linear-gradient(115deg, ${brandColors.navy[500]}, color-mix(in srgb, ${brandColors.navy[500]}, ${brandColors.gold[400]} 42%))`,
  secondary: `linear-gradient(135deg, ${brandColors.gold[400]} 0%, ${brandColors.navy[500]} 100%)`,
  subtle: `linear-gradient(135deg, ${brandColors.navy[50]} 0%, #f4f6f9 100%)`,
  dark: `linear-gradient(135deg, ${brandColors.navy[800]} 0%, ${brandColors.navy[600]} 100%)`,
};

export const brandSpacing = {
  xs: "0.25rem",
  sm: "0.5rem",
  md: "1rem",
  lg: "1.5rem",
  xl: "2rem",
  "2xl": "3rem",
  "3xl": "4rem",
};

export const brandTypography = {
  fontFamily: {
    sans: ["Plus Jakarta Sans", "system-ui", "sans-serif"],
    display: ["Outfit", "Plus Jakarta Sans", "system-ui", "sans-serif"],
  },
  fontSize: {
    xs: "0.75rem",
    sm: "0.875rem",
    base: "0.9375rem",
    lg: "1.125rem",
    xl: "1.25rem",
    "2xl": "1.5rem",
    "3xl": "1.875rem",
    "4xl": "2.25rem",
    "5xl": "3rem",
  },
  fontWeight: {
    normal: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
  },
};

/** @deprecated Use zoeTheme — kept for ThemeProvider compatibility */
export const goteraTheme = {
  colors: brandColors,
  theme: brandTheme,
  themeDark: brandThemeDark,
  gradients,
  spacing: brandSpacing,
  typography: brandTypography,
};

export const zoeTheme = goteraTheme;
