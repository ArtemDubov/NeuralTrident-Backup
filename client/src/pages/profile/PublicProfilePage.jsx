import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useTheme } from "../../contexts/ThemeContext";
import { useToast } from "../../contexts/ToastContext";
import PageShell from "../../components/layout/PageShell";
import { publicProfileApi } from "../../features/profile/api/publicProfileApi";
import {
  sendFriendRequest,
  checkFriendship,
} from "../../features/friends/api/friendsApi";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft,
  faUserPlus,
  faUserCheck,
  faBrain,
  faClock,
  faFire,
  faCalendar,
  faBullseye,
} from "../../utils/icons";

export default function PublicProfilePage() {
  const { currentTheme } = useTheme();
  const toast = useToast();
  const { userId } = useParams();
  const [profile, setProfile] = useState(null);
  const [friendshipStatus, setFriendshipStatus] = useState(null); // null, 'friends', 'pending', 'none'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sendingRequest, setSendingRequest] = useState(false);

  useEffect(() => {
    if (!userId) return;
    loadProfile();
    checkFriend();
  }, [userId]);

  const loadProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await publicProfileApi.getPublicProfile(userId);
      setProfile(response.data);
    } catch (err) {
      console.error("Error loading public profile:", err);
      setError("Не удалось загрузить профиль");
    } finally {
      setLoading(false);
    }
  };

  const checkFriend = async () => {
    try {
      const response = await checkFriendship(userId);
      const status = response.data.status;
      if (status === "accepted" || status === "friends") {
        setFriendshipStatus("friends");
      } else if (status === "pending") {
        setFriendshipStatus("pending");
      } else {
        setFriendshipStatus("none");
      }
    } catch (err) {
      // Если endpoint не найден — пользователь не друзья
      setFriendshipStatus("none");
    }
  };

  const handleAddFriend = async () => {
    if (friendshipStatus !== "none") return;
    setSendingRequest(true);
    try {
      await sendFriendRequest(userId);
      setFriendshipStatus("pending");
    } catch (err) {
      toast.error(
        "Ошибка: " +
          (err.response?.data?.detail || "Не удалось отправить запрос"),
      );
    } finally {
      setSendingRequest(false);
    }
  };

  const isDark = currentTheme?.mode === "dark";

  if (loading) {
    return (
      <PageShell currentTheme={currentTheme}>
        <div style={styles.loadingContainer}>
          <div style={styles.spinner} />
          <p style={{ color: currentTheme?.textMuted }}>Загрузка профиля...</p>
        </div>
      </PageShell>
    );
  }

  if (error || !profile) {
    return (
      <PageShell currentTheme={currentTheme}>
        <div style={styles.errorContainer}>
          <p style={{ color: currentTheme?.error || "#e74c3c" }}>
            {error || "Профиль не найден"}
          </p>
          <Link to="/friends" style={styles.backLink}>
            <FontAwesomeIcon
              icon={faArrowLeft}
              style={{ marginRight: "6px" }}
            />
            К друзьям
          </Link>
        </div>
      </PageShell>
    );
  }

  const user = profile.user || profile;
  const stats = profile.stats || {};
  const avatarLetter = (user.name || "?").charAt(0).toUpperCase();

  const statsItems = [
    {
      icon: faBrain,
      label: "Карточек изучено",
      value: stats.cards_learned || 0,
      color: "#3498db",
    },
    {
      icon: faClock,
      label: "Время тренировок",
      value: `${stats.total_training_time || 0} мин`,
      color: "#9b59b6",
    },
    {
      icon: faFire,
      label: "Текущая серия",
      value: `${stats.current_streak || 0} дн.`,
      color: "#e74c3c",
    },
    {
      icon: faCalendar,
      label: "Всего сессий",
      value: stats.total_sessions || 0,
      color: "#e67e22",
    },
    {
      icon: faBullseye,
      label: "Точность",
      value: `${stats.accuracy || 0}%`,
      color: "#27ae60",
    },
  ];

  const themeInfo = user.theme || "purple";
  const themeNames = {
    purple: "Фиолетовая",
    blue: "Синяя",
    green: "Зелёная",
    orange: "Оранжевая",
    red: "Красная",
  };

  return (
    <PageShell currentTheme={currentTheme}>
      {/* Навигация */}
      <Link to="/friends" style={styles.backLink}>
        <FontAwesomeIcon icon={faArrowLeft} style={{ marginRight: "6px" }} />
        Назад к друзьям
      </Link>

      {/* Профиль карточка */}
      <div style={styles.profileCard}>
        <div style={styles.profileHeader}>
          <div
            style={{
              ...styles.avatar,
              background: currentTheme?.primary || "#667eea",
            }}
          >
            {avatarLetter}
          </div>
          <div style={styles.profileInfo}>
            <h1 style={styles.userName}>{user.name}</h1>
            {user.bio && <p style={styles.userBio}>{user.bio}</p>}
            <div style={styles.userMeta}>
              <span style={styles.metaItem}>
                <FontAwesomeIcon
                  icon={faCalendar}
                  style={{ marginRight: "4px" }}
                />
                На платформе с {user.joined_date || "—"}
              </span>
              {user.theme && (
                <span style={styles.metaItem}>
                  Тема: {themeNames[themeInfo] || themeInfo}
                </span>
              )}
            </div>
          </div>
          {/* Кнопка добавить в друзья */}
          {friendshipStatus !== null && (
            <div style={styles.friendAction}>
              {friendshipStatus === "friends" && (
                <span style={styles.friendsBadge}>
                  <FontAwesomeIcon
                    icon={faUserCheck}
                    style={{ marginRight: "6px" }}
                  />
                  В друзьях
                </span>
              )}
              {friendshipStatus === "pending" && (
                <span style={styles.pendingBadge}>Запрос отправлен</span>
              )}
              {friendshipStatus === "none" && (
                <button
                  onClick={handleAddFriend}
                  disabled={sendingRequest}
                  style={{
                    ...styles.addFriendBtn,
                    background: currentTheme?.success || "#27ae60",
                    opacity: sendingRequest ? 0.6 : 1,
                  }}
                >
                  <FontAwesomeIcon
                    icon={faUserPlus}
                    style={{ marginRight: "6px" }}
                  />
                  {sendingRequest ? "..." : "Добавить в друзья"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Статистика */}
      <div style={styles.statsGrid}>
        {statsItems.map((item) => (
          <div key={item.label} style={styles.statCard}>
            <div style={styles.statIconWrapper}>
              <FontAwesomeIcon
                icon={item.icon}
                style={{ color: item.color, fontSize: "20px" }}
              />
            </div>
            <div style={styles.statValue}>{item.value}</div>
            <div style={styles.statLabel}>{item.label}</div>
          </div>
        ))}
      </div>

      {/* Любимые наборы (если есть) */}
      {profile.favorite_sets && profile.favorite_sets.length > 0 && (
        <div style={styles.section}>
          <h3 style={styles.sectionTitle}>
            <FontAwesomeIcon
              icon={faBrain}
              style={{ marginRight: "8px", color: currentTheme?.primary }}
            />
            Любимые наборы
          </h3>
          <div style={styles.setsGrid}>
            {profile.favorite_sets.map((set) => (
              <div key={set.id} style={styles.setCard}>
                <div style={styles.setName}>{set.title}</div>
                <div style={styles.setMeta}>
                  {set.cards_count || 0} карточек · {set.sessions || 0} сессий
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </PageShell>
  );
}

const styles = {
  backLink: {
    display: "inline-flex",
    alignItems: "center",
    color: "var(--nt-primary, #667eea)",
    textDecoration: "none",
    fontSize: "14px",
    fontWeight: 500,
    marginBottom: "20px",
    transition: "opacity 0.2s",
  },
  profileCard: {
    padding: "24px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
    marginBottom: "24px",
  },
  profileHeader: {
    display: "flex",
    alignItems: "center",
    gap: "20px",
    flexWrap: "wrap",
  },
  avatar: {
    width: "80px",
    height: "80px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "36px",
    fontWeight: 700,
    color: "#fff",
    flexShrink: 0,
  },
  profileInfo: {
    flex: 1,
    minWidth: "200px",
  },
  userName: {
    fontSize: "24px",
    fontWeight: 700,
    margin: "0 0 4px",
    color: "var(--nt-text, #333)",
  },
  userBio: {
    fontSize: "14px",
    color: "var(--nt-text-secondary, #666)",
    margin: "0 0 8px",
    lineHeight: 1.5,
  },
  userMeta: {
    display: "flex",
    gap: "16px",
    flexWrap: "wrap",
  },
  metaItem: {
    fontSize: "12px",
    color: "var(--nt-text-muted, #999)",
    display: "flex",
    alignItems: "center",
  },
  friendAction: {
    flexShrink: 0,
  },
  addFriendBtn: {
    padding: "10px 20px",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: 500,
    display: "flex",
    alignItems: "center",
    transition: "opacity 0.2s",
  },
  friendsBadge: {
    padding: "10px 18px",
    borderRadius: "8px",
    background: "var(--nt-success, #27ae60)",
    color: "#fff",
    fontSize: "14px",
    fontWeight: 500,
    display: "flex",
    alignItems: "center",
  },
  pendingBadge: {
    padding: "10px 18px",
    borderRadius: "8px",
    background: "var(--nt-warning, #f39c12)",
    color: "#fff",
    fontSize: "14px",
    fontWeight: 500,
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "16px",
    marginBottom: "24px",
  },
  statCard: {
    padding: "20px",
    borderRadius: "12px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
    textAlign: "center",
  },
  statIconWrapper: {
    marginBottom: "8px",
  },
  statValue: {
    fontSize: "24px",
    fontWeight: 700,
    color: "var(--nt-text, #333)",
  },
  statLabel: {
    fontSize: "13px",
    color: "var(--nt-text-secondary, #666)",
    marginTop: "4px",
  },
  section: {
    marginBottom: "24px",
  },
  sectionTitle: {
    fontSize: "18px",
    fontWeight: 600,
    color: "var(--nt-text, #333)",
    marginBottom: "16px",
    display: "flex",
    alignItems: "center",
  },
  setsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "12px",
  },
  setCard: {
    padding: "14px",
    borderRadius: "8px",
    background: "var(--nt-surface, #ffffff)",
    border: "1px solid var(--nt-border-light, #f0f0f0)",
  },
  setName: {
    fontSize: "14px",
    fontWeight: 600,
    color: "var(--nt-text, #333)",
    marginBottom: "4px",
  },
  setMeta: {
    fontSize: "12px",
    color: "var(--nt-text-muted, #999)",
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
};
