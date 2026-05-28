import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTheme } from "../../contexts/ThemeContext";
import {
  faGraduationCap,
  faUser,
  faBullseye,
  faBook,
  faRotateRight,
  faFire,
  faPalette,
  faCheck,
  faXmark,
  faTriangleExclamation,
  faCircleInfo,
} from "../../utils/icons";

/**
 * Окно предпросмотра темы в реальном времени.
 * Показывает миниатюру интерфейса с текущими цветами.
 */
export default function ColorPreviewWindow() {
  const { currentTheme } = useTheme();

  return (
    <div
      style={{
        ...styles.previewContainer,
        background: currentTheme.background,
      }}
    >
      <div style={styles.previewHeader}>
        <p style={{ ...styles.previewTitle, color: currentTheme.text }}>
          👁️ Предпросмотр
        </p>
        <p
          style={{
            ...styles.previewSubtitle,
            color: currentTheme.textSecondary,
          }}
        >
          Изменения применяются мгновенно
        </p>
      </div>

      {/* Миниатюра хедера */}
      <div
        style={{
          ...styles.previewHeaderBar,
          background: `linear-gradient(135deg, ${currentTheme.gradientStart}, ${currentTheme.gradientEnd})`,
        }}
      >
        <div style={styles.previewLogo}>
          <FontAwesomeIcon
            icon={faGraduationCap}
            style={{ marginRight: "6px" }}
          />
          NeuralCards
        </div>
        <div style={styles.previewUser}>
          <FontAwesomeIcon icon={faUser} style={{ marginRight: "4px" }} />
          Пользователь
        </div>
      </div>

      {/* Миниатюра контента */}
      <div
        style={{ ...styles.previewContent, background: currentTheme.surface }}
      >
        {/* Быстрые действия */}
        <div style={styles.previewQuickActions}>
          <div
            style={{
              ...styles.previewAction,
              background: currentTheme.cardBackground,
              border: `1px solid ${currentTheme.border}`,
            }}
          >
            <FontAwesomeIcon icon={faBullseye} />
          </div>
          <div
            style={{
              ...styles.previewAction,
              background: currentTheme.cardBackground,
              border: `1px solid ${currentTheme.border}`,
            }}
          >
            <FontAwesomeIcon icon={faBook} />
          </div>
          <div
            style={{
              ...styles.previewAction,
              background: currentTheme.cardBackground,
              border: `1px solid ${currentTheme.border}`,
            }}
          >
            <FontAwesomeIcon icon={faRotateRight} />
          </div>
        </div>

        {/* Статистика */}
        <div style={styles.previewStats}>
          <div
            style={{
              ...styles.previewStat,
              background: currentTheme.backgroundSecondary,
            }}
          >
            <div
              style={{
                ...styles.previewStatValue,
                color: currentTheme.primary,
              }}
            >
              99
            </div>
            <div
              style={{
                ...styles.previewStatLabel,
                color: currentTheme.textSecondary,
              }}
            >
              Карточек
            </div>
          </div>
          <div
            style={{
              ...styles.previewStat,
              background: currentTheme.backgroundSecondary,
            }}
          >
            <div
              style={{
                ...styles.previewStatValue,
                color: currentTheme.primary,
              }}
            >
              15
            </div>
            <div
              style={{
                ...styles.previewStatLabel,
                color: currentTheme.textSecondary,
              }}
            >
              Минут
            </div>
          </div>
          <div
            style={{
              ...styles.previewStat,
              background: currentTheme.backgroundSecondary,
            }}
          >
            <div
              style={{
                ...styles.previewStatValue,
                color: currentTheme.primary,
              }}
            >
              3<FontAwesomeIcon icon={faFire} style={{ fontSize: "12px" }} />
            </div>
            <div
              style={{
                ...styles.previewStatLabel,
                color: currentTheme.textSecondary,
              }}
            >
              Дней
            </div>
          </div>
        </div>

        {/* Кнопки */}
        <div style={styles.previewButtons}>
          <button
            style={{
              ...styles.previewButtonPrimary,
              background: currentTheme.buttonPrimaryBg,
              color: currentTheme.buttonPrimaryText,
            }}
          >
            Основная кнопка
          </button>
          <button
            style={{
              ...styles.previewButtonSecondary,
              background: currentTheme.buttonSecondaryBg,
              color: currentTheme.buttonSecondaryText,
            }}
          >
            Вторичная
          </button>
        </div>

        {/* Семантические цвета */}
        <div style={styles.previewSemantic}>
          <div
            style={{
              ...styles.previewBadge,
              background: currentTheme.success,
              color: "#fff",
            }}
          >
            <FontAwesomeIcon icon={faCheck} style={{ marginRight: "4px" }} />
            Успех
          </div>
          <div
            style={{
              ...styles.previewBadge,
              background: currentTheme.error,
              color: "#fff",
            }}
          >
            <FontAwesomeIcon icon={faXmark} style={{ marginRight: "4px" }} />
            Ошибка
          </div>
          <div
            style={{
              ...styles.previewBadge,
              background: currentTheme.warning,
              color: "#fff",
            }}
          >
            <FontAwesomeIcon
              icon={faTriangleExclamation}
              style={{ marginRight: "4px" }}
            />
            Пред
          </div>
          <div
            style={{
              ...styles.previewBadge,
              background: currentTheme.info,
              color: "#fff",
            }}
          >
            <FontAwesomeIcon
              icon={faCircleInfo}
              style={{ marginRight: "4px" }}
            />
            Инфо
          </div>
        </div>

        {/* Ссылка */}
        <a
          href="#preview"
          onClick={(e) => e.preventDefault()}
          style={{
            ...styles.previewLink,
            color: currentTheme.linkColor,
          }}
        >
          Пример ссылки →
        </a>
      </div>

      {/* Палитра всех цветов */}
      <div style={styles.colorPalette}>
        <p
          style={{
            ...styles.paletteTitle,
            color: currentTheme.text,
            marginBottom: "12px",
          }}
        >
          <FontAwesomeIcon icon={faPalette} style={{ marginRight: "6px" }} />
          Активные цвета:
        </p>
        <div style={styles.colorSwatches}>
          {Object.entries(currentTheme).map(([key, value]) => {
            // Показываем только цветовые значения (HEX или RGB)
            if (
              typeof value === "string" &&
              (value.startsWith("#") || value.startsWith("rgb"))
            ) {
              return (
                <div
                  key={key}
                  style={{
                    ...styles.swatchContainer,
                  }}
                  title={`${key}: ${value}`}
                >
                  <div
                    style={{
                      ...styles.swatch,
                      background: value,
                      border: `1px solid ${currentTheme.border}`,
                    }}
                  />
                  <span
                    style={{
                      ...styles.swatchLabel,
                      color: currentTheme.textSecondary,
                    }}
                  >
                    {key.substring(0, 2)}
                  </span>
                </div>
              );
            }
            return null;
          })}
        </div>
      </div>
    </div>
  );
}

const styles = {
  previewContainer: {
    position: "sticky",
    top: "20px",
    padding: "20px",
    borderRadius: "12px",
    boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
    maxHeight: "calc(100vh - 40px)",
    overflow: "auto",
  },
  previewHeader: {
    marginBottom: "16px",
  },
  previewTitle: {
    fontSize: "18px",
    fontWeight: "600",
    marginBottom: "4px",
  },
  previewSubtitle: {
    fontSize: "13px",
  },
  previewHeaderBar: {
    padding: "12px 16px",
    borderRadius: "8px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
  },
  previewLogo: {
    color: "#fff",
    fontSize: "14px",
    fontWeight: "600",
  },
  previewUser: {
    color: "#fff",
    fontSize: "12px",
    padding: "4px 8px",
    background: "rgba(255,255,255,0.2)",
    borderRadius: "4px",
  },
  previewContent: {
    padding: "16px",
    borderRadius: "8px",
    marginBottom: "16px",
  },
  previewQuickActions: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "8px",
    marginBottom: "16px",
  },
  previewAction: {
    aspectRatio: "1",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "20px",
    borderRadius: "8px",
  },
  previewStats: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "8px",
    marginBottom: "16px",
  },
  previewStat: {
    padding: "12px 8px",
    borderRadius: "8px",
    textAlign: "center",
  },
  previewStatValue: {
    fontSize: "20px",
    fontWeight: "bold",
    marginBottom: "4px",
  },
  previewStatLabel: {
    fontSize: "10px",
  },
  previewButtons: {
    display: "flex",
    gap: "8px",
    marginBottom: "16px",
  },
  previewButtonPrimary: {
    flex: 1,
    padding: "8px 12px",
    border: "none",
    borderRadius: "6px",
    fontSize: "11px",
    fontWeight: "500",
    cursor: "pointer",
  },
  previewButtonSecondary: {
    flex: 1,
    padding: "8px 12px",
    border: "none",
    borderRadius: "6px",
    fontSize: "11px",
    fontWeight: "500",
    cursor: "pointer",
  },
  previewSemantic: {
    display: "flex",
    gap: "6px",
    marginBottom: "12px",
    flexWrap: "wrap",
  },
  previewBadge: {
    padding: "4px 8px",
    borderRadius: "4px",
    fontSize: "10px",
    fontWeight: "500",
  },
  previewLink: {
    fontSize: "12px",
    textDecoration: "none",
    fontWeight: "500",
  },
  colorPalette: {
    marginTop: "16px",
    paddingTop: "16px",
    borderTop: "1px solid rgba(0,0,0,0.1)",
  },
  paletteTitle: {
    fontSize: "14px",
    fontWeight: "600",
  },
  colorSwatches: {
    display: "grid",
    gridTemplateColumns: "repeat(8, 1fr)",
    gap: "6px",
  },
  swatchContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
  },
  swatch: {
    width: "24px",
    height: "24px",
    borderRadius: "4px",
    cursor: "pointer",
    transition: "transform 0.1s",
  },
  swatchLabel: {
    fontSize: "9px",
    textTransform: "uppercase",
  },
};
