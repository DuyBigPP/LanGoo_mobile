import React, { createContext, useContext, useMemo, useRef, useState } from "react";
import { useColorScheme } from "react-native";
import { darkPalette, lightPalette, type Palette } from "./palette";
import { fontSize, fontWeight, radius, spacing } from "./tokens";

export interface Theme {
  mode: "light" | "dark";
  colors: Palette;
  spacing: typeof spacing;
  radius: typeof radius;
  fontSize: typeof fontSize;
  fontWeight: typeof fontWeight;
}

const lightTheme: Theme = {
  mode: "light",
  colors: lightPalette,
  spacing,
  radius,
  fontSize,
  fontWeight,
};

const darkTheme: Theme = {
  mode: "dark",
  colors: darkPalette,
  spacing,
  radius,
  fontSize,
  fontWeight,
};

export type ThemeChoice = "system" | "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  /** Lựa chọn của người dùng; "system" = theo chế độ của máy. */
  choice: ThemeChoice;
  setChoice: (choice: ThemeChoice) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Provider theme: mặc định theo hệ thống, có thể ghi đè thủ công. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [choice, setChoice] = useState<ThemeChoice>("system");

  // Vừa trả quyền lại cho hệ thống thì RN trả null tới khi máy báo đổi -> null nghĩa là "chưa đổi", giữ giá trị trước
  const lastScheme = useRef(systemScheme);
  if (systemScheme) lastScheme.current = systemScheme;
  const mode = choice !== "system" ? choice : lastScheme.current === "dark" ? "dark" : "light";

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: mode === "dark" ? darkTheme : lightTheme,
      choice,
      setChoice,
    }),
    [mode, choice],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme phải dùng trong <ThemeProvider>");
  return context.theme;
}

export function useThemeControls(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useThemeControls phải dùng trong <ThemeProvider>");
  return context;
}
