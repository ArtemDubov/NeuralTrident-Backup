import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTheme } from "../../contexts/ThemeContext";
import AuthModal from "../../components/common/AuthModal";
import { chatApi } from "../../features/chat/api/chatApi";
import {
  faGraduationCap,
  faBolt,
  faBrain,
  faChartLine,
  faUsers,
  faPalette,
  faArrowRight,
  faLayerGroup,
  faClock,
  faPuzzlePiece,
  faHeadphones,
  faTrophy,
  faArrowLeft,
  faArrowRight as faArrowR,
  faFire,
  faCheck,
  faPlay,
  faStar,
  faHandPointer,
  faVolumeHigh,
} from "../../utils/icons";

export default function LandingPage() {
  const navigate = useNavigate();
  const { currentTheme } = useTheme();
  const t = currentTheme;

  const [authMode, setAuthMode] = useState(null);
  const [officialSets, setOfficialSets] = useState([]);
  const [practiceSet, setPracticeSet] = useState(null);
  const [practiceCards, setPracticeCards] = useState([]);
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [practiceDone, setPracticeDone] = useState(false);
  const [knew, setKnew] = useState(0);
  const [loading, setLoading] = useState(false);

  // Загрузка официальных наборов
  useEffect(() => {
    const load = async () => {
      try {
        const { cardSetsApi } =
          await import("../../features/cardSets/api/cardSetsApi");
        const res = await cardSetsApi.getOfficialSets();
        setOfficialSets(res.data || []);
      } catch {}
    };
    load();
  }, []);

  // Запуск практики
  const startPractice = useCallback(async (setId) => {
    setLoading(true);
    setPracticeDone(false);
    setKnew(0);
    setPracticeIdx(0);
    setFlipped(false);
    try {
      const res = await chatApi.guestPractice(setId);
      setPracticeCards(res.data.cards || []);
      setPracticeSet(setId);
    } catch {
      setAuthMode("login");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleKnew = (k) => {
    if (k) setKnew((v) => v + 1);
    if (practiceIdx + 1 >= practiceCards.length) {
      setPracticeDone(true);
    } else {
      setPracticeIdx((v) => v + 1);
      setFlipped(false);
    }
  };

  const current = practiceCards[practiceIdx];
  const total = practiceCards.length;

  return (
    <div
      style={{
        ...styles.wrapper,
        background: t.background,
        color: t.text,
        minHeight: "100vh",
      }}
    >
      {/* Auth Modal */}
      {authMode && (
        <AuthModal mode={authMode} onClose={() => setAuthMode(null)} />
      )}

      {/* ===== TOP BAR ===== */}
      <header
        style={{
          ...styles.topBar,
          background: t.surface,
          borderBottom: `1px solid ${t.border}`,
        }}
      >
        <div style={styles.topBarInner}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <FontAwesomeIcon
              icon={faGraduationCap}
              style={{ fontSize: 28, color: t.primary }}
            />
            <span style={{ fontSize: 20, fontWeight: 800, color: t.text }}>
              NeuralCards
            </span>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => setAuthMode("login")}
              style={{ ...styles.topBtn, borderColor: t.border, color: t.text }}
            >
              Войти
            </button>
            <button
              onClick={() => setAuthMode("register")}
              style={{
                ...styles.topBtnPrimary,
                background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})`,
              }}
            >
              Регистрация
            </button>
          </div>
        </div>
      </header>

      {/* ===== HERO ===== */}
      <section
        style={{
          ...styles.hero,
          background: `linear-gradient(135deg, ${t.primary}12 0%, ${t.secondary}12 100%)`,
        }}
      >
        <div style={styles.heroInner}>
          <div style={styles.heroBadge}>
            <FontAwesomeIcon
              icon={faFire}
              style={{ marginRight: 6, color: t.accent }}
            />
            Современная платформа для тренировки памяти
          </div>
          <h1
            style={{
              fontSize: "clamp(36px, 6vw, 56px)",
              fontWeight: 800,
              color: t.text,
              margin: "0 0 16px",
              letterSpacing: -1,
              lineHeight: 1.1,
            }}
          >
            Учи слова. Тренируй память.
          </h1>
          <p
            style={{
              fontSize: "clamp(16px, 2.5vw, 20px)",
              color: t.textSecondary,
              margin: "0 0 32px",
              fontWeight: 300,
              lineHeight: 1.5,
              maxWidth: 600,
              marginLeft: "auto",
              marginRight: "auto",
            }}
          >
            Флеш-карточки, 6 режимов тренировок, интервальные повторения,
            аналитика и настраиваемый дизайн.
          </p>

          {/* Stats */}
          <div
            style={{
              display: "flex",
              gap: 32,
              justifyContent: "center",
              flexWrap: "wrap",
              marginBottom: 40,
            }}
          >
            {[
              { num: "6", label: "Режимов" },
              { num: "9", label: "Тем" },
              {
                num: `${officialSets.length > 0 ? officialSets.reduce((a, s) => a + (s.cards_count || 0), 0) : 146}`,
                label: "Карточек",
              },
            ].map((s, i) => (
              <div key={i} style={{ textAlign: "center" }}>
                <div
                  style={{ fontSize: 28, fontWeight: 800, color: t.primary }}
                >
                  {s.num}
                </div>
                <div style={{ fontSize: 13, color: t.textSecondary }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div
            style={{
              display: "flex",
              gap: 14,
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <button
              onClick={() => setAuthMode("register")}
              style={{
                ...styles.ctaBtn,
                background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})`,
              }}
            >
              Начать бесплатно
              <FontAwesomeIcon icon={faArrowRight} style={{ marginLeft: 8 }} />
            </button>
          </div>
        </div>
      </section>

      {/* ===== PRACTICE SECTION ===== */}
      {practiceSet && !practiceDone && practiceCards.length > 0 && (
        <section
          style={{
            ...styles.practiceSection,
            background: t.backgroundSecondary,
          }}
        >
          <div style={styles.practiceContainer}>
            {/* Header */}
            <div style={styles.practiceHeader}>
              <button
                onClick={() => {
                  setPracticeSet(null);
                  setPracticeCards([]);
                }}
                style={{ ...styles.backBtn, color: t.textSecondary }}
              >
                <FontAwesomeIcon
                  icon={faArrowLeft}
                  style={{ marginRight: 6 }}
                />{" "}
                Наборы
              </button>
              <div style={{ fontSize: 14, color: t.textSecondary }}>
                {practiceIdx + 1} / {total}
              </div>
            </div>

            {/* Progress */}
            <div style={{ ...styles.progressBg, background: t.background }}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${((practiceIdx + 1) / total) * 100}%`,
                  background: `linear-gradient(90deg, ${t.primary}, ${t.secondary})`,
                }}
              />
            </div>

            {/* Card */}
            <div style={styles.cardArea}>
              <div
                onClick={() => setFlipped((f) => !f)}
                style={{
                  ...styles.flashcard,
                  background: t.surface,
                  border: `1px solid ${t.border}`,
                  transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
                }}
              >
                <div
                  style={{
                    ...styles.cardFace,
                    display: flipped ? "none" : "flex",
                  }}
                >
                  <span
                    style={{
                      fontSize: 13,
                      color: t.textSecondary,
                      marginBottom: 12,
                    }}
                  >
                    Лицевая сторона
                  </span>
                  <span
                    style={{ fontSize: 28, fontWeight: 700, color: t.text }}
                  >
                    {current?.front}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      color: t.textSecondary,
                      marginTop: 8,
                    }}
                  >
                    Нажмите, чтобы перевернуть
                  </span>
                </div>
                <div
                  style={{
                    ...styles.cardFace,
                    display: flipped ? "flex" : "none",
                    transform: "rotateY(180deg)",
                  }}
                >
                  <span
                    style={{
                      fontSize: 13,
                      color: t.textSecondary,
                      marginBottom: 12,
                    }}
                  >
                    Обратная сторона
                  </span>
                  <span
                    style={{ fontSize: 28, fontWeight: 700, color: t.primary }}
                  >
                    {current?.back}
                  </span>
                </div>
              </div>
            </div>

            {/* Buttons */}
            {flipped && (
              <div style={styles.actionBtns}>
                <button
                  onClick={() => handleKnew(false)}
                  style={{
                    ...styles.actionBtn,
                    background: `${t.error || "#e74c3c"}15`,
                    color: t.error || "#e74c3c",
                    border: `1px solid ${t.error || "#e74c3c"}30`,
                  }}
                >
                  <FontAwesomeIcon icon={faArrowLeft} /> Не знал
                </button>
                <button
                  onClick={() => handleKnew(true)}
                  style={{
                    ...styles.actionBtn,
                    background: `${t.success || "#2ecc71"}15`,
                    color: t.success || "#2ecc71",
                    border: `1px solid ${t.success || "#2ecc71"}30`,
                  }}
                >
                  Знаю <FontAwesomeIcon icon={faArrowR} />
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Practice Done */}
      {practiceDone && (
        <section
          style={{
            ...styles.practiceSection,
            background: t.backgroundSecondary,
          }}
        >
          <div
            style={{
              ...styles.doneCard,
              background: t.surface,
              border: `1px solid ${t.border}`,
            }}
          >
            <FontAwesomeIcon
              icon={faTrophy}
              style={{ fontSize: 48, color: t.primary, marginBottom: 16 }}
            />
            <h2
              style={{
                fontSize: 28,
                fontWeight: 700,
                color: t.text,
                margin: "0 0 8px",
              }}
            >
              Отлично!
            </h2>
            <p
              style={{
                fontSize: 18,
                color: t.textSecondary,
                margin: "0 0 8px",
              }}
            >
              {knew} из {total} карточек правильно
            </p>
            <div
              style={{
                fontSize: 36,
                fontWeight: 800,
                color: t.primary,
                margin: "0 0 24px",
              }}
            >
              {total > 0 ? Math.round((knew / total) * 100) : 0}%
            </div>
            <div
              style={{
                display: "flex",
                gap: 12,
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              <button
                onClick={() => startPractice(practiceSet)}
                style={{
                  ...styles.doneBtn,
                  background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})`,
                  color: "#fff",
                }}
              >
                <FontAwesomeIcon icon={faPlay} style={{ marginRight: 6 }} /> Ещё
                раз
              </button>
              <button
                onClick={() => {
                  setPracticeSet(null);
                  setPracticeCards([]);
                }}
                style={{
                  ...styles.doneBtn,
                  background: t.surface,
                  border: `1px solid ${t.border}`,
                  color: t.text,
                }}
              >
                <FontAwesomeIcon
                  icon={faLayerGroup}
                  style={{ marginRight: 6 }}
                />{" "}
                К наборам
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ===== OFFICIAL SETS ===== */}
      {!practiceSet && (
        <section style={styles.section}>
          <h2 style={{ ...styles.sectionTitle, color: t.text }}>
            <FontAwesomeIcon
              icon={faStar}
              style={{ marginRight: 10, color: t.warning }}
            />
            Готовые наборы для практики
          </h2>
          <p
            style={{
              textAlign: "center",
              color: t.textSecondary,
              marginTop: -40,
              marginBottom: 40,
              fontSize: 15,
            }}
          >
            Попробуйте прямо сейчас — выберите набор и начните тренировку
          </p>
          {loading ? (
            <div
              style={{
                textAlign: "center",
                padding: 40,
                color: t.textSecondary,
              }}
            >
              <FontAwesomeIcon
                icon={faGraduationCap}
                spin
                style={{ fontSize: 32 }}
              />
              <p style={{ marginTop: 12 }}>Загрузка наборов...</p>
            </div>
          ) : officialSets.length > 0 ? (
            <div style={styles.setsGrid}>
              {officialSets.map((set) => (
                <div
                  key={set.id}
                  style={{
                    ...styles.setCard,
                    background: t.surface,
                    border: `1px solid ${t.border}`,
                  }}
                >
                  <div
                    style={{
                      ...styles.setBadge,
                      background: `${t.primary}15`,
                      color: t.primary,
                    }}
                  >
                    <FontAwesomeIcon
                      icon={faCheck}
                      style={{ marginRight: 4 }}
                    />{" "}
                    От разработчиков
                  </div>
                  <h3
                    style={{
                      color: t.text,
                      margin: "12px 0 4px",
                      fontSize: 20,
                    }}
                  >
                    {set.title}
                  </h3>
                  <p
                    style={{
                      color: t.textSecondary,
                      margin: "0 0 16px",
                      fontSize: 14,
                    }}
                  >
                    {set.description}
                  </p>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span style={{ fontSize: 14, color: t.textSecondary }}>
                      <FontAwesomeIcon
                        icon={faLayerGroup}
                        style={{ marginRight: 4 }}
                      />
                      {set.cards_count || 0} карточек
                    </span>
                    <button
                      onClick={() => startPractice(set.id)}
                      style={{
                        ...styles.setPracticeBtn,
                        background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})`,
                      }}
                    >
                      <FontAwesomeIcon
                        icon={faPlay}
                        style={{ marginRight: 6 }}
                      />{" "}
                      Практика
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                textAlign: "center",
                padding: 40,
                color: t.textSecondary,
              }}
            >
              Готовые наборы появятся при первом запуске бэкенда
            </div>
          )}
        </section>
      )}

      {/* ===== FEATURES ===== */}
      {!practiceSet && (
        <section
          style={{ ...styles.section, background: t.backgroundSecondary }}
        >
          <h2 style={{ ...styles.sectionTitle, color: t.text }}>
            Возможности платформы
          </h2>
          <div style={styles.featuresGrid}>
            {[
              {
                icon: faBrain,
                title: "6 режимов тренировок",
                desc: "Practice, Quiz, Sprint, Марафон, Диктант, Сопоставление — учись как удобно",
                color: t.primary,
              },
              {
                icon: faClock,
                title: "Интервальные повторения",
                desc: "Алгоритм SM-2 напоминает повторить карточки в оптимальный момент",
                color: t.secondary,
              },
              {
                icon: faChartLine,
                title: "Полная аналитика",
                desc: "Лидерборд, еженедельные отчёты, тепловая карта, прогноз обучения",
                color: t.accent,
              },
              {
                icon: faUsers,
                title: "Друзья и чат",
                desc: "Обменивайтесь наборами, общайтесь и соревнуйтесь",
                color: t.success,
              },
              {
                icon: faPalette,
                title: "9 тем + 40+ цветов",
                desc: "Настраиваемые цвета, шрифты и плотность контента",
                color: t.warning,
              },
              {
                icon: faHeadphones,
                title: "TTS и переводчик",
                desc: "Озвучка на 100+ языках и встроенный переводчик",
                color: t.info,
              },
            ].map((f, i) => (
              <div
                key={i}
                style={{
                  ...styles.featCard,
                  background: t.surface,
                  border: `1px solid ${t.border}`,
                }}
              >
                <div
                  style={{
                    ...styles.featIcon,
                    background: `${f.color}15`,
                    color: f.color,
                  }}
                >
                  <FontAwesomeIcon icon={f.icon} style={{ fontSize: 28 }} />
                </div>
                <h3 style={{ color: t.text, margin: "0 0 6px" }}>{f.title}</h3>
                <p
                  style={{
                    color: t.textSecondary,
                    margin: 0,
                    fontSize: 14,
                    lineHeight: 1.5,
                  }}
                >
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ===== CTA ===== */}
      {!practiceSet && (
        <section style={styles.ctaSection}>
          <div
            style={{
              ...styles.ctaCard,
              background: t.surface,
              border: `1px solid ${t.border}`,
            }}
          >
            <FontAwesomeIcon
              icon={faTrophy}
              style={{ fontSize: 48, color: t.primary, marginBottom: 16 }}
            />
            <h2
              style={{
                color: t.text,
                margin: "0 0 12px",
                fontSize: 32,
                fontWeight: 700,
              }}
            >
              Готов начать?
            </h2>
            <p
              style={{
                color: t.textSecondary,
                margin: "0 0 32px",
                fontSize: 16,
                lineHeight: 1.5,
              }}
            >
              Создай аккаунт за 10 секунд и начни учить слова прямо сейчас.
            </p>
            <button
              onClick={() => setAuthMode("register")}
              style={{
                ...styles.ctaBtn,
                background: `linear-gradient(135deg, ${t.primary}, ${t.secondary})`,
              }}
            >
              Создать аккаунт
              <FontAwesomeIcon icon={faArrowRight} style={{ marginLeft: 10 }} />
            </button>
          </div>
        </section>
      )}

      {/* ===== FOOTER ===== */}
      <footer style={{ ...styles.footer, borderTop: `1px solid ${t.border}` }}>
        <p style={{ color: t.textSecondary, fontSize: 13, margin: 0 }}>
          NeuralCards © {new Date().getFullYear()} — Тренировка памяти нового
          поколения
        </p>
      </footer>
    </div>
  );
}

const styles = {
  wrapper: {
    fontFamily:
      "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  topBar: { position: "sticky", top: 0, zIndex: 100 },
  topBarInner: {
    maxWidth: 1200,
    margin: "0 auto",
    padding: "12px 20px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  topBtn: {
    padding: "8px 20px",
    borderRadius: 8,
    border: "2px solid var(--nt-border, #e0e0e0)",
    background: "transparent",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: 14,
  },
  topBtnPrimary: {
    padding: "8px 20px",
    borderRadius: 8,
    border: "none",
    color: "#fff",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: 14,
  },
  hero: { padding: "80px 20px" },
  heroInner: { maxWidth: 800, margin: "0 auto", textAlign: "center" },
  heroBadge: {
    display: "inline-block",
    padding: "8px 20px",
    borderRadius: 20,
    background: "var(--nt-primary, #3498db)15",
    border: "1px solid var(--nt-primary, #3498db)30",
    color: "var(--nt-primary, #3498db)",
    fontSize: 14,
    fontWeight: 500,
    marginBottom: 24,
  },
  ctaBtn: {
    padding: "16px 32px",
    borderRadius: 12,
    border: "none",
    color: "#fff",
    fontSize: 18,
    fontWeight: 700,
    cursor: "pointer",
    boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
  },
  section: { padding: "80px 20px", maxWidth: 1200, margin: "0 auto" },
  sectionTitle: {
    fontSize: "clamp(28px, 4vw, 40px)",
    fontWeight: 700,
    textAlign: "center",
    marginBottom: 40,
  },
  setsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: 20,
  },
  setCard: { borderRadius: 16, padding: 24, position: "relative" },
  setBadge: {
    display: "inline-block",
    padding: "4px 12px",
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 600,
  },
  setPracticeBtn: {
    padding: "10px 20px",
    borderRadius: 10,
    border: "none",
    color: "#fff",
    fontWeight: 600,
    fontSize: 14,
    cursor: "pointer",
  },
  featuresGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
    gap: 20,
  },
  featCard: { borderRadius: 16, padding: 28 },
  featIcon: {
    width: 60,
    height: 60,
    borderRadius: 14,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  practiceSection: { padding: "60px 20px" },
  practiceContainer: { maxWidth: 600, margin: "0 auto" },
  practiceHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  backBtn: {
    background: "none",
    border: "none",
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 500,
    display: "flex",
    alignItems: "center",
  },
  progressBg: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 32,
  },
  progressFill: { height: "100%", borderRadius: 3, transition: "width 0.3s" },
  cardArea: { perspective: 1000, marginBottom: 24 },
  flashcard: {
    minHeight: 260,
    borderRadius: 20,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "transform 0.5s",
    transformStyle: "preserve-3d",
    padding: 32,
  },
  cardFace: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    backfaceVisibility: "hidden",
    width: "100%",
  },
  actionBtns: { display: "flex", gap: 16, justifyContent: "center" },
  actionBtn: {
    padding: "14px 32px",
    borderRadius: 12,
    fontWeight: 700,
    fontSize: 16,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  doneCard: {
    maxWidth: 400,
    margin: "0 auto",
    borderRadius: 20,
    padding: "48px 32px",
    textAlign: "center",
  },
  doneBtn: {
    padding: "14px 28px",
    borderRadius: 12,
    fontWeight: 600,
    fontSize: 15,
    cursor: "pointer",
    border: "none",
  },
  ctaSection: {
    padding: "80px 20px",
    display: "flex",
    justifyContent: "center",
  },
  ctaCard: {
    textAlign: "center",
    borderRadius: 24,
    padding: "60px 40px",
    maxWidth: 500,
    width: "100%",
  },
  footer: { padding: "24px 20px", textAlign: "center" },
};
