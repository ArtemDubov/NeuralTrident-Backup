import React, { useState, useEffect } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import PageShell from "../../components/layout/PageShell";
import { statsApi } from "../../features/stats/api/statsApi";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTrophy,
  faFire,
  faClock,
  faBrain,
  faMedal,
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
} from "recharts";

const PERIODS = [
  { key: 7, label: "7 дней" },
  { key: 30, label: "30 дней" },
  { key: 90, label: "90 дней" },
];

const MEDAL_COLORS = ["#f1c40f", "#95a5a6", "#cd7f32"];

export default function LeaderboardPage() {
  const { currentTheme } = useTheme();
  const [period, setPeriod] = useState(30);
  const [leaderboard, setLeaderboard] = useState([]);
  const [currentUserRank, setCurrentUserRank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadLeaderboard();
  }, [period]);

  const loadLeaderboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await statsApi.getLeaderboard(50, period);
      const data = response.data;
      setLeaderboard(data.leaderboard || []);
      setCurrentUserRank(data.current_user_rank || null);
    } catch (err) {
      console.error("Error loading leaderboard:", err);
      setError("Не удалось загрузить таблицу лидеров");
    } finally {
      setLoading(false);
    }
  };

  const isDark = currentTheme?.mode === "dark";
  const primaryColor = currentTheme?.primary || "#667eea";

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

  if (loading) {
    return (
      <PageShell currentTheme={currentTheme}>
        <div style={styles.loadingContainer}>
          <div style={styles.spinner} />
          <p style={{ color: currentTheme?.textMuted }}>
            Загрузка таблицы лидеров...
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
          <button onClick={loadLeaderboard} style={styles.retryButton}>
            Повторить
          </button>
        </div>
      </PageShell>
    );
  }

  const chartData = leaderboard.slice(0, 15).map((user, index) => ({
    name: user.name?.substring(0, 10) || `#${index + 1}`,
    cards: user.cards_learned || 0,
    fullName: user.name,
  }));

  return (
    <PageShell currentTheme={currentTheme}>
      {/* Заголовок и переключатель периодов */}
      <div style={styles.header}>
        <h1 style={styles.title}>
          <FontAwesomeIcon
            icon={faTrophy}
            style={{ marginRight: "12px", color: "#f1c40f" }}
          />
          Таблица лидеров
        </h1>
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

      {/* Диаграмма топ-15 */}
      {leaderboard.length > 0 && (
        <div style={styles.chartCard}>
          <h3 style={styles.chartTitle}>
            <FontAwesomeIcon
              icon={faBrain}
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

      {/* Полная таблица */}
      <div style={styles.tableCard}>
        <table style={styles.table}>
          <thead>
            <tr style={styles.tableHeader}>
              <th style={{ ...styles.th, ...styles.rankCol }}>#</th>
              <th style={{ ...styles.th, ...styles.nameCol }}>Имя</th>
              <th style={{ ...styles.th, ...styles.cardsCol }}>
                <FontAwesomeIcon icon={faBrain} style={{ marginRight: "4px" }} />
                Карточки
              </th>
              <th style={{ ...styles.th, ...styles.streakCol }}>
                <FontAwesomeIcon icon={faFire} style={{ marginRight: "4px" }} />
                Серия
              </th>
              <th style={{ ...styles.th, ...styles.timeCol }}>
                <FontAwesomeIcon icon={faClock} style={{ marginRight: "4px" }} />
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
                    ...styles.tableRow,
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
                  <td style={styles.td}>
                    {renderRank(index + 1)}
                  </td>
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
                          color: (user.streak || 0) > 0 ? "#e74c3c" : "#ccc",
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

      {/* Ранг текущего пользователя */}
      {currentUserRank && !leaderboard.some((u) => u.is_current_user) && (
        <div style={styles.yourRankCard}>
          <FontAwesomeIcon
            icon={faMedal}
            style={{ marginRight: "8px", color: primaryColor, fontSize: "18px" }}
          />
          Ваш ранг: <strong>#{currentUserRank.rank}</strong> из{" "}
          {currentUserRank.total_users} участников
        </div>
      )}

      {leaderboard.length === 0 && (
        <div style={styles.emptyState}>
          <FontAwesomeIcon
            icon={faTrophy}
            style={{ fontSize: "48px", color: currentTheme?.textMuted || "#ccc", marginBottom: "16px" }}
          />
          <p style={{ color: currentTheme?.textMuted }}>
            Пока нет данных для таблицы лидеров
          </p>
        </div>
      )}
    </PageShell>
  );
}

const styles = {
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "16px",
    marginBottom: "24px",
  },
  title: {
    fontSize: "28px",
    fontWeight: 700,
    margin: 0,
    display: "flex",
    alignItems: "center",
  },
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
  chartCard: {
    padding: "20px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
    marginBottom: "20px",
  },
  chartTitle: {
    fontSize: "16px",
    fontWeight: 600,
    marginTop: 0,
    marginBottom: "16px",
    color: "var(--nt-text, #333)",
  },
  tableCard: {
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
    overflow: "hidden",
  },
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
    marginTop: "20px",
    padding: "16px 20px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
    fontSize: "15px",
    display: "flex",
    alignItems: "center",
  },
  emptyState: {
    textAlign: "center",
    padding: "60px 20px",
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
};
