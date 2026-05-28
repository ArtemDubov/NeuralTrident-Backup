import React, { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheck,
  faInfo,
  faTriangleExclamation,
  faCircleXmark,
} from "../../utils/icons";

/**
 * Компонент красивых уведомлений (Toast)
 * Поддерживает 4 типа: success, info, warning, error
 */
export default function Toast({
  message,
  type = "info",
  onClose,
  duration = 3000,
}) {
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    // Показываем с небольшой задержкой для анимации
    const showTimer = setTimeout(() => setVisible(true), 50);

    // Автоматическое закрытие
    const hideTimer = setTimeout(() => {
      setExiting(true);
      setTimeout(onClose, 400); // Ждём завершения анимации
    }, duration);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [duration, onClose]);

  const icons = {
    success: { icon: faCheck, color: "#2ecc71", bg: "#e8f5e9" },
    info: { icon: faInfo, color: "#3498db", bg: "#e3f2fd" },
    warning: { icon: faTriangleExclamation, color: "#f39c12", bg: "#fff3e0" },
    error: { icon: faCircleXmark, color: "#e74c3c", bg: "#ffebee" },
  };

  const config = icons[type] || icons.info;

  return (
    <div
      style={{
        ...styles.container,
        ...styles[type],
        opacity: visible && !exiting ? 1 : 0,
        transform: visible && !exiting ? "translateY(0)" : "translateY(-20px)",
      }}
    >
      <div
        style={{
          ...styles.iconContainer,
          background: config.bg,
        }}
      >
        <FontAwesomeIcon
          icon={config.icon}
          style={{ color: config.color, fontSize: "18px" }}
        />
      </div>
      <span style={styles.message}>{message}</span>
      <button onClick={onClose} style={styles.closeButton}>
        ✕
      </button>
    </div>
  );
}

const styles = {
  container: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "14px 18px",
    background: "white",
    borderRadius: "12px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
    minWidth: "300px",
    maxWidth: "500px",
    transition: "opacity 0.4s ease, transform 0.4s ease",
    position: "relative",
    overflow: "hidden",
    pointerEvents: "auto",
  },
  success: {
    borderLeft: "4px solid #2ecc71",
  },
  info: {
    borderLeft: "4px solid #3498db",
  },
  warning: {
    borderLeft: "4px solid #f39c12",
  },
  error: {
    borderLeft: "4px solid #e74c3c",
  },
  iconContainer: {
    width: "36px",
    height: "36px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  message: {
    flex: 1,
    fontSize: "14px",
    color: "#333",
    lineHeight: "1.4",
  },
  closeButton: {
    background: "transparent",
    border: "none",
    color: "#999",
    cursor: "pointer",
    fontSize: "16px",
    padding: "4px 8px",
    borderRadius: "6px",
    transition: "all 0.2s",
  },
};
