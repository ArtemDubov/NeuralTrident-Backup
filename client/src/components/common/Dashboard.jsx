import React, { useState, useEffect, useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { profileApi } from "../../features/auth/api/profileApi";
import ActivityCalendar from "./ActivityCalendar";
import {
  faChartBar,
  faChartLine,
  faBullseye,
  faFire,
  faClock,
  faBrain,
  faCalendar,
} from "../../utils/icons";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from "recharts";

export default function Dashboard({ currentTheme }) {
  const [stats, setProfileStats] = useState(null);
  const [progress, setProgress] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = useCallback(async () => {
    try {
      // Основные данные — если один упадёт, всё упадёт
      const [statsRes, progressRes, analyticsRes] =
        await Promise.all([
          profileApi.getStats(),
          profileApi.getProgress(7),
          profileApi.getAnalytics(),
        ]);

      setProfileStats(statsRes.data);
      setProgress(progressRes.data);
      setAnalytics(analyticsRes.data);
    } catch (error) {
      console.error("Error loading dashboard:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  if (loading) {
    return (
      <div
        style={{
          padding: "20px",
          textAlign: "center",
          color: currentTheme?.text || "#333",
        }}
      >
        Загрузка дашборда...
      </div>
    );
  }

  const summary = analytics?.summary || {};
  const dayOfWeek = analytics?.day_of_week || [];
  const modeDist = analytics?.mode_distribution || {};
  const topSets = analytics?.top_sets || [];

  const modeNames = {
    practice: "Practice",
    quiz: "Quiz",
    sprint: "Sprint",
    interval: "Интервалы",
  };

  const modeColors = {
    practice: "#3498db",
    quiz: "#9b59b6",
    sprint: "#e74c3c",
    interval: "#27ae60",
  };

  const totalCards = summary?.total_cards || stats?.total_cards_learned || 0;
  const isDark = currentTheme?.mode === "dark";

  return (
    <div style={styles.container}>
      {/* === ОБЪЕДИНЁННАЯ СТАТИСТИКА И АНАЛИТИКА === */}
      <section className="nt-stat-section">
        <div className="nt-stat-section-title">
          <FontAwesomeIcon
            icon={faChartBar}
            style={{ color: "var(--nt-primary, #667eea)" }}
          />
          Моя статистика
        </div>

        {/* Прогресс за неделю + Активность по дням */}
        <div style={styles.progressCharts}>
          <div style={styles.progressChartCard}>
            <h3 style={styles.subSectionTitle}>
              <FontAwesomeIcon
                icon={faChartLine}
                style={{ marginRight: "6px", color: "#3498db" }}
              />
              За неделю
            </h3>
            <DayOfWeekChart 
              dayOfWeek={progress.map(p => ({ name: p.day, cards: p.cards }))} 
              currentTheme={currentTheme} 
            />
          </div>
          <div style={styles.progressChartCard}>
            <h3 style={styles.subSectionTitle}>
              <FontAwesomeIcon
                icon={faChartBar}
                style={{ marginRight: "6px", color: "#9b59b6" }}
              />
              По дням недели
            </h3>
            <DayOfWeekChart dayOfWeek={dayOfWeek} currentTheme={currentTheme} />
          </div>
        </div>

        {/* Календарь активности */}
        <div style={styles.whiteCard}>
          <h3 style={styles.subSectionTitle}>
            <FontAwesomeIcon icon={faCalendar} style={{ marginRight: "6px" }} />
            Календарь активности
          </h3>
          <ActivityCalendar
            data={analytics?.activity_calendar || []}
            currentTheme={currentTheme}
          />
        </div>

        {/* Блок точности - отдельный красивый блок */}
        <div style={styles.accuracyBlock}>
          <div style={styles.accuracyContent}>
            <div style={styles.accuracyIcon}>
              <FontAwesomeIcon icon={faBullseye} style={{ fontSize: "32px", color: "#27ae60" }} />
            </div>
            <div style={styles.accuracyInfo}>
              <div style={styles.accuracyTitle}>Точность ответов</div>
              <div style={styles.accuracyPercentage}>
                {summary.accuracy || stats?.accuracy || 0}%
              </div>
              <div style={styles.accuracyBar}>
                <div 
                  style={{
                    ...styles.accuracyBarFill,
                    width: `${summary.accuracy || stats?.accuracy || 0}%`,
                    background: `linear-gradient(90deg, #27ae60 0%, ${(summary.accuracy || stats?.accuracy || 0) > 80 ? '#2ecc71' : '#f39c12'} 100%)`
                  }}
                />
              </div>
              <div style={styles.accuracyDescription}>
                {(() => {
                  const acc = summary.accuracy || stats?.accuracy || 0;
                  if (acc >= 90) return 'Отличный результат! Вы мастерски владеете материалом';
                  if (acc >= 75) return 'Хороший уровень! Продолжайте в том же духе';
                  if (acc >= 60) return 'Неплохо, но есть куда расти. Повторите сложные карточки';
                  return 'Рекомендуем повторить материал для улучшения результатов';
                })()}
              </div>
            </div>
          </div>
        </div>

        {/* Распределение по режимам + Распределение по наборам */}
        <div style={styles.detailGrid}>
          <div style={styles.whiteCard}>
            <h3 style={styles.subSectionTitle}>Распределение по режимам</h3>
            {Object.keys(modeDist).length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie
                      data={Object.entries(modeDist).map(([key, val]) => ({
                        name: modeNames[key] || key,
                        value: val.sessions,
                      }))}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={60}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {Object.entries(modeDist).map(([key], i) => (
                        <Cell key={i} fill={modeColors[key] || "#999"} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: isDark
                          ? "rgba(28,28,28,0.96)"
                          : "rgba(255,255,255,0.98)",
                        border: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)"}`,
                        borderRadius: "8px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div style={styles.modeLegend}>
                  {Object.entries(modeDist).map(([key, val]) => (
                    <div key={key} style={styles.modeLegendItem}>
                      <span
                        style={{
                          ...styles.modeDot,
                          background: modeColors[key] || "#999",
                        }}
                      />
                      <span style={styles.modeLabel}>
                        {modeNames[key] || key}: {val.sessions} сессий
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div style={styles.emptyChart}>
                <span
                  style={{
                    fontSize: "13px",
                    color: currentTheme?.textMuted || "#999",
                  }}
                >
                  Начните тренировки, чтобы увидеть распределение
                </span>
              </div>
            )}
          </div>
          <div style={styles.whiteCard}>
            <h3 style={styles.subSectionTitle}>Распределение по наборам</h3>
            {topSets.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie
                      data={topSets.map((set) => ({
                        name: set.name || set.title || set.setName || "Набор",
                        value: set.cards,
                      }))}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={60}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {topSets.map((entry, i) => {
                        const primaryColor = currentTheme?.primary || "#667eea";
                        return (
                          <Cell
                            key={i}
                            fill={entry.cards > 0 ? primaryColor : isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}
                            opacity={entry.cards > 0 ? 0.9 : 0.5}
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: isDark
                          ? "rgba(28,28,28,0.96)"
                          : "rgba(255,255,255,0.98)",
                        border: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)"}`,
                        borderRadius: "8px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div style={styles.modeLegend}>
                  {topSets.map((set, i) => {
                    const setName = set.name || set.title || set.setName || `Набор ${i + 1}`;
                    return (
                      <div key={i} style={styles.modeLegendItem}>
                        <span
                          style={{
                            ...styles.modeDot,
                            background: set.cards > 0 ? (currentTheme?.primary || "#667eea") : "#999",
                          }}
                        />
                        <span style={styles.modeLabel}>
                          {setName}: {set.cards} карточек
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div style={styles.emptyChart}>
                <span
                  style={{
                    fontSize: "13px",
                    color: currentTheme?.textMuted || "#999",
                  }}
                >
                  Начните тренировки, чтобы увидеть распределение
                </span>
              </div>
            )}
          </div>
        </div>

      </section>
    </div>
  );
}

/* ============================================================
   DayOfWeekChart - График активности по дням недели
   ============================================================ */

function DayOfWeekChart({ dayOfWeek, currentTheme }) {
  const chartData =
    dayOfWeek && dayOfWeek.length > 0
      ? dayOfWeek
      : [
          { name: "Пн", cards: 0 },
          { name: "Вт", cards: 0 },
          { name: "Ср", cards: 0 },
          { name: "Чт", cards: 0 },
          { name: "Пт", cards: 0 },
          { name: "Сб", cards: 0 },
          { name: "Вс", cards: 0 },
        ];

  const isEmpty = chartData.every((d) => d.cards === 0);
  const isDark = currentTheme?.mode === "dark";
  const primaryColor = currentTheme?.primary || "#667eea";

  return (
    <div style={{ width: "100%", height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 10, right: 10, left: 0, bottom: 5 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}
            vertical={false}
          />
          <XAxis
            dataKey="name"
            tick={{
              fontSize: 12,
              fill: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)",
            }}
            axisLine={{
              stroke: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)",
            }}
            tickLine={{
              stroke: isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)",
            }}
          />
          <YAxis
            tick={{
              fontSize: 12,
              fill: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)",
            }}
            axisLine={{
              stroke: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)",
            }}
            tickLine={{
              stroke: isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)",
            }}
            domain={[0, isEmpty ? 10 : Math.max(10, ...chartData.map((d) => d.cards))]}
            allowDecimals={false}
            width={40}
            tickCount={6}
          />
          <Tooltip
            cursor={{
              fill: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)",
            }}
            contentStyle={{
              background: isDark
                ? "rgba(28,28,28,0.96)"
                : "rgba(255,255,255,0.98)",
              border: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)"}`,
              borderRadius: "8px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
            }}
          />
          <Bar
            dataKey="cards"
            name="Карточек"
            radius={[6, 6, 0, 0]}
            barSize={32}
          >
            {chartData.map((entry, i) => {
              const cards = entry?.cards || 0;
              return (
                <Cell
                  key={i}
                  fill={
                    cards > 0
                      ? primaryColor
                      : isDark
                        ? "rgba(255,255,255,0.08)"
                        : "rgba(0,0,0,0.06)"
                  }
                  opacity={cards > 0 ? 0.9 : 0.5}
                />
              );
            })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ============================================================
   TripleHeatmap - Тепловой график соотношения карточек/времени/точности
   ============================================================ */

function TripleHeatmap({ modeDist, summary, currentTheme }) {
  const isDark = currentTheme?.mode === "dark";
  
  // Преобразуем mode_distribution в массив для тепловой карты
  const modeEntries = Object.entries(modeDist || {});
  
  // Если данных нет, показываем заглушку
  if (modeEntries.length === 0) {
    return (
      <div style={{ 
        width: "100%", 
        minHeight: 250,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "16px"
      }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: "4px",
          padding: "20px",
          background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
          borderRadius: "8px"
        }}>
          {Array.from({ length: 25 }).map((_, i) => (
            <div
              key={i}
              style={{
                width: "40px",
                height: "40px",
                background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)",
                borderRadius: "4px",
                border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`
              }}
            />
          ))}
        </div>
        <span style={{ fontSize: "13px", color: currentTheme?.textMuted || "#999" }}>
          Начните тренировки, чтобы увидеть соотношение метрик
        </span>
      </div>
    );
  }

  // Создаем данные для тепловой карты на основе режимов тренировок
  const heatmapData = [];
  const modes = ['practice', 'quiz', 'sprint', 'interval'];
  const metrics = ['cards', 'sessions', 'accuracy'];
  
  // Находим максимальные значения для нормализации
  let maxValue = 0;
  modes.forEach(mode => {
    const modeData = modeDist[mode] || { cards: 0, sessions: 0, accuracy: 0 };
    metrics.forEach(metric => {
      const value = modeData[metric] || 0;
      if (value > maxValue) maxValue = value;
    });
  });
  
  // Если все нули, устанавливаем минимум для корректного отображения
  if (maxValue === 0) maxValue = 1;
  
  modes.forEach((mode, modeIdx) => {
    const modeData = modeDist[mode] || { cards: 0, sessions: 0, accuracy: 0 };
    
    metrics.forEach((metric, metricIdx) => {
      const value = modeData[metric] || 0;
      
      // Нормализуем относительно максимального значения (0-1)
      const normalizedValue = value / maxValue;
      
      heatmapData.push({
        mode,
        metric,
        value,
        normalizedValue,
        row: modeIdx,
        col: metricIdx
      });
    });
  });

  // Функция для вычисления цвета теплового графика
  const getHeatmapColor = (normalizedValue) => {
    // Тепловая карта: синий -> голубой -> зеленый -> желтый -> оранжевый -> красный
    if (normalizedValue < 0.2) {
      // Синий -> Голубой
      const ratio = normalizedValue / 0.2;
      const r = Math.round(30 + (70 * ratio));
      const g = Math.round(144 + (106 * ratio));
      const b = Math.round(255 - (55 * ratio));
      return `rgb(${r}, ${g}, ${b})`;
    } else if (normalizedValue < 0.4) {
      // Голубой -> Зеленый
      const ratio = (normalizedValue - 0.2) / 0.2;
      const r = Math.round(100 + (50 * ratio));
      const g = Math.round(250 - (50 * ratio));
      const b = Math.round(200 * (1 - ratio));
      return `rgb(${r}, ${g}, ${b})`;
    } else if (normalizedValue < 0.6) {
      // Зеленый -> Желтый
      const ratio = (normalizedValue - 0.4) / 0.2;
      const r = Math.round(150 + (105 * ratio));
      const g = Math.round(200);
      const b = Math.round(0);
      return `rgb(${r}, ${g}, ${b})`;
    } else if (normalizedValue < 0.8) {
      // Желтый -> Оранжевый
      const ratio = (normalizedValue - 0.6) / 0.2;
      const r = Math.round(255);
      const g = Math.round(200 - (100 * ratio));
      const b = Math.round(0);
      return `rgb(${r}, ${g}, ${b})`;
    } else {
      // Оранжевый -> Красный
      const ratio = (normalizedValue - 0.8) / 0.2;
      const r = Math.round(255);
      const g = Math.round(100 * (1 - ratio));
      const b = Math.round(0);
      return `rgb(${r}, ${g}, ${b})`;
    }
  };

  const modeNames = {
    practice: "Practice",
    quiz: "Quiz",
    sprint: "Sprint",
    interval: "Интервалы"
  };

  const metricNames = {
    cards: "Карточки",
    sessions: "Сессии",
    accuracy: "Точность %"
  };

  return (
    <div style={{ width: "100%" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "auto repeat(3, 1fr)",
          gap: "3px",
          padding: "16px",
          background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
          borderRadius: "8px",
          maxWidth: "400px",
          margin: "0 auto"
        }}
      >
        {/* Заголовки столбцов */}
        <div style={{ padding: "6px 4px", fontWeight: "600", fontSize: "11px", color: currentTheme?.textSecondary || "#666" }}></div>
        {metrics.map(metric => (
          <div key={metric} style={{ 
            padding: "6px 4px", 
            fontWeight: "600", 
            fontSize: "11px", 
            textAlign: "center",
            color: currentTheme?.textSecondary || "#666"
          }}>
            {metricNames[metric]}
          </div>
        ))}
        
        {/* Строки с данными */}
        {modes.map((mode, rowIdx) => (
          <React.Fragment key={mode}>
            {/* Название режима */}
            <div style={{ 
              padding: "6px 8px", 
              fontSize: "11px", 
              fontWeight: "500",
              color: currentTheme?.text || "#333",
              display: "flex",
              alignItems: "center"
            }}>
              {modeNames[mode] || mode}
            </div>
            
            {/* Ячейки с данными */}
            {metrics.map((metric, colIdx) => {
              const cellData = heatmapData.find(d => d.row === rowIdx && d.col === colIdx);
              const value = cellData?.value || 0;
              const normalizedValue = cellData?.normalizedValue || 0;
              
              return (
                <div
                  key={`${mode}-${metric}`}
                  title={`${modeNames[mode]} - ${metricNames[metric]}: ${value}`}
                  style={{
                    aspectRatio: "1/1",
                    background: getHeatmapColor(normalizedValue),
                    borderRadius: "3px",
                    border: `1px solid ${isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)"}`,
                    cursor: "pointer",
                    transition: "transform 0.15s, box-shadow 0.15s",
                    opacity: value > 0 ? 0.95 : 0.25,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "10px",
                    fontWeight: "600",
                    color: normalizedValue > 0.5 ? "#fff" : (isDark ? "#fff" : "#333"),
                    textShadow: normalizedValue > 0.4 ? "0 1px 2px rgba(0,0,0,0.3)" : "none"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "scale(1.15)";
                    e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.25)";
                    e.currentTarget.style.zIndex = "10";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "scale(1)";
                    e.currentTarget.style.boxShadow = "none";
                    e.currentTarget.style.zIndex = "1";
                  }}
                >
                  {value > 0 ? value : "-"}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
      
      {/* Легенда теплового графика */}
      <div style={{ 
        marginTop: "12px",
        padding: "0 16px"
      }}>
        <div style={{ 
          fontSize: "11px", 
          color: currentTheme?.textSecondary || "#666",
          marginBottom: "6px",
          textAlign: "center"
        }}>
          Интенсивность активности
        </div>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          justifyContent: "center"
        }}>
          <span style={{ fontSize: "10px", color: currentTheme?.textSecondary || "#666" }}>0</span>
          <div style={{
            width: "200px",
            height: "12px",
            borderRadius: "6px",
            background: "linear-gradient(to right, rgb(30, 144, 255), rgb(100, 250, 200), rgb(255, 200, 0), rgb(255, 100, 0), rgb(255, 0, 0))",
            border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`
          }} />
          <span style={{ fontSize: "10px", color: currentTheme?.textSecondary || "#666" }}>{maxValue}</span>
        </div>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: "9px",
          color: currentTheme?.textMuted || "#999",
          marginTop: "4px",
          padding: "0 4px"
        }}>
          <span>Минимум</span>
          <span>Максимум</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   Стили
   ============================================================ */

const styles = {
  container: { padding: "20px" },

  // Белая карточка (единый стиль для всех блоков)
  whiteCard: {
    padding: "20px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
    marginTop: "16px",
  },

  // Прогресс-индикатор
  progressSection: {
    marginTop: "20px",
    padding: "20px",
    borderRadius: "12px",
    background: "var(--nt-background-secondary, #f5f5f5)",
  },
  progressHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
  },
  progressTitle: {
    fontSize: "15px",
    fontWeight: "600",
    color: "var(--nt-text, #333)",
  },
  progressValue: {
    fontSize: "14px",
    fontWeight: "600",
    color: "var(--nt-primary, #667eea)",
  },

  // Коэффициенты ряд
  coeffRow: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "10px",
    marginTop: "12px",
    padding: "12px 16px",
    borderRadius: "10px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
  },
  coeffItem: {
    display: "flex",
    alignItems: "baseline",
    gap: "4px",
  },
  coeffValue: {
    fontSize: "20px",
    fontWeight: "700",
  },
  coeffLabel: {
    fontSize: "12px",
    color: "var(--nt-text-secondary, #666)",
  },
  coeffDivider: {
    width: "1px",
    height: "24px",
    background: "var(--nt-border, #e0e0e0)",
  },

  // Подсекции (белый фон)
  subSection: {
    marginTop: "16px",
    padding: "20px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
  },
  subSectionTitle: {
    fontSize: "14px",
    fontWeight: "600",
    margin: "0 0 12px 0",
    display: "flex",
    alignItems: "center",
    color: "var(--nt-text, #333)",
  },

  // Объединённый блок прогресса
  progressCharts: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "16px",
    marginTop: "16px",
  },
  progressChartCard: {
    padding: "16px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
  },

  // Detail grid
  detailGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "14px",
    marginTop: "20px",
  },
  detailCard: {
    padding: "16px",
    borderRadius: "10px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #e8e8e8)",
  },
  detailTitle: {
    fontSize: "13px",
    fontWeight: "600",
    margin: "0 0 12px 0",
    color: "var(--nt-text, #333)",
  },
  bestDayBadge: {
    marginTop: "10px",
    padding: "6px 10px",
    background: "rgba(241,196,15,0.1)",
    borderRadius: "6px",
    fontSize: "12px",
    textAlign: "center",
    color: "var(--nt-text, #333)",
  },
  modeLegend: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    justifyContent: "center",
    marginTop: "8px",
  },
  modeLegendItem: {
    display: "flex",
    alignItems: "center",
    gap: "4px",
  },
  modeDot: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
  },
  modeLabel: {
    fontSize: "12px",
    color: "var(--nt-text-secondary, #666)",
  },
  emptyChart: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "140px",
  },

  // Наборы
  setsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: "14px",
  },
  setCardHeader: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  setIcon: {
    fontSize: "20px",
  },
  setTitle: {
    fontSize: "13px",
    fontWeight: "600",
    margin: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    color: "var(--nt-text, #333)",
  },
  setMeta: {
    fontSize: "11px",
    margin: "0 0 4px 0",
    color: "var(--nt-text-secondary, #666)",
  },
  setUsageStats: {
    fontSize: "10px",
    margin: "0 0 4px 0",
    color: "var(--nt-primary, #667eea)",
    fontWeight: 500,
  },
  setDesc: {
    fontSize: "11px",
    margin: "0 0 6px 0",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    color: "var(--nt-text-muted, #999)",
  },
  meta: {
    fontSize: "14px",
    margin: "0 0 6px 0",
  },

  // Блок точности
  accuracyBlock: {
    padding: "20px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
    marginTop: "16px",
  },
  accuracyContent: {
    display: "flex",
    alignItems: "center",
    gap: "20px",
  },
  accuracyIcon: {
    flexShrink: 0,
  },
  accuracyInfo: {
    flex: 1,
  },
  accuracyTitle: {
    fontSize: "14px",
    fontWeight: "600",
    color: "var(--nt-text, #333)",
  },
  accuracyPercentage: {
    fontSize: "24px",
    fontWeight: "700",
    color: "var(--nt-text, #333)",
  },
  accuracyBar: {
    width: "100%",
    height: "8px",
    borderRadius: "4px",
    background: "rgba(0,0,0,0.08)",
    marginTop: "8px",
  },
  accuracyBarFill: {
    height: "100%",
    borderRadius: "4px",
  },
  accuracyDescription: {
    fontSize: "13px",
    color: "var(--nt-text-secondary, #666)",
    marginTop: "8px",
  },
};
