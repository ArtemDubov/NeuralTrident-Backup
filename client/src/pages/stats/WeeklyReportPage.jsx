import React, { useState, useEffect } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import PageShell from "../../components/layout/PageShell";
import { statsApi } from "../../features/stats/api/statsApi";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChartLine,
  faClock,
  faBrain,
  faBullseye,
  faCalendar,
  faArrowUp,
  faArrowDown,
  faFire,
} from "../../utils/icons";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function WeeklyReportPage() {
  const { currentTheme } = useTheme();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await statsApi.getWeeklyReport(4);
      setReports(response.data.weeks || []);
    } catch (err) {
      console.error("Error loading weekly reports:", err);
      setError("Не удалось загрузить отчёты");
    } finally {
      setLoading(false);
    }
  };

  const isDark = currentTheme?.mode === "dark";
  const primaryColor = currentTheme?.primary || "#667eea";
  const secondaryColor = currentTheme?.secondary || "#764ba2";
  const accentColor = currentTheme?.accent || "#f093fb";

  const getChangePercent = (current, previous) => {
    if (!previous || previous === 0) return null;
    return ((current - previous) / previous) * 100;
  };

  const formatChange = (percent) => {
    if (percent === null) return null;
    const sign = percent >= 0 ? "+" : "";
    return `${sign}${percent.toFixed(1)}%`;
  };

  if (loading) {
    return (
      <PageShell currentTheme={currentTheme}>
        <div style={styles.loadingContainer}>
          <div style={styles.spinner} />
          <p style={{ color: currentTheme?.textMuted }}>
            Загрузка отчётов...
          </p>
        </div>
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell currentTheme={currentTheme}>
        <div style={styles.errorContainer}>
          <p style={{ color: currentTheme?.error || "#e74c3c" }}>{error}</p>
          <button onClick={loadReports} style={styles.retryButton}>
            Повторить
          </button>
        </div>
      </PageShell>
    );
  }

  if (reports.length === 0) {
    return (
      <PageShell currentTheme={currentTheme}>
        <div style={styles.emptyState}>
          <FontAwesomeIcon
            icon={faCalendar}
            style={{ fontSize: "48px", color: currentTheme?.textMuted || "#ccc", marginBottom: "16px" }}
          />
          <p style={{ color: currentTheme?.textMuted }}>
            Пока нет данных. Начните тренировки!
          </p>
        </div>
      </PageShell>
    );
  }

  const chartData = [...reports].reverse().map((w) => ({
    week: `Неделя ${w.week_number}`,
    cards: w.cards_reviewed || 0,
    sessions: w.sessions_count || 0,
    accuracy: w.accuracy || 0,
    time: w.total_time || 0,
  }));

  const mostRecent = reports[0];
  const previous = reports[1];

  const metrics = [
    {
      key: "cards_reviewed",
      label: "Карточек пройдено",
      icon: faBrain,
      color: "#3498db",
      value: mostRecent.cards_reviewed || 0,
      prevValue: previous?.cards_reviewed || 0,
    },
    {
      key: "sessions_count",
      label: "Сессий",
      icon: faCalendar,
      color: "#9b59b6",
      value: mostRecent.sessions_count || 0,
      prevValue: previous?.sessions_count || 0,
    },
    {
      key: "total_time",
      label: "Время (мин)",
      icon: faClock,
      color: "#e67e22",
      value: mostRecent.total_time || 0,
      prevValue: previous?.total_time || 0,
    },
    {
      key: "accuracy",
      label: "Точность (%)",
      icon: faBullseye,
      color: "#27ae60",
      value: mostRecent.accuracy || 0,
      prevValue: previous?.accuracy || 0,
    },
  ];

  return (
    <PageShell currentTheme={currentTheme}>
      <div style={styles.header}>
        <h1 style={styles.title}>
          <FontAwesomeIcon
            icon={faChartLine}
            style={{ marginRight: "12px", color: primaryColor }}
          />
          Еженедельные отчёты
        </h1>
      </div>

      {/* Сводка за последнюю неделю */}
      <div style={styles.summaryRow}>
        <div style={styles.summaryHeader}>
          <FontAwesomeIcon icon={faFire} style={{ marginRight: "8px", color: "#e74c3c" }} />
          Неделя {mostRecent.week_number}{" "}
          <span style={{ fontSize: "14px", fontWeight: 400, color: currentTheme?.textMuted }}>
            ({mostRecent.date_range || "—"})
          </span>
        </div>
        <div style={styles.metricsGrid}>
          {metrics.map((metric) => {
            const change = getChangePercent(metric.value, metric.prevValue);
            const isPositive = change !== null && change >= 0;
            return (
              <div key={metric.key} style={styles.metricCard}>
                <div style={styles.metricHeader}>
                  <FontAwesomeIcon
                    icon={metric.icon}
                    style={{ color: metric.color, marginRight: "6px" }}
                  />
                  <span style={styles.metricLabel}>{metric.label}</span>
                </div>
                <div style={{ ...styles.metricValue, color: metric.color }}>
                  {metric.value}
                  {metric.key === "accuracy" && "%"}
                </div>
                {change !== null && (
                  <div
                    style={{
                      ...styles.metricChange,
                      color: isPositive ? "#27ae60" : "#e74c3c",
                    }}
                  >
                    <FontAwesomeIcon
                      icon={isPositive ? faArrowUp : faArrowDown}
                      style={{ marginRight: "3px" }}
                    />
                    {formatChange(change)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* График тренда */}
      <div style={styles.chartCard}>
        <h3 style={styles.chartTitle}>
          <FontAwesomeIcon
            icon={faChartLine}
            style={{ marginRight: "8px", color: secondaryColor }}
          />
          Тренд по карточкам
        </h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <defs>
              <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={secondaryColor} stopOpacity={0.3} />
                <stop offset="100%" stopColor={accentColor} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}
              vertical={false}
            />
            <XAxis
              dataKey="week"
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
              width={45}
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
            <Line
              type="monotone"
              dataKey="cards"
              name="Карточек"
              stroke={secondaryColor}
              strokeWidth={3}
              fill="url(#trendGradient)"
              dot={{
                fill: isDark ? "rgba(0,0,0,0.4)" : "#fff",
                stroke: secondaryColor,
                strokeWidth: 2.5,
                r: 5,
              }}
              activeDot={{ r: 7 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Карточки по неделям */}
      <div style={styles.weeksGrid}>
        {reports.map((week, index) => {
          const prev = reports[index + 1];
          const cardsChange = prev
            ? getChangePercent(week.cards_reviewed || 0, prev.cards_reviewed || 0)
            : null;
          return (
            <div
              key={week.week_number}
              style={{
                ...styles.weekCard,
                borderLeft: index === 0 ? `4px solid ${primaryColor}` : "4px solid transparent",
              }}
            >
              <div style={styles.weekCardHeader}>
                <span style={styles.weekNumber}>
                  {index === 0 && (
                    <FontAwesomeIcon icon={faFire} style={{ marginRight: "6px", color: "#e74c3c" }} />
                  )}
                  Неделя {week.week_number}
                </span>
                {week.date_range && (
                  <span style={styles.weekDate}>{week.date_range}</span>
                )}
              </div>
              <div style={styles.weekCardStats}>
                <div style={styles.weekStat}>
                  <FontAwesomeIcon icon={faBrain} style={{ color: "#3498db", marginRight: "4px" }} />
                  <strong>{week.cards_reviewed || 0}</strong> карточек
                </div>
                <div style={styles.weekStat}>
                  <FontAwesomeIcon icon={faCalendar} style={{ color: "#9b59b6", marginRight: "4px" }} />
                  <strong>{week.sessions_count || 0}</strong> сессий
                </div>
                <div style={styles.weekStat}>
                  <FontAwesomeIcon icon={faClock} style={{ color: "#e67e22", marginRight: "4px" }} />
                  <strong>{week.total_time || 0}</strong> мин
                </div>
                <div style={styles.weekStat}>
                  <FontAwesomeIcon icon={faBullseye} style={{ color: "#27ae60", marginRight: "4px" }} />
                  <strong>{week.accuracy || 0}%</strong> точность
                </div>
              </div>
              {cardsChange !== null && (
                <div
                  style={{
                    ...styles.weekChange,
                    color: cardsChange >= 0 ? "#27ae60" : "#e74c3c",
                  }}
                >
                  <FontAwesomeIcon
                    icon={cardsChange >= 0 ? faArrowUp : faArrowDown}
                    style={{ marginRight: "4px" }}
                  />
                  {formatChange(cardsChange)} карточек vs предыдущая неделя
                </div>
              )}
            </div>
          );
        })}
      </div>
    </PageShell>
  );
}

const styles = {
  header: {
    marginBottom: "24px",
  },
  title: {
    fontSize: "28px",
    fontWeight: 700,
    margin: 0,
    display: "flex",
    alignItems: "center",
  },
  summaryRow: {
    marginBottom: "24px",
  },
  summaryHeader: {
    fontSize: "18px",
    fontWeight: 600,
    marginBottom: "16px",
    display: "flex",
    alignItems: "center",
    color: "var(--nt-text, #333)",
  },
  metricsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "16px",
  },
  metricCard: {
    padding: "18px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
  },
  metricHeader: {
    display: "flex",
    alignItems: "center",
    marginBottom: "8px",
  },
  metricLabel: {
    fontSize: "13px",
    color: "var(--nt-text-secondary, #666)",
    fontWeight: 500,
  },
  metricValue: {
    fontSize: "28px",
    fontWeight: 700,
    lineHeight: 1.1,
  },
  metricChange: {
    fontSize: "13px",
    fontWeight: 600,
    marginTop: "6px",
    display: "flex",
    alignItems: "center",
  },
  chartCard: {
    padding: "20px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
    marginBottom: "24px",
  },
  chartTitle: {
    fontSize: "16px",
    fontWeight: 600,
    marginTop: 0,
    marginBottom: "16px",
    color: "var(--nt-text, #333)",
  },
  weeksGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "16px",
  },
  weekCard: {
    padding: "18px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
  },
  weekCardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
  },
  weekNumber: {
    fontSize: "16px",
    fontWeight: 600,
    color: "var(--nt-text, #333)",
  },
  weekDate: {
    fontSize: "12px",
    color: "var(--nt-text-muted, #999)",
  },
  weekCardStats: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "8px",
    marginBottom: "8px",
  },
  weekStat: {
    fontSize: "13px",
    color: "var(--nt-text, #333)",
    display: "flex",
    alignItems: "center",
  },
  weekChange: {
    fontSize: "13px",
    fontWeight: 600,
    display: "flex",
    alignItems: "center",
  },
  loadingContainer: {
    textAlign: "center",
    padding: "60px 20px",
  },
  spinner: {
    width: "40px",
    height: "40px",
    border: "3px solid var(--nt-border, #e0e0e0)",
    borderTopColor: "var(--nt-primary, #667eea)",
    borderRadius: "50%",
    margin: "0 auto 16px",
    animation: "spin 1s linear infinite",
  },
  errorContainer: {
    textAlign: "center",
    padding: "60px 20px",
  },
  retryButton: {
    padding: "10px 24px",
    borderRadius: "8px",
    border: "none",
    background: "var(--nt-primary, #667eea)",
    color: "#fff",
    fontSize: "14px",
    fontWeight: 500,
    cursor: "pointer",
    marginTop: "12px",
  },
  emptyState: {
    textAlign: "center",
    padding: "60px 20px",
  },
};
