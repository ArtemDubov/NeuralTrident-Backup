import React, { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTheme } from "../../contexts/ThemeContext";
import { PRESET_THEMES } from "../../contexts/themePresets";
import ToggleSwitch from "../../components/common/ToggleSwitch";

import ColorPreviewWindow from "../../components/common/ColorPreviewWindow";
import PageShell from "../../components/layout/PageShell";
import {
  faPalette,
  faSliders,
  faRotateRight,
  faFont,
} from "../../utils/icons";

const DEFAULT_COLORS = PRESET_THEMES.purple.colors;

// Компонент предосмотра цвета
function ColorPreviewExample({ colorType, colorValue, currentTheme }) {
  const previewStyles = {
    primary: (
      <button
        style={{
          padding: "8px 16px",
          background: colorValue,
          color: "#fff",
          border: "none",
          borderRadius: "6px",
          fontSize: "12px",
        }}
      >
        Кнопка
      </button>
    ),
    secondary: (
      <button
        style={{
          padding: "8px 16px",
          background: colorValue,
          color: "#fff",
          border: "none",
          borderRadius: "6px",
          fontSize: "12px",
        }}
      >
        Кнопка
      </button>
    ),
    accent: (
      <span style={{ color: colorValue, fontSize: "14px", fontWeight: "bold" }}>
        Акцент
      </span>
    ),
    background: (
      <div
        style={{
          width: "100%",
          height: "40px",
          background: colorValue,
          borderRadius: "6px",
        }}
      />
    ),
    surface: (
      <div
        style={{
          width: "100%",
          height: "40px",
          background: colorValue,
          borderRadius: "6px",
          border: `1px solid ${currentTheme.border}`,
        }}
      />
    ),
    text: (
      <span style={{ color: colorValue, fontSize: "14px" }}>Пример текста</span>
    ),
    textSecondary: (
      <span style={{ color: colorValue, fontSize: "12px" }}>
        Вторичный текст
      </span>
    ),
    textMuted: (
      <span style={{ color: colorValue, fontSize: "12px" }}>Приглушённый</span>
    ),
    border: (
      <div
        style={{
          width: "100%",
          height: "40px",
          border: `2px solid ${colorValue}`,
          borderRadius: "6px",
        }}
      />
    ),
    success: (
      <span
        style={{
          padding: "4px 8px",
          background: `${colorValue}20`,
          color: colorValue,
          borderRadius: "4px",
          fontSize: "12px",
        }}
      >
        ✓ Успех
      </span>
    ),
    error: (
      <span
        style={{
          padding: "4px 8px",
          background: `${colorValue}20`,
          color: colorValue,
          borderRadius: "4px",
          fontSize: "12px",
        }}
      >
        ✕ Ошибка
      </span>
    ),
    warning: (
      <span
        style={{
          padding: "4px 8px",
          background: `${colorValue}20`,
          color: colorValue,
          borderRadius: "4px",
          fontSize: "12px",
        }}
      >
        ⚠ Внимание
      </span>
    ),
    info: (
      <span
        style={{
          padding: "4px 8px",
          background: `${colorValue}20`,
          color: colorValue,
          borderRadius: "4px",
          fontSize: "12px",
        }}
      >
        ℹ Инфо
      </span>
    ),
    gradientStart: (
      <div
        style={{
          width: "100%",
          height: "40px",
          background: `linear-gradient(90deg, ${colorValue}, ${currentTheme.gradientEnd})`,
          borderRadius: "6px",
        }}
      />
    ),
    gradientEnd: (
      <div
        style={{
          width: "100%",
          height: "40px",
          background: `linear-gradient(90deg, ${currentTheme.gradientStart}, ${colorValue})`,
          borderRadius: "6px",
        }}
      />
    ),
    default: (
      <div
        style={{
          width: "100%",
          height: "40px",
          background: colorValue,
          borderRadius: "6px",
        }}
      />
    ),
  };

  return previewStyles[colorType] || previewStyles.default;
}

// CSS стили для toggle switch
const toggleStyles = `
  .switch input {
    opacity: 0;
    width: 0;
    height: 0;
  }
  .switch input:checked + .slider {
    background-color: #667eea;
  }
  .switch input:checked + .slider:before {
    transform: translateX(24px);
  }
  .switch .slider:before {
    position: absolute;
    content: "";
    height: 20px;
    width: 20px;
    left: 3px;
    bottom: 3px;
    background-color: white;
    transition: 0.3s;
    border-radius: 50%;
  }
`;

// Описания для каждого цвета
const COLOR_DESCRIPTIONS = {
  // Основные цвета
  primary: {
    name: "Основной цвет",
    description: "Кнопки, ссылки, акценты, хедер",
    preview: "primary",
  },
  secondary: {
    name: "Вторичный цвет",
    description: "Градиенты, ховеры, дополнительные элементы",
    preview: "secondary",
  },
  accent: {
    name: "Акцентный цвет",
    description: "Яркие акценты, уведомления, бейджи",
    preview: "accent",
  },
  // Фоны
  background: {
    name: "Фон страницы",
    description: "Основной фон всей страницы",
    preview: "background",
  },
  backgroundSecondary: {
    name: "Вторичный фон",
    description: "Фон для карточек статистики, вторичных элементов",
    preview: "backgroundSecondary",
  },
  surface: {
    name: "Фон карточек",
    description: "Фон карточек, панелей, модальных окон",
    preview: "surface",
  },
  surfaceElevated: {
    name: "Приподнятый фон",
    description: "Фон для выпадающих меню, тултипов",
    preview: "surfaceElevated",
  },
  // Текст
  text: {
    name: "Основной текст",
    description: "Заголовки, основной текст контента",
    preview: "text",
  },
  textSecondary: {
    name: "Вторичный текст",
    description: "Описания, подписи, мета-информация",
    preview: "textSecondary",
  },
  textMuted: {
    name: "Приглушённый текст",
    description: "Неактивный текст, плейсхолдеры",
    preview: "textMuted",
  },
  textInverse: {
    name: "Инвертированный текст",
    description: "Текст на тёмном фоне",
    preview: "textInverse",
  },
  // Границы
  border: {
    name: "Основная граница",
    description: "Границы полей ввода, карточек, кнопок",
    preview: "border",
  },
  borderLight: {
    name: "Светлая граница",
    description: "Лёгкие разделители, ховеры",
    preview: "borderLight",
  },
  borderDark: {
    name: "Тёмная граница",
    description: "Акцентные границы, активные элементы",
    preview: "borderDark",
  },
  // Семантика
  success: {
    name: "Успех",
    description: "Зелёный цвет для успешных действий",
    preview: "success",
  },
  successLight: {
    name: "Успех (светлый)",
    description: "Фон для уведомлений об успехе",
    preview: "successLight",
  },
  error: {
    name: "Ошибка",
    description: "Красный цвет для ошибок, удаления",
    preview: "error",
  },
  errorLight: {
    name: "Ошибка (светлый)",
    description: "Фон для уведомлений об ошибках",
    preview: "errorLight",
  },
  warning: {
    name: "Предупреждение",
    description: "Оранжевый цвет для предупреждений",
    preview: "warning",
  },
  warningLight: {
    name: "Предупреждение (светлый)",
    description: "Фон для предупреждений",
    preview: "warningLight",
  },
  info: {
    name: "Информация",
    description: "Синий цвет для информационных сообщений",
    preview: "info",
  },
  infoLight: {
    name: "Информация (светлый)",
    description: "Фон для информационных сообщений",
    preview: "infoLight",
  },
  // Компоненты
  headerBackground: {
    name: "Фон хедера",
    description: "Фон верхней панели навигации",
    preview: "headerBackground",
  },
  headerText: {
    name: "Текст хедера",
    description: "Текст в верхней панели",
    preview: "headerText",
  },
  buttonPrimaryBg: {
    name: "Фон основной кнопки",
    description: "Фон для главных кнопок действия",
    preview: "buttonPrimaryBg",
  },
  buttonPrimaryText: {
    name: "Текст основной кнопки",
    description: "Текст на главных кнопках",
    preview: "buttonPrimaryText",
  },
  buttonSecondaryBg: {
    name: "Фон вторичной кнопки",
    description: "Фон для второстепенных кнопок",
    preview: "buttonSecondaryBg",
  },
  buttonSecondaryText: {
    name: "Текст вторичной кнопки",
    description: "Текст на второстепенных кнопках",
    preview: "buttonSecondaryText",
  },
  cardBackground: {
    name: "Фон карточки",
    description: "Фон для карточек контента",
    preview: "cardBackground",
  },
  linkColor: {
    name: "Цвет ссылки",
    description: "Цвет ссылок по умолчанию",
    preview: "linkColor",
  },
  linkHover: {
    name: "Цвет ссылки (ховер)",
    description: "Цвет ссылок при наведении",
    preview: "linkHover",
  },
  // Градиенты
  gradientStart: {
    name: "Начало градиента",
    description: "Начальный цвет для градиентов",
    preview: "gradientStart",
  },
  gradientEnd: {
    name: "Конец градиента",
    description: "Конечный цвет для градиентов",
    preview: "gradientEnd",
  },
  // Скроллбар
  scrollbarThumb: {
    name: "Ползунок скролла",
    description: "Цвет ползунка полосы прокрутки",
    preview: "scrollbarThumb",
  },
  scrollbarTrack: {
    name: "Дорожка скролла",
    description: "Цвет дорожки полосы прокрутки",
    preview: "scrollbarTrack",
  },
  // Эффекты
  cardShadow: {
    name: "Тень карточки",
    description: "Цвет и прозрачность тени карточек",
    preview: "cardShadow",
  },
};

export default function ThemeSettingsPage() {
  const {
    selectedPreset,
    presets,
    currentTheme,
    customColors,
    customFonts,
    density,
    densities,
    darkMode,
    colorGroups,
    fontPresets,
    loading,
    updatePreset,
    updateColor,
    updateFont,
    updateDensity,
    toggleDarkMode,
    resetCustomColors,
    resetCustomFonts,
  } = useTheme();

  const [expandedGroup, setExpandedGroup] = useState("main");
  const [hoveredColor, setHoveredColor] = useState(null);

  const colorLabels = {
    primary: "Основной",
    secondary: "Вторичный",
    accent: "Акцент",
    background: "Фон страницы",
    backgroundSecondary: "Фон вторичный",
    surface: "Фон карточек",
    surfaceElevated: "Фон приподнятый",
    text: "Текст основной",
    textSecondary: "Текст вторичный",
    textMuted: "Текст приглушённый",
    textInverse: "Текст инвертированный",
    border: "Граница",
    borderLight: "Граница светлая",
    borderDark: "Граница тёмная",
    success: "Успех",
    successLight: "Успех светлый",
    error: "Ошибка",
    errorLight: "Ошибка светлая",
    warning: "Предупреждение",
    warningLight: "Предупреждение светлое",
    info: "Инфо",
    infoLight: "Инфо светлое",
    headerBackground: "Хедер фон",
    headerText: "Хедер текст",
    buttonPrimaryBg: "Кнопка основная фон",
    buttonPrimaryText: "Кнопка основная текст",
    buttonSecondaryBg: "Кнопка вторичная фон",
    buttonSecondaryText: "Кнопка вторичная текст",
    cardBackground: "Карточка фон",
    linkColor: "Ссылка цвет",
    linkHover: "Ссылка при наведении",
    gradientStart: "Градиент начало",
    gradientEnd: "Градиент конец",
    scrollbarThumb: "Скролл ползунок",
    scrollbarTrack: "Скролл дорожка",
    cardShadow: "Тень карточки",
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.loading}>Загрузка настроек...</div>
      </div>
    );
  }

  return (
    <PageShell currentTheme={currentTheme} maxWidth="1600px">
      <style>{toggleStyles.replace("#667eea", currentTheme.primary)}</style>
      <div style={styles.contentWrapper}>
        {/* Левая колонка - Настройки */}
        <div style={styles.settingsColumn}>
          {/* Предустановленные темы */}
          <section
            style={{
              ...styles.section,
              background: currentTheme.surface,
            }}
          >
            <div style={styles.sectionHeaderWithToggle}>
              <h2 style={{ color: currentTheme.text }}>
                <FontAwesomeIcon
                  icon={faSliders}
                  style={{ marginRight: "8px" }}
                />
                Предустановленные темы
              </h2>
              <ToggleSwitch
                checked={darkMode}
                onChange={toggleDarkMode}
                id="dark-mode-toggle"
              />
            </div>
            <p
              style={{
                ...styles.sectionDescription,
                color: currentTheme.textSecondary,
              }}
            >
              Выберите готовую тему или настройте цвета вручную
            </p>
            <div style={styles.presetsGrid}>
              {Object.entries(presets).map(([key, presetData]) => (
                <div
                  key={key}
                  onClick={() => updatePreset(key)}
                  style={{
                    ...styles.presetCard,
                    border:
                      selectedPreset === key
                        ? `3px solid ${currentTheme.primary}`
                        : "3px solid transparent",
                    background:
                      selectedPreset === key
                        ? `${currentTheme.primary}10`
                        : currentTheme.background,
                  }}
                >
                  <div
                    style={{
                      ...styles.presetPreview,
                      background: `linear-gradient(135deg, ${presetData.colors.gradientStart}, ${presetData.colors.gradientEnd})`,
                      borderRadius: presetData.colors.borderRadius,
                    }}
                  />
                  <h3 style={{ color: currentTheme.text }}>
                    {presetData.name}
                  </h3>
                  {selectedPreset === key && (
                    <span style={styles.activeBadge}>✅ Выбрана</span>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Группы цветов */}
          <section
            style={{
              ...styles.section,
              background: currentTheme.surface,
            }}
          >
            <div style={styles.sectionHeader}>
              <h2 style={{ color: currentTheme.text }}>
                <FontAwesomeIcon
                  icon={faPalette}
                  style={{ marginRight: "8px" }}
                />
                Палитра цветов
              </h2>
              <button
                onClick={resetCustomColors}
                disabled={!customColors}
                style={{
                  ...styles.resetButton,
                  opacity: customColors ? 1 : 0.5,
                  cursor: customColors ? "pointer" : "not-allowed",
                  background: currentTheme.error,
                }}
              >
                <FontAwesomeIcon
                  icon={faRotateRight}
                  style={{ marginRight: "6px" }}
                />{" "}
                Сбросить
              </button>
            </div>
            <p
              style={{
                ...styles.sectionDescription,
                color: currentTheme.textSecondary,
              }}
            >
              Настройте {Object.keys(DEFAULT_COLORS).length} цветовых
              параметров. Изменения применяются мгновенно.
            </p>

            {/* Аккордеон групп цветов */}
            <div style={styles.groupsAccordion}>
              {Object.entries(colorGroups).map(([groupKey, groupData]) => (
                <div key={groupKey} style={styles.groupItem}>
                  <button
                    onClick={() =>
                      setExpandedGroup(
                        expandedGroup === groupKey ? null : groupKey,
                      )
                    }
                    style={{
                      ...styles.groupHeader,
                      background:
                        expandedGroup === groupKey
                          ? currentTheme.backgroundSecondary
                          : "transparent",
                      color: currentTheme.text,
                    }}
                  >
                    <span>{groupData.name}</span>
                    <span style={styles.chevron}>
                      {expandedGroup === groupKey ? "▲" : "▼"}
                    </span>
                  </button>

                  {expandedGroup === groupKey && (
                    <div style={styles.groupContent}>
                      {/* Предосмотр в реальном времени */}
                      {hoveredColor && COLOR_DESCRIPTIONS[hoveredColor] && (
                        <div
                          style={{
                            ...styles.colorPreviewPanel,
                            background: currentTheme.surfaceElevated,
                            border: `1px solid ${currentTheme.border}`,
                          }}
                        >
                          <div style={styles.previewHeader}>
                            <strong style={{ color: currentTheme.text }}>
                              {COLOR_DESCRIPTIONS[hoveredColor].name}
                            </strong>
                            <button
                              onClick={() => setHoveredColor(null)}
                              style={styles.closePreviewBtn}
                            >
                              ✕
                            </button>
                          </div>
                          <p
                            style={{
                              ...styles.previewDescription,
                              color: currentTheme.textSecondary,
                            }}
                          >
                            {COLOR_DESCRIPTIONS[hoveredColor].description}
                          </p>
                          <div style={styles.previewExample}>
                            <span style={{ color: currentTheme.textMuted }}>
                              Пример:
                            </span>
                            <ColorPreviewExample
                              colorType={hoveredColor}
                              colorValue={
                                customColors?.[hoveredColor] ||
                                currentTheme[hoveredColor] ||
                                DEFAULT_COLORS[hoveredColor]
                              }
                              currentTheme={currentTheme}
                            />
                          </div>
                        </div>
                      )}

                      <div style={styles.colorsGrid}>
                        {groupData.colors.map((colorName) => {
                          const colorValue =
                            customColors?.[colorName] ||
                            currentTheme[colorName] ||
                            DEFAULT_COLORS[colorName];
                          const description = COLOR_DESCRIPTIONS[colorName];

                          return (
                            <div
                              key={colorName}
                              style={styles.colorItem}
                              onMouseEnter={() => setHoveredColor(colorName)}
                              onMouseLeave={() => setHoveredColor(null)}
                            >
                              <div style={styles.colorItemHeader}>
                                <label
                                  style={{
                                    ...styles.colorLabel,
                                    color: currentTheme.textSecondary,
                                  }}
                                >
                                  {description?.name ||
                                    colorLabels[colorName] ||
                                    colorName}
                                </label>
                                <div
                                  style={{
                                    ...styles.colorSwatch,
                                    background: colorValue,
                                    border: `2px solid ${currentTheme.border}`,
                                  }}
                                  title={colorValue}
                                />
                              </div>
                              <div style={styles.colorInputWrapper}>
                                <input
                                  type="color"
                                  value={colorValue}
                                  onChange={(e) =>
                                    updateColor(colorName, e.target.value)
                                  }
                                  style={{
                                    ...styles.colorPicker,
                                    border: `2px solid ${currentTheme.border}`,
                                  }}
                                />
                                <input
                                  type="text"
                                  value={colorValue}
                                  onChange={(e) =>
                                    updateColor(colorName, e.target.value)
                                  }
                                  style={{
                                    ...styles.colorText,
                                    border: `1px solid ${currentTheme.border}`,
                                    background: currentTheme.background,
                                    color: currentTheme.text,
                                  }}
                                  placeholder="#000000"
                                />
                              </div>
                              {description && (
                                <p
                                  style={{
                                    ...styles.colorDescription,
                                    color: currentTheme.textMuted,
                                  }}
                                >
                                  {description.description}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Настройка шрифтов */}
          <section
            style={{
              ...styles.section,
              background: currentTheme.surface,
            }}
          >
            <div style={styles.sectionHeader}>
              <h2 style={{ color: currentTheme.text }}>
                <FontAwesomeIcon icon={faFont} style={{ marginRight: "8px" }} />
                Шрифты
              </h2>
              <button
                onClick={resetCustomFonts}
                disabled={!customFonts}
                style={{
                  ...styles.resetButton,
                  opacity: customFonts ? 1 : 0.5,
                  cursor: customFonts ? "pointer" : "not-allowed",
                  background: currentTheme.error,
                }}
              >
                <FontAwesomeIcon
                  icon={faRotateRight}
                  style={{ marginRight: "6px" }}
                />{" "}
                Сбросить
              </button>
            </div>
            <p
              style={{
                ...styles.sectionDescription,
                color: currentTheme.textSecondary,
              }}
            >
              Выберите семейство шрифта или настройте размеры вручную
            </p>

            {/* Пресеты шрифтов */}
            <div style={styles.fontPresetsGrid}>
              {Object.entries(fontPresets).map(([key, fontData]) => (
                <button
                  key={key}
                  onClick={() => updateFont("fontFamily", fontData.fontFamily)}
                  style={{
                    ...styles.fontPresetCard,
                    border:
                      currentTheme.fontFamily === fontData.fontFamily
                        ? `2px solid ${currentTheme.primary}`
                        : `2px solid ${currentTheme.border}`,
                    background:
                      currentTheme.fontFamily === fontData.fontFamily
                        ? `${currentTheme.primary}10`
                        : currentTheme.background,
                    fontFamily: fontData.fontFamily,
                  }}
                >
                  <span style={{ fontSize: "24px" }}>Aa</span>
                  <span style={{ color: currentTheme.text }}>
                    {fontData.name}
                  </span>
                </button>
              ))}
            </div>
          </section>

        </div>

        {/* Правая колонка - Предпросмотр */}
        <div style={styles.previewColumn}>
          <ColorPreviewWindow />
        </div>
      </div>
    </PageShell>
  );
}

const styles = {
  loadingContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
  },
  loading: {
    fontSize: "20px",
    color: "#666",
  },
  contentWrapper: {
    display: "grid",
    gridTemplateColumns: "1fr 400px",
    gap: "40px",
  },
  settingsColumn: {
    display: "flex",
    flexDirection: "column",
    gap: "24px",
  },
  previewColumn: {
    position: "relative",
  },
  section: {
    padding: "24px",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
  },
  sectionDescription: {
    fontSize: "14px",
    marginBottom: "20px",
    lineHeight: "1.6",
  },
  presetsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "20px",
  },
  presetCard: {
    padding: "20px",
    borderRadius: "12px",
    cursor: "pointer",
    transition: "transform 0.2s, border 0.2s",
  },
  presetPreview: {
    height: "80px",
    marginBottom: "16px",
    borderRadius: "8px",
  },
  activeBadge: {
    display: "inline-block",
    padding: "4px 12px",
    background: "#2ecc71",
    color: "white",
    borderRadius: "12px",
    fontSize: "12px",
    marginTop: "8px",
  },
  // Стили для заголовка с переключателем
  sectionHeaderWithToggle: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "16px",
  },
  settingItem: {
    padding: "12px 0",
  },
  toggleLabel: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    cursor: "pointer",
  },
  checkbox: {
    width: "20px",
    height: "20px",
    cursor: "pointer",
  },
  toggleText: {
    fontSize: "16px",
    fontWeight: "500",
  },
  resetButton: {
    padding: "8px 16px",
    color: "white",
    border: "none",
    borderRadius: "6px",
    fontSize: "14px",
  },
  groupsAccordion: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  groupItem: {
    borderRadius: "8px",
    overflow: "hidden",
  },
  groupHeader: {
    width: "100%",
    padding: "14px 16px",
    border: "none",
    borderRadius: "8px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    cursor: "pointer",
    fontSize: "15px",
    fontWeight: "500",
    transition: "background 0.2s",
  },
  chevron: {
    fontSize: "12px",
    opacity: 0.6,
  },
  groupContent: {
    padding: "16px",
  },
  colorsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "16px",
  },
  colorItem: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    padding: "12px",
    borderRadius: "8px",
    transition: "background 0.2s",
  },
  colorItemHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "8px",
  },
  colorSwatch: {
    width: "24px",
    height: "24px",
    borderRadius: "4px",
    flexShrink: 0,
    cursor: "pointer",
  },
  colorDescription: {
    fontSize: "11px",
    marginTop: "2px",
    lineHeight: "1.3",
  },
  colorPreviewPanel: {
    padding: "16px",
    borderRadius: "8px",
    marginBottom: "16px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  },
  previewHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "8px",
  },
  closePreviewBtn: {
    background: "transparent",
    border: "none",
    cursor: "pointer",
    fontSize: "16px",
    color: "#666",
    padding: "4px",
  },
  previewDescription: {
    fontSize: "13px",
    marginBottom: "12px",
  },
  previewExample: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    fontSize: "12px",
  },
  colorLabel: {
    fontSize: "13px",
    fontWeight: "500",
  },
  colorInputWrapper: {
    display: "flex",
    gap: "8px",
    alignItems: "center",
  },
  colorPicker: {
    width: "50px",
    height: "40px",
    borderRadius: "6px",
    cursor: "pointer",
  },
  colorText: {
    flex: 1,
    padding: "8px 12px",
    borderRadius: "6px",
    fontSize: "14px",
    fontFamily: "monospace",
  },
  // Стили для шрифтов
  fontPresetsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: "12px",
    marginBottom: "24px",
  },
  fontPresetCard: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "16px",
    borderRadius: "8px",
    cursor: "pointer",
    transition: "all 0.2s",
    border: "2px solid",
  },
  fontSizesSection: {
    marginTop: "20px",
  },
  fontSizesGrid: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  fontSizeItem: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  fontSizeLabel: {
    fontSize: "14px",
    fontWeight: "500",
  },
  fontSizeInputWrapper: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  fontSizeRange: {
    flex: 1,
    height: "6px",
    cursor: "pointer",
  },
  fontSizeValue: {
    fontSize: "14px",
    fontWeight: "600",
    minWidth: "40px",
  },
  // Стили для плотности
  densityGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "16px",
  },
  densityCard: {
    padding: "20px",
    borderRadius: "12px",
    cursor: "pointer",
    transition: "all 0.2s",
    textAlign: "center",
  },
  densityPreview: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    marginTop: "12px",
    marginBottom: "12px",
    borderRadius: "8px",
    background: "rgba(0,0,0,0.05)",
  },
  densityBlock: {
    width: "100%",
    borderRadius: "4px",
    background: "rgba(0,0,0,0.2)",
    transition: "all 0.3s",
  },
};
