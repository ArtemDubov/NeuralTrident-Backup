import React from "react";
import { useLayout } from "../../contexts/LayoutContext";
import Header from "./Header";

const SIDEBAR_W = 240;

export default React.memo(function PageShell({
  children,
  showBackButton = false,
  backTo = "/dashboard",
  backText = "Назад",
  currentTheme,
  maxWidth = "1200px",
}) {
  const { mode } = useLayout();
  const isSidebar = mode === "sidebar";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: currentTheme?.background || "#f5f5f5",
        color: currentTheme?.text || "#333",
      }}
    >
      <Header
        showBackButton={showBackButton}
        backTo={backTo}
        backText={backText}
      />

      <main
        style={{
          flex: 1,
          maxWidth: maxWidth,
          width: "100%",
          boxSizing: "border-box",
          paddingLeft: isSidebar ? SIDEBAR_W + 20 : 20,
          paddingRight: 20,
          paddingTop: 20,
          paddingBottom: 20,
          marginLeft: "auto",
          marginRight: "auto",
        }}
      >
        {children}
      </main>
    </div>
  );
});
