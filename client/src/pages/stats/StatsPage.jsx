import React, { useState, useEffect } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import { statsApi } from "../../features/stats/api/statsApi";
import HourlyHeatmap from "./HourlyHeatmap";
import TrainingForecast from "./TrainingForecast";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrophy,
  faChartLine,
  faClock,
  faBrain,
  faBullseye,
  faCalendar,
  faFire,
  faMedal,
  faArrowUp,
  faArrowDown,
  faChartBar,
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
  LineChart,
  Line,
} from "recharts";

const PERIODS = [
  { key: 7, label: "7 дней" },
  { key: 30, label: "30 дней" },
  { key: 90, label: "90 дней" },
];

const MEDAL_COLORS = ["#f1c40f", "#95a5a6", "#cd7f32"];

export default function StatsPage() {
  const { currentTheme } = useTheme();
  const isDark = currentTheme?.mode === "dark";
  const primaryColor = currentTheme?.primary || "#667eea";
  const secondaryColor = currentTheme?.secondary || "#764ba2";

  // Leaderboard state
  const [period, setPeriod] = useState(30);
  const [leaderboard, setLeaderboard] = useState([]);
  const [currentUserRank, setCurrentUserRank] = useState(null);
  const [lbLoading, setLbLoading] = useState(true);
  const [lbError, setLbError] = useState(null);

  // Weekly report state
  const [reports, setReports] = useState([]);
  const [wrLoading, setWrLoading] = useState(true);
  const [wrError, setWrError] = useState(null);

  // Heatmap & forecast loading
  const [hmLoading, setHmLoading] = useState(true);

  useEffect(() => {
    loadLeaderboard();
  }, [period]);

  useEffect(() => {
    loadWeeklyReport();
    loadHeatmapStatus();
  }, []);

  const loadLeaderboard = async () => {
    setLbLoading(true);
    setLbError(null);
    try {
      const response = await statsApi.getLeaderboard(50, period);
      const data = response.data;
      setLeaderboard(data.leaderboard || []);
      setCurrentUserRank(data.current_user_rank || null);
    } catch (err) {
      console.error("Error loading leaderboard:", err);
      setLbError("Не удалось загрузить таблицу лидеров");
    } finally {
      setLbLoading(false);
    }
  };

  const loadWeeklyReport = async () => {
    setWrLoading(true);
    setWrError(null);
    try {
      const response = await statsApi.getWeeklyReport(4);
      setReports(response.data.weeks || []);
    } catch (err) {
      console.error("Error loading weekly reports:", err);
      setWrError("Не удалось загрузить отчёты");
    } finally {
      setWrLoading(false);
    }
  };

  const loadHeatmapStatus = async () => {
    setHmLoading(true);
    try {
      await statsApi.getHourlyHeatmap(30);
    } catch (err) {
      console.error("Error loading heatmap:", err);
    } finally {
      setHmLoading(false);
    }
  };

  // --- Leaderboard helpers ---
  const renderRank = (rank) => {
    if (rank <= 3) {
      return (
        <span
          style={{
            ...styles.medalBadge,
            background: MEDAL_COLORS[rank - 1],
            color: "#fff",
          }}
        >
          {rank}
        </span>
      );
    }
    return (
      <span
        style={{
          ...styles.rankText,
          color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)",
        }}
      >
        {rank}
      </span>
    );
  };

  const chartData = leaderboard.slice(0, 15).map((user, index) => ({
    name: user.name?.substring(0, 10) || `#${index + 1}`,
    cards: user.cards_learned || 0,
    fullName: user.name,
  }));

  // --- Weekly report helpers ---
  const getChangePercent = (current, previous) => {
    if (!previous || previous === 0) return null;
    return ((current - previous) / previous) * 100;
  };

  const formatChange = (percent) => {
    if (percent === null) return null;
    const sign = percent >= 0 ? "+" : "";
    return `${sign}${percent.toFixed(1)}%`;
  };

  const weeklyChartData = [...reports].reverse().map((w) => ({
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
      value: mostRecent?.cards_reviewed || 0,
      prevValue: previous?.cards_reviewed || 0,
    },
    {
      key: "sessions_count",
      label: "Сессий",
      icon: faCalendar,
      color: "#9b59b6",
      value: mostRecent?.sessions_count || 0,
      prevValue: previous?.sessions_count || 0,
    },
    {
      key: "total_time",
      label: "Время (мин)",
      icon: faClock,
      color: "#e67e22",
      value: mostRecent?.total_time || 0,
      prevValue: previous?.total_time || 0,
    },
    {
      key: "accuracy",
      label: "Точность (%)",
      icon: faBullseye,
      color: "#27ae60",
      value: mostRecent?.accuracy || 0,
      prevValue: previous?.accuracy || 0,
    },
  ];

  return (
    <>
      {/* ===================== SECTION 1: LEADERBOARD ===================== */}
      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>
            <FontAwesomeIcon
              icon={faTrophy}
              style={{ marginRight: "12px", color: "#f1c40f" }}
            />
            Таблица лидеров
          </h2>
          <div style={styles.periodSelector}>
            {PERIODS.map((p) => (
              <button
                key={p.key}
                onClick={() => setPeriod(p.key)}
                style={{
                  ...styles.periodButton,
                  background: period === p.key ? primaryColor : "transparent",
                  color: period === p.key ? "#fff" : currentTheme?.text,
                  border: `1px solid ${period === p.key ? primaryColor : currentTheme?.border || "#e0e0e0"}`,
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {lbError && (
          <div style={styles.errorBlock}>
            <p style={{ color: currentTheme?.error || "#e74c3c" }}>{lbError}</p>
            <button onClick={loadLeaderboard} style={styles.retryButton}>
              Повторить
            </button>
          </div>
        )}

        {!lbLoading && !lbError && leaderboard.length > 0 && (
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>
              <FontAwesomeIcon
                icon={faChartBar}
                style={{ marginRight: "8px", color: primaryColor }}
              />
              Карточек изучено — топ-15
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{
                    fontSize: 11,
                    fill: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)",
                  }}
                  axisLine={{
                    stroke: isDark
                      ? "rgba(255,255,255,0.2)"
                      : "rgba(0,0,0,0.15)",
                  }}
                  tickLine={{
                    stroke: isDark
                      ? "rgba(255,255,255,0.15)"
                      : "rgba(0,0,0,0.1)",
                  }}
                />
                <YAxis
                  tick={{
                    fontSize: 12,
                    fill: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)",
                  }}
                  axisLine={{
                    stroke: isDark
                      ? "rgba(255,255,255,0.2)"
                      : "rgba(0,0,0,0.15)",
                  }}
                  tickLine={{
                    stroke: isDark
                      ? "rgba(255,255,255,0.15)"
                      : "rgba(0,0,0,0.1)",
                  }}
                  width={45}
                />
                <Tooltip
                  cursor={{
                    fill: isDark
                      ? "rgba(255,255,255,0.05)"
                      : "rgba(0,0,0,0.04)",
                  }}
                  contentStyle={{
                    background: isDark
                      ? "rgba(28,28,28,0.96)"
                      : "rgba(255,255,255,0.98)",
                    border: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)"}`,
                    borderRadius: "8px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
                  }}
                  formatter={(value) => [`${value} карточек`, "Изучено"]}
                  labelFormatter={(label) => {
                    const item = chartData.find((d) => d.name === label);
                    return item?.fullName || label;
                  }}
                />
                <Bar
                  dataKey="cards"
                  name="Изучено"
                  radius={[6, 6, 0, 0]}
                  barSize={36}
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={index}
                      fill={
                        index < 3
                          ? MEDAL_COLORS[index]
                          : index < 10
                            ? primaryColor
                            : isDark
                              ? "rgba(255,255,255,0.2)"
                              : "rgba(0,0,0,0.15)"
                      }
                      opacity={index < 10 ? 0.9 : 0.55}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {!lbLoading && !lbError && (
          <div style={styles.card}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.tableHeader}>
                  <th style={{ ...styles.th, ...styles.rankCol }}>#</th>
                  <th style={{ ...styles.th, ...styles.nameCol }}>Имя</th>
                  <th style={{ ...styles.th, ...styles.cardsCol }}>
                    <FontAwesomeIcon
                      icon={faBrain}
                      style={{ marginRight: "4px" }}
                    />
                    Карточки
                  </th>
                  <th style={{ ...styles.th, ...styles.streakCol }}>
                    <FontAwesomeIcon
                      icon={faFire}
                      style={{ marginRight: "4px" }}
                    />
                    Серия
                  </th>
                  <th style={{ ...styles.th, ...styles.timeCol }}>
                    <FontAwesomeIcon
                      icon={faClock}
                      style={{ marginRight: "4px" }}
                    />
                    Время (мин)
                  </th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((user, index) => {
                  const isCurrentUser = user.is_current_user;
                  return (
                    <tr
                      key={user.id || index}
                      style={{
                        background: isCurrentUser
                          ? isDark
                            ? "rgba(102,126,234,0.15)"
                            : "rgba(102,126,234,0.08)"
                          : index % 2 === 0
                            ? isDark
                              ? "rgba(255,255,255,0.02)"
                              : "rgba(0,0,0,0.01)"
                            : "transparent",
                        borderLeft: isCurrentUser
                          ? `3px solid ${primaryColor}`
                          : "3px solid transparent",
                      }}
                    >
                      <td style={styles.td}>{renderRank(index + 1)}</td>
                      <td style={{ ...styles.td, ...styles.nameCell }}>
                        <span style={{ fontWeight: isCurrentUser ? 700 : 500 }}>
                          {user.name}
                        </span>
                        {isCurrentUser && (
                          <span style={styles.currentUserBadge}>Вы</span>
                        )}
                      </td>
                      <td style={{ ...styles.td, ...styles.cardsCell }}>
                        {user.cards_learned || 0}
                      </td>
                      <td style={{ ...styles.td, ...styles.streakCell }}>
                        <span style={styles.streakBadge}>
                          <FontAwesomeIcon
                            icon={faFire}
                            style={{
                              marginRight: "3px",
                              color:
                                (user.streak || 0) > 0 ? "#e74c3c" : "#ccc",
                            }}
                          />
                          {user.streak || 0}
                        </span>
                      </td>
                      <td style={{ ...styles.td, ...styles.timeCell }}>
                        {user.training_time || 0}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {currentUserRank && !leaderboard.some((u) => u.is_current_user) && (
          <div style={styles.yourRankCard}>
            <FontAwesomeIcon
              icon={faMedal}
              style={{
                marginRight: "8px",
                color: primaryColor,
                fontSize: "18px",
              }}
            />
            Ваш ранг: <strong>#{currentUserRank.rank}</strong> из{" "}
            {currentUserRank.total_users} участников
          </div>
        )}

        {lbLoading && (
          <div style={styles.loadingBlock}>
            <div style={styles.spinner} />
            <p style={{ color: currentTheme?.textMuted }}>
              Загрузка таблицы лидеров...
            </p>
          </div>
        )}

        {!lbLoading && !lbError && leaderboard.length === 0 && (
          <div style={styles.emptyBlock}>
            <FontAwesomeIcon
              icon={faTrophy}
              style={{
                fontSize: "48px",
                color: currentTheme?.textMuted || "#ccc",
                marginBottom: "16px",
              }}
            />
            <p style={{ color: currentTheme?.textMuted }}>
              Пока нет данных для таблицы лидеров
            </p>
          </div>
        )}
      </section>

      {/* ===================== SECTION 2: WEEKLY REPORT ===================== */}
      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>
            <FontAwesomeIcon
              icon={faChartLine}
              style={{ marginRight: "12px", color: primaryColor }}
            />
            Еженедельный отчёт
          </h2>
        </div>

        {wrError && (
          <div style={styles.errorBlock}>
            <p style={{ color: currentTheme?.error || "#e74c3c" }}>{wrError}</p>
            <button onClick={loadWeeklyReport} style={styles.retryButton}>
              Повторить
            </button>
          </div>
        )}

        {!wrLoading && !wrError && reports.length > 0 && (
          <>
            {/* Metric cards */}
            <div style={styles.summaryRow}>
              <div style={styles.summaryHeader}>
                <FontAwesomeIcon
                  icon={faFire}
                  style={{ marginRight: "8px", color: "#e74c3c" }}
                />
                Неделя {mostRecent.week_number}{" "}
                <span
                  style={{
                    fontSize: "14px",
                    fontWeight: 400,
                    color: currentTheme?.textMuted,
                  }}
                >
                  ({mostRecent.date_range || "—"})
                </span>
              </div>
              <div style={styles.metricsGrid}>
                {metrics.map((metric) => {
                  const change = getChangePercent(
                    metric.value,
                    metric.prevValue,
                  );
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
                      <div
                        style={{ ...styles.metricValue, color: metric.color }}
                      >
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

            {/* LineChart trend */}
            <div style={styles.card}>
              <h3 style={styles.cardTitle}>
                <FontAwesomeIcon
                  icon={faChartLine}
                  style={{ marginRight: "8px", color: secondaryColor }}
                />
                Тренд по карточкам
              </h3>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={weeklyChartData}>
                  <defs>
                    <linearGradient
                      id="trendGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={secondaryColor}
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="100%"
                        stopColor={secondaryColor}
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={
                      isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"
                    }
                    vertical={false}
                  />
                  <XAxis
                    dataKey="week"
                    tick={{
                      fontSize: 12,
                      fill: isDark
                        ? "rgba(255,255,255,0.6)"
                        : "rgba(0,0,0,0.5)",
                    }}
                    axisLine={{
                      stroke: isDark
                        ? "rgba(255,255,255,0.2)"
                        : "rgba(0,0,0,0.15)",
                    }}
                    tickLine={{
                      stroke: isDark
                        ? "rgba(255,255,255,0.15)"
                        : "rgba(0,0,0,0.1)",
                    }}
                  />
                  <YAxis
                    tick={{
                      fontSize: 12,
                      fill: isDark
                        ? "rgba(255,255,255,0.6)"
                        : "rgba(0,0,0,0.5)",
                    }}
                    axisLine={{
                      stroke: isDark
                        ? "rgba(255,255,255,0.2)"
                        : "rgba(0,0,0,0.15)",
                    }}
                    tickLine={{
                      stroke: isDark
                        ? "rgba(255,255,255,0.15)"
                        : "rgba(0,0,0,0.1)",
                    }}
                    width={45}
                  />
                  <Tooltip
                    cursor={{
                      fill: isDark
                        ? "rgba(255,255,255,0.05)"
                        : "rgba(0,0,0,0.04)",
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

            {/* Week cards */}
            <div style={styles.weeksGrid}>
              {reports.map((week, index) => {
                const prev = reports[index + 1];
                const cardsChange = prev
                  ? getChangePercent(
                      week.cards_reviewed || 0,
                      prev.cards_reviewed || 0,
                    )
                  : null;
                return (
                  <div
                    key={week.week_number}
                    style={{
                      ...styles.weekCard,
                      borderLeft:
                        index === 0
                          ? `4px solid ${primaryColor}`
                          : "4px solid transparent",
                    }}
                  >
                    <div style={styles.weekCardHeader}>
                      <span style={styles.weekNumber}>
                        {index === 0 && (
                          <FontAwesomeIcon
                            icon={faFire}
                            style={{ marginRight: "6px", color: "#e74c3c" }}
                          />
                        )}
                        Неделя {week.week_number}
                      </span>
                      {week.date_range && (
                        <span style={styles.weekDate}>{week.date_range}</span>
                      )}
                    </div>
                    <div style={styles.weekCardStats}>
                      <div style={styles.weekStat}>
                        <FontAwesomeIcon
                          icon={faBrain}
                          style={{ color: "#3498db", marginRight: "4px" }}
                        />
                        <strong>{week.cards_reviewed || 0}</strong> карточек
                      </div>
                      <div style={styles.weekStat}>
                        <FontAwesomeIcon
                          icon={faCalendar}
                          style={{ color: "#9b59b6", marginRight: "4px" }}
                        />
                        <strong>{week.sessions_count || 0}</strong> сессий
                      </div>
                      <div style={styles.weekStat}>
                        <FontAwesomeIcon
                          icon={faClock}
                          style={{ color: "#e67e22", marginRight: "4px" }}
                        />
                        <strong>{week.total_time || 0}</strong> мин
                      </div>
                      <div style={styles.weekStat}>
                        <FontAwesomeIcon
                          icon={faBullseye}
                          style={{ color: "#27ae60", marginRight: "4px" }}
                        />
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
                        {formatChange(cardsChange)} карточек vs предыдущая
                        неделя
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {wrLoading && (
          <div style={styles.loadingBlock}>
            <div style={styles.spinner} />
            <p style={{ color: currentTheme?.textMuted }}>
              Загрузка отчётов...
            </p>
          </div>
        )}

        {!wrLoading && !wrError && reports.length === 0 && (
          <div style={styles.emptyBlock}>
            <FontAwesomeIcon
              icon={faCalendar}
              style={{
                fontSize: "48px",
                color: currentTheme?.textMuted || "#ccc",
                marginBottom: "16px",
              }}
            />
            <p style={{ color: currentTheme?.textMuted }}>
              Пока нет данных. Начните тренировки!
            </p>
          </div>
        )}
      </section>

      {/* ===================== SECTION 3: HEATMAP + FORECAST ===================== */}
      <section style={styles.section}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>
            <FontAwesomeIcon
              icon={faClock}
              style={{ marginRight: "12px", color: "#e67e22" }}
            />
            Аналитика и прогноз
          </h2>
        </div>

        <div style={styles.twoCol}>
          <div style={styles.halfCard}>
            <HourlyHeatmap />
          </div>
          <div style={styles.halfCard}>
            <TrainingForecast />
          </div>
        </div>
      </section>
    </>
  );
}

const styles = {
  section: {
    marginBottom: "36px",
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "16px",
    marginBottom: "20px",
  },
  sectionTitle: {
    fontSize: "24px",
    fontWeight: 700,
    margin: 0,
    display: "flex",
    alignItems: "center",
  },
  card: {
    padding: "20px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
    marginBottom: "20px",
  },
  cardTitle: {
    fontSize: "16px",
    fontWeight: 600,
    marginTop: 0,
    marginBottom: "16px",
    color: "var(--nt-text, #333)",
  },

  // Leaderboard
  periodSelector: {
    display: "flex",
    gap: "8px",
  },
  periodButton: {
    padding: "8px 18px",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: 500,
    cursor: "pointer",
    transition: "all 0.2s",
    border: "1px solid",
  },

  // Table
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  tableHeader: {
    background: "var(--nt-background-secondary, #f5f5f5)",
  },
  th: {
    padding: "14px 16px",
    textAlign: "left",
    fontSize: "13px",
    fontWeight: 600,
    color: "var(--nt-text-secondary, #666)",
    borderBottom: "1px solid var(--nt-border, #e0e0e0)",
  },
  rankCol: { width: "50px" },
  nameCol: { flex: 1 },
  cardsCol: { width: "100px", textAlign: "center" },
  streakCol: { width: "90px", textAlign: "center" },
  timeCol: { width: "110px", textAlign: "center" },
  td: {
    padding: "12px 16px",
    fontSize: "14px",
    borderBottom: "1px solid var(--nt-border-light, #f0f0f0)",
  },
  nameCell: { fontWeight: 500 },
  cardsCell: { textAlign: "center", fontWeight: 600 },
  streakCell: { textAlign: "center" },
  timeCell: { textAlign: "center", color: "var(--nt-text-secondary, #666)" },
  medalBadge: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    width: "30px",
    height: "30px",
    borderRadius: "50%",
    fontWeight: 700,
    fontSize: "14px",
  },
  rankText: {
    fontSize: "14px",
    fontWeight: 600,
  },
  currentUserBadge: {
    marginLeft: "8px",
    padding: "2px 8px",
    borderRadius: "4px",
    fontSize: "11px",
    fontWeight: 600,
    background: "var(--nt-primary, #667eea)",
    color: "#fff",
  },
  streakBadge: {
    display: "inline-flex",
    alignItems: "center",
    gap: "2px",
    fontWeight: 600,
  },
  yourRankCard: {
    marginTop: "16px",
    padding: "16px 20px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
    fontSize: "15px",
    display: "flex",
    alignItems: "center",
  },

  // Weekly report
  summaryRow: {
    marginBottom: "20px",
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

  // Two-col layout
  twoCol: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: "20px",
  },
  halfCard: {
    padding: "20px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
  },

  // Loading / error / empty
  loadingBlock: {
    textAlign: "center",
    padding: "40px 20px",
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
  errorBlock: {
    textAlign: "center",
    padding: "20px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
    marginBottom: "20px",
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
  emptyBlock: {
    textAlign: "center",
    padding: "60px 20px",
  },
};
