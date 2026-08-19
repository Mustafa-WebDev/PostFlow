import { Sun, Moon } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import "./ThemeToggle.css";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      className="theme-toggle-btn"
      onClick={toggleTheme}
      title={`Switch to ${theme === "dark" ? "Light" : "Dark"} Mode`}
      aria-label="Toggle light/dark theme"
    >
      {theme === "dark" ? (
        <>
          <Sun size={15} className="theme-icon sun" />
          <span className="theme-toggle-text">Light</span>
        </>
      ) : (
        <>
          <Moon size={15} className="theme-icon moon" />
          <span className="theme-toggle-text">Dark</span>
        </>
      )}
    </button>
  );
}
