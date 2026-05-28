import React, { useCallback, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useAuth } from "../../contexts/AuthContext";
import { useLayout } from "../../contexts/LayoutContext";
import { useTheme } from "../../contexts/ThemeContext";
import {
  faClone,
  faUser,
  faBars,
  faXmark,
  faArrowLeft,
  faBolt,
  faStar,
  faChartBar,
  faBook,
  faComments,
  faTrophy,
  faGlobe,
  faRightFromBracket,
  faDesktop,
  faTableColumns,
  faPalette,
} from "../../utils/icons";

const SIDEBAR_W = 240;
const COLLAPSED_W = 68;

const navItems = [
  { to: "/dashboard", label: "Дашборд", icon: faChartBar },
  { to: "/card-sets", label: "Наборы", icon: faBook },
  { to: "/languages", label: "Языки", icon: faGlobe },
  { to: "/leaderboard", label: "Лидеры", icon: faTrophy },
  { to: "/favorites", label: "Избранное", icon: faStar },
  { to: "/training/select", label: "Тренировка", icon: faBolt },
  { to: "/chat", label: "Чаты", icon: faComments },
  { to: "/settings/theme", label: "Интерфейс", icon: faPalette },
];

/* ===== SIDEBAR (for sidebar layout mode) ===== */
function Sidebar({ showBackButton, backTo, backText }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { currentTheme } = useTheme();
  const { mode, setMode } = useLayout();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    if (isMobile) setCollapsed(false);
  }, [isMobile]);

  const handleLogout = useCallback(() => {
    logout();
    navigate("/");
  }, [logout, navigate]);
  const handleBack = useCallback(() => navigate(backTo), [navigate, backTo]);
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  
  // Toggle between sidebar and header mode
  const handleToggleLayout = useCallback(() => {
    setMode(mode === "header" ? "sidebar" : "header");
  }, [mode, setMode]);

  const w = isMobile ? 280 : collapsed ? COLLAPSED_W : SIDEBAR_W;
  const bg =
    currentTheme.surface ||
    (currentTheme.mode === "dark" ? "#1a1a2e" : "#ffffff");
  const bdr =
    currentTheme.border ||
    (currentTheme.mode === "dark" ? "#2a2a3e" : "#e8e8e8");
  const txt =
    currentTheme.text || (currentTheme.mode === "dark" ? "#fff" : "#1a1a2e");
  const muted =
    currentTheme.textMuted || (currentTheme.mode === "dark" ? "#888" : "#666");
  const primary = currentTheme.primary || "#667eea";
  const hover =
    currentTheme.mode === "dark"
      ? "rgba(255,255,255,0.07)"
      : "rgba(0,0,0,0.04)";

  return (
    <>
      {isMobile && mobileOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            zIndex: 999,
          }}
          onClick={closeMobile}
        />
      )}

      {/* Mobile top bar */}
      {isMobile && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            height: 54,
            background: bg,
            borderBottom: `1px solid ${bdr}`,
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "0 14px",
            zIndex: 90,
          }}
        >
          <button
            onClick={() => setMobileOpen(true)}
            style={{
              background: "transparent",
              border: "none",
              color: txt,
              cursor: "pointer",
              padding: "6px 8px",
              borderRadius: 6,
              fontSize: 20,
            }}
          >
            <FontAwesomeIcon icon={faBars} />
          </button>
          <FontAwesomeIcon
            icon={faClone}
            style={{ fontSize: 20, color: txt }}
          />
          <span style={{ fontSize: 15, fontWeight: 700, color: txt }}>
            NeuralCards
          </span>
        </div>
      )}

      {/* Sidebar */}
      <aside
        style={{
          position: "fixed",
          top: isMobile ? 0 : 0,
          left: 0,
          bottom: 0,
          width: isMobile ? 280 : w,
          minWidth: isMobile ? 280 : w,
          background: bg,
          borderRight: isMobile ? "none" : `1px solid ${bdr}`,
          display: "flex",
          flexDirection: "column",
          transform: isMobile
            ? mobileOpen
              ? "translateX(0)"
              : "translateX(-100%)"
            : "none",
          zIndex: isMobile ? 1000 : 100,
          overflow: "hidden",
        }}
      >
        {/* Logo row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 12px",
            borderBottom: `1px solid ${bdr}`,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              overflow: "hidden",
            }}
          >
            <FontAwesomeIcon
              icon={faClone}
              style={{ 
                fontSize: 22, 
                color: txt,
                flexShrink: 0,
              }}
            />
            {(!collapsed || isMobile) && (
              <span
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: txt,
                  whiteSpace: "nowrap",
                }}
              >
                NeuralCards
              </span>
            )}
          </div>
          {!isMobile && (
            <button
              onClick={handleToggleLayout}
              style={{
                background: hover,
                border: "none",
                cursor: "pointer",
                padding: "5px 7px",
                borderRadius: 6,
                color: muted,
                fontSize: 12,
                display: "flex",
                alignItems: "center",
              }}
              title="Переключить на хедер"
            >
              <FontAwesomeIcon icon={faDesktop} style={{ fontSize: 14 }} />
            </button>
          )}
          {isMobile && (
            <button
              onClick={closeMobile}
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "5px 7px",
                borderRadius: 6,
                color: muted,
                fontSize: 16,
              }}
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          )}
        </div>

        {/* Back button */}
        {showBackButton && !isMobile && (
          <button
            onClick={handleBack}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              background: "transparent",
              color: muted,
              border: "none",
              borderBottom: `1px solid ${bdr}`,
              cursor: "pointer",
              fontSize: 13,
              justifyContent: collapsed ? "center" : "flex-start",
            }}
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            {!collapsed && backText}
          </button>
        )}

        {/* Nav */}
        <nav style={{ flex: 1, padding: "6px 0", overflowY: "auto" }}>
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={isMobile ? closeMobile : undefined}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                textDecoration: "none",
                padding: collapsed && !isMobile ? "12px 0" : "11px 16px",
                color: txt,
                justifyContent:
                  collapsed && !isMobile ? "center" : "flex-start",
                margin: "2px 8px",
                borderRadius: 8,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = hover;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
              }}
              title={collapsed && !isMobile ? item.label : undefined}
            >
              <FontAwesomeIcon
                icon={item.icon}
                style={{
                  fontSize: 17,
                  width: 22,
                  textAlign: "center",
                  flexShrink: 0,
                  color: muted,
                }}
              />
              {(!collapsed || isMobile) && (
                <span
                  style={{
                    fontSize: 13.5,
                    fontWeight: 500,
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.label}
                </span>
              )}
            </Link>
          ))}
        </nav>

        {/* Bottom */}
        <div style={{ padding: "8px 0", borderTop: `1px solid ${bdr}` }}>
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                onClick={isMobile ? closeMobile : undefined}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 16px",
                  textDecoration: "none",
                  margin: "2px 8px",
                  borderRadius: 8,
                  justifyContent:
                    collapsed && !isMobile ? "center" : "flex-start",
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    background: primary,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 13,
                    flexShrink: 0,
                  }}
                >
                  {(user?.name || "?").charAt(0).toUpperCase()}
                </div>
                {(!collapsed || isMobile) && (
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: txt,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {user?.name || "Профиль"}
                  </span>
                )}
              </Link>
              <button
                onClick={() => {
                  handleLogout();
                  if (isMobile) closeMobile();
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  width: "100%",
                  padding: collapsed && !isMobile ? "10px 0" : "10px 16px",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: muted,
                  justifyContent:
                    collapsed && !isMobile ? "center" : "flex-start",
                  margin: "2px 8px",
                  borderRadius: 8,
                }}
              >
                <FontAwesomeIcon
                  icon={faRightFromBracket}
                  style={{
                    fontSize: 16,
                    width: 22,
                    textAlign: "center",
                    flexShrink: 0,
                  }}
                />
                {(!collapsed || isMobile) && (
                  <span style={{ fontSize: 13, fontWeight: 500 }}>Выйти</span>
                )}
              </button>
            </>
          ) : (
            <Link
              to="/login"
              onClick={isMobile ? closeMobile : undefined}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "10px 16px",
                textDecoration: "none",
                margin: "4px 12px",
                borderRadius: 8,
                background: `linear-gradient(135deg, ${primary}, ${currentTheme.secondary || "#764ba2"})`,
                color: "#fff",
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              <FontAwesomeIcon icon={faUser} />
              {(!collapsed || isMobile) && "Войти"}
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}

/* ===== TOP HEADER (for header layout mode) ===== */
function TopHeader({ showBackButton, backTo, backText }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { setMode } = useLayout();
  const { currentTheme } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const handleBack = useCallback(() => navigate(backTo), [navigate, backTo]);
  const handleLogout = useCallback(() => {
    logout();
    navigate("/");
  }, [logout, navigate]);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const bg = currentTheme.headerBackground || "#1a1a2e";
  const txt = currentTheme.headerText || "#fff";
  const surface =
    currentTheme.surface || (currentTheme.mode === "dark" ? "#1e1e2f" : "#fff");
  const bdr =
    currentTheme.border ||
    (currentTheme.mode === "dark" ? "#2a2a3e" : "#e0e0e0");
  const primary = currentTheme.primary || "#667eea";

  // Unified hover style for header buttons/links
  const hoverBg = "rgba(255,255,255,0.1)";

  return (
    <>
      {isMobile && menuOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 1499,
          }}
          onClick={closeMenu}
        />
      )}

      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 1500,
          background: bg,
          borderBottom: `1px solid ${currentTheme.border || "rgba(255,255,255,0.1)"}`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "0 20px",
            height: 56,
          }}
        >
          {/* Left: Logo & Mobile Burger */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {isMobile && (
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: txt,
                  cursor: "pointer",
                  padding: "8px 10px",
                  borderRadius: 6,
                  fontSize: 18,
                }}
              >
                <FontAwesomeIcon icon={menuOpen ? faXmark : faBars} />
              </button>
            )}
            
            <div 
              style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: 10,
              }}
            >
              <FontAwesomeIcon
                icon={faClone}
                style={{ 
                  fontSize: 22, 
                  color: txt,
                  flexShrink: 0,
                }}
              />
              {!isMobile && (
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: 700,
                    color: txt,
                    whiteSpace: "nowrap",
                  }}
                >
                  NeuralCards
                </span>
              )}
            </div>
          </div>

          {/* Center: Desktop nav */}
          {!isMobile && (
            <nav
              style={{
                display: "flex",
                gap: 4,
                alignItems: "center",
                position: "absolute",
                left: "50%",
                transform: "translateX(-50%)",
              }}
            >
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  style={{
                    textDecoration: "none",
                    padding: "8px 12px",
                    borderRadius: 6,
                    color: txt,
                    fontWeight: 500,
                    fontSize: 13,
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = hoverBg;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <FontAwesomeIcon icon={item.icon} style={{ fontSize: 15 }} />
                  {item.label}
                </Link>
              ))}
            </nav>
          )}

          {/* Right: Actions */}
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
            {/* Back button */}
            {showBackButton && (
              <button
                onClick={handleBack}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 14px",
                  background: "transparent",
                  color: txt,
                  border: `1px solid ${bdr}`,
                  borderRadius: 6,
                  cursor: "pointer",
                  fontSize: 13,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = hoverBg;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <FontAwesomeIcon icon={faArrowLeft} />
                {!isMobile && backText}
              </button>
            )}

            {/* Layout toggle */}
            {!isMobile && (
              <button
                onClick={() => setMode("sidebar")}
                style={{
                  background: "transparent",
                  border: "none",
                  color: txt,
                  cursor: "pointer",
                  padding: "8px 12px",
                  borderRadius: 6,
                  fontSize: 13,
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                }}
                title="Переключить на боковую панель"
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = hoverBg;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <FontAwesomeIcon icon={faTableColumns} style={{ fontSize: 15 }} />
              </button>
            )}

            {/* Profile / Login */}
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    background: primary,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                    fontWeight: 700,
                    fontSize: 14,
                    textDecoration: "none",
                    flexShrink: 0,
                  }}
                >
                  {(user?.name || "?").charAt(0).toUpperCase()}
                </Link>
              </>
            ) : (
              <Link
                to="/login"
                style={{
                  padding: "7px 18px",
                  borderRadius: 6,
                  border: `1px solid ${primary}`,
                  background: "transparent",
                  color: txt,
                  fontWeight: 600,
                  fontSize: 13,
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = hoverBg;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                Войти
              </Link>
            )}
          </div>
        </div>

        {/* Mobile menu */}
        {isMobile && menuOpen && (
          <nav
            style={{
              position: "fixed",
              top: 56,
              left: 0,
              right: 0,
              bottom: 0,
              background: surface,
              zIndex: 1500,
              padding: "8px 0",
              overflowY: "auto",
            }}
          >
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={closeMenu}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "14px 20px",
                  textDecoration: "none",
                  color: currentTheme.text || "#333",
                  fontSize: 15,
                  fontWeight: 500,
                }}
              >
                <FontAwesomeIcon
                  icon={item.icon}
                  style={{ width: 22, textAlign: "center", color: primary }}
                />
                {item.label}
              </Link>
            ))}
            <div
              style={{
                borderTop: `1px solid ${bdr}`,
                marginTop: 8,
                paddingTop: 8,
              }}
            >
              <button
                onClick={() => {
                  setMode("sidebar");
                  closeMenu();
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  width: "100%",
                  padding: "14px 20px",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: currentTheme.text || "#333",
                  fontSize: 15,
                }}
              >
                <FontAwesomeIcon
                  icon={faTableColumns}
                  style={{ width: 22, textAlign: "center", color: primary }}
                />
                Боковая панель
              </button>
              {isAuthenticated && (
                <button
                  onClick={() => {
                    handleLogout();
                    closeMenu();
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    width: "100%",
                    padding: "14px 20px",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: currentTheme.textMuted || "#888",
                    fontSize: 15,
                  }}
                >
                  <FontAwesomeIcon
                    icon={faRightFromBracket}
                    style={{ width: 22, textAlign: "center" }}
                  />
                  Выйти
                </button>
              )}
            </div>
          </nav>
        )}
      </header>
    </>
  );
}

/* ===== Main Header Component ===== */
export default React.memo(function Header({
  showBackButton = false,
  backTo = "/dashboard",
  backText = "Назад",
}) {
  const { mode } = useLayout();
  return mode === "sidebar" ? (
    <Sidebar
      showBackButton={showBackButton}
      backTo={backTo}
      backText={backText}
    />
  ) : (
    <TopHeader
      showBackButton={showBackButton}
      backTo={backTo}
      backText={backText}
    />
  );
});
