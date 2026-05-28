import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTheme } from "../../contexts/ThemeContext";
import { useToast } from "../../contexts/ToastContext";
import TrainingSettingsModal from "../../components/common/TrainingSettingsModal";
import KeyboardShortcutsModal from "../../components/common/KeyboardShortcutsModal";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { trainingApi } from "../../features/training/api/trainingApi";
import PageShell from "../../components/layout/PageShell";
import {
  faBolt,
  faRocket,
  faTrophy,
  faFire,
  faDumbbell,
  faRotateRight,
  faCheck,
  faXmark,
  faChartBar,
  faClock,
  faGear,
  faLayerGroup,
  faEye,
  faArrowLeft,
  faKeyboard,
} from "../../utils/icons";

const SPRINT_DURATIONS = [30, 60, 90, 120]; // Доступные длительности в секундах

export default function SprintPage() {
  const { setId } = useParams();
  const navigate = useNavigate();
  const { currentTheme } = useTheme();
  const toast = useToast();
  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [timeLeft, setTimeLeft] = useState(SPRINT_DURATIONS[1]); // Default 60 seconds
  const [initialTime, setInitialTime] = useState(SPRINT_DURATIONS[1]);
  const [score, setScore] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [gameStarted, setGameStarted] = useState(false);
  const [showKeyboardHint, setShowKeyboardHint] = useState(false);
  const timerRef = useRef(null);
  
  // Combo system - серия правильных ответов
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  
  // Speed bonus - бонус за скорость ответа
  const [speedBonus, setSpeedBonus] = useState(0);
  
  // Training session ID
  const [sessionId, setSessionId] = useState(null);
  
  // Время начала текущего вопроса (для расчета скорости)
  const [questionStartTime, setQuestionStartTime] = useState(null);

  const loadSession = React.useCallback(async () => {
    try {
      console.log("🚀 Создание спринт сессии для setId:", setId);
      
      // Создаем спринт сессию
      const sessionResponse = await trainingApi.createSprintSession(
        parseInt(setId),
      );
      
      console.log("✅ Ответ от API:", sessionResponse.data);
      
      setSessionId(sessionResponse.data.session_id);

      const cardsData = sessionResponse.data.cards;
      const loadedCards = cardsData.sort(() => 0.5 - Math.random());
      setCards(loadedCards);
      
      console.log(`📊 Загружено ${loadedCards.length} карточек, sessionId: ${sessionResponse.data.session_id}`);

      if (loadedCards.length === 0) {
        setCompleted(true);
      }
    } catch (error) {
      console.error("❌ Error loading sprint session:", error);
      console.error("Error response:", error.response?.data);
      toast.error("Ошибка загрузки сессии: " + (error.response?.data?.detail || error.message));
      navigate("/card-sets");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setId, navigate]); // toast стабилен

  const completeSprint = React.useCallback(async () => {
    clearInterval(timerRef.current);

    try {
      await trainingApi.completeSession(sessionId);
      setCompleted(true);
      // Уведомляем Dashboard об обновлении данных
      window.dispatchEvent(new Event("trainingCompleted"));
    } catch (error) {
      console.error("Error completing session:", error);
    }
  }, [sessionId]);

  // Refs для стабильного интервала (не пересоздаётся при каждом тике)
  const completedRef = useRef(completed);
  const completeSprintRef = useRef(completeSprint);
  useEffect(() => {
    completedRef.current = completed;
  }, [completed]);
  useEffect(() => {
    completeSprintRef.current = completeSprint;
  }, [completeSprint]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (!gameStarted || completed) return;
    if (timeLeft <= 0) return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          completeSprintRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameStarted, completed]); // timeLeft обновляется через setState callback

  // Keyboard shortcuts handler
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!gameStarted || completed) return;

      switch(e.key) {
        case ' ':
        case 'Enter':
          e.preventDefault();
          if (!showAnswer) {
            handleShowAnswer();
          }
          break;
        case '1':
          e.preventDefault();
          if (showAnswer) {
            handleSelfAssessment(false);
          }
          break;
        case '2':
          e.preventDefault();
          if (showAnswer) {
            handleSelfAssessment(true);
          }
          break;
        case 'Escape':
          e.preventDefault();
          setShowKeyboardHint(false);
          break;
        case '?':
          e.preventDefault();
          setShowKeyboardHint(prev => !prev);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, completed, showAnswer]);

  const startGame = () => {
    setGameStarted(true);
    setQuestionStartTime(Date.now());
  };

  const handleShowAnswer = () => {
    setShowAnswer(true);
  };

  const handleSelfAssessment = async (knewIt) => {
    if (!gameStarted) return;

    // Рассчитываем бонус за скорость (чем быстрее ответил, тем больше бонус)
    const timeSpent = questionStartTime ? (Date.now() - questionStartTime) / 1000 : 0;
    let speedPoints = 0;
    
    if (knewIt) {
      // Бонус за скорость: максимум 10 очков если ответил за <2 секунды
      if (timeSpent < 2) {
        speedPoints = 10;
      } else if (timeSpent < 5) {
        speedPoints = 7;
      } else if (timeSpent < 10) {
        speedPoints = 5;
      } else {
        speedPoints = 3;
      }
      
      // Увеличиваем combo
      const newCombo = combo + 1;
      setCombo(newCombo);
      setMaxCombo(prev => Math.max(prev, newCombo));
      
      // Бонус за комбо
      const comboBonus = Math.min(newCombo * 2, 20); // максимум +20 за комбо
      
      // Добавляем очки
      const totalPoints = speedPoints + comboBonus;
      setScore(score + totalPoints);
      setSpeedBonus(totalPoints);
      
      // Бонусное время за правильный ответ (+1 секунда)
      setTimeLeft((prev) => Math.min(prev + 1, initialTime));
    } else {
      // Сбрасываем combo при ошибке
      setCombo(0);
      setSpeedBonus(0);
      setIncorrectCount(incorrectCount + 1);
    }

    setAnswered(answered + 1);

    try {
      await trainingApi.submitAnswer(sessionId, "", knewIt);
    } catch (error) {
      console.error("Error submitting answer:", error);
    }

    // Переход к следующей карточке
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowAnswer(false);
      setQuestionStartTime(Date.now());
    } else {
      // Карточки закончились - перемешиваем и продолжаем
      const shuffled = [...cards].sort(() => 0.5 - Math.random());
      setCards(shuffled);
      setCurrentIndex(0);
      setShowAnswer(false);
      setQuestionStartTime(Date.now());
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <PageShell currentTheme={currentTheme}>
        <div style={{ textAlign: "center", padding: "40px", color: currentTheme.text }}>
          Загрузка спринта...
        </div>
      </PageShell>
    );
  }

  if (!gameStarted && !completed) {
    return (
      <PageShell currentTheme={currentTheme} showBackButton backTo="/card-sets" backText="Назад">
        <div style={styles.startContainer}>
          <div style={styles.startCard}>
            <h1 style={styles.title}>
              <FontAwesomeIcon icon={faBolt} style={{ marginRight: "8px", fontSize: "32px" }} />
              Sprint Mode
            </h1>
            <p style={styles.description}>
              Проверьте свои знания на скорость! Отвечайте быстро и точно.
            </p>

            {/* Duration selector */}
            <div style={styles.durationSelector}>
              <label style={styles.durationLabel}>Выберите длительность:</label>
              <div style={styles.durationButtons}>
                {SPRINT_DURATIONS.map((duration) => (
                  <button
                    key={duration}
                    onClick={() => {
                      setTimeLeft(duration);
                      setInitialTime(duration);
                    }}
                    style={{
                      ...styles.durationBtn,
                      background: timeLeft === duration 
                        ? currentTheme.primary 
                        : `${currentTheme.primary}15`,
                      color: timeLeft === duration ? "#fff" : currentTheme.primary,
                      fontWeight: timeLeft === duration ? "700" : "500",
                    }}
                  >
                    {duration}с
                  </button>
                ))}
              </div>
            </div>

            <div style={styles.rules}>
              <h3>📋 Как играть:</h3>
              <ul>
                <li>Вам показывается <strong>только вопрос</strong></li>
                <li>Вспомните ответ и нажмите "Показать ответ"</li>
                <li>Оцените себя: "Знал" или "Не знал"</li>
                <li>Чем быстрее отвечаете - тем больше очков ⚡</li>
                <li>Серия правильных ответов = Combo 🔥 (до +20 бонуса)</li>
                <li>+1 секунда за каждый правильный ответ ⏱️</li>
              </ul>
            </div>

            <div style={styles.stats}>
              <div style={styles.statItem}>
                <span style={styles.statValue}>{cards.length}</span>
                <span style={styles.statLabel}>Карточек</span>
              </div>
              <div style={styles.statItem}>
                <span style={styles.statValue}>{timeLeft}с</span>
                <span style={styles.statLabel}>Время</span>
              </div>
            </div>

            <button onClick={startGame} style={styles.startButton}>
              <FontAwesomeIcon icon={faRocket} style={{ marginRight: "6px" }} />
              Начать спринт!
            </button>
          </div>
        </div>
      </PageShell>
    );
  }

  if (completed) {
    const accuracy = answered > 0 ? Math.round((score / (answered * 10)) * 100) : 0;
    const avgSpeed = answered > 0 ? (initialTime / answered).toFixed(1) : 0;

    return (
      <PageShell currentTheme={currentTheme} showBackButton backTo="/card-sets" backText="Назад">
        <div style={styles.completeContainer}>
          <div style={styles.completeCard}>
            <h1 style={styles.completeTitle}>
              {maxCombo >= 10 ? (
                <>
                  <FontAwesomeIcon icon={faTrophy} style={{ marginRight: "8px" }} />
                  Легенда! 🏆
                </>
              ) : maxCombo >= 5 ? (
                <>
                  <FontAwesomeIcon icon={faFire} style={{ marginRight: "8px" }} />
                  Мастер комбо! 🔥
                </>
              ) : score > 50 ? (
                <>
                  <FontAwesomeIcon icon={faDumbbell} style={{ marginRight: "8px" }} />
                  Отличный результат! 💪
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faChartBar} style={{ marginRight: "8px" }} />
                  Хорошая попытка! 👍
                </>
              )}
            </h1>

            <div style={styles.mainStat}>
              <span style={styles.bigScore}>{score}</span>
              <span style={styles.bigLabel}>очков набрано</span>
            </div>

            <div style={styles.stats}>
              <div style={styles.statItem}>
                <span style={{ ...styles.statValue, color: "#2ecc71" }}>
                  {answered}
                </span>
                <span style={styles.statLabel}>Ответов</span>
              </div>
              <div style={styles.statItem}>
                <span style={{ ...styles.statValue, color: "#f39c12" }}>
                  {maxCombo}x
                </span>
                <span style={styles.statLabel}>Макс. комбо</span>
              </div>
              <div style={styles.statItem}>
                <span style={{ ...styles.statValue, color: "#3498db" }}>
                  {avgSpeed}с
                </span>
                <span style={styles.statLabel}>Средняя скорость</span>
              </div>
              <div style={styles.statItem}>
                <span style={{ ...styles.statValue, color: "#9b59b6" }}>
                  {formatTime(initialTime)}
                </span>
                <span style={styles.statLabel}>Время игры</span>
              </div>
            </div>

            <div style={styles.actions}>
              <button
                onClick={() => navigate("/card-sets")}
                style={styles.button}
              >
                К наборам
              </button>
              <button
                onClick={() => window.location.reload()}
                style={styles.buttonPrimary}
              >
                <FontAwesomeIcon icon={faRotateRight} style={{ marginRight: "6px" }} />
                Ещё раз
              </button>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  const currentCard = cards[currentIndex];
  const timePercent = (timeLeft / initialTime) * 100;
  const timeColor = timeLeft > 30 ? "#2ecc71" : timeLeft > 10 ? "#f39c12" : "#e74c3c";

  return (
    <PageShell currentTheme={currentTheme} showBackButton backTo="/card-sets" backText="Назад">
      <div style={styles.header}>
        <div style={styles.headerTop}>
          <h1 style={styles.pageTitle}>
            <FontAwesomeIcon icon={faBolt} style={{ marginRight: "8px" }} />
            Sprint
          </h1>
          <div style={styles.headerControls}>
            <KeyboardShortcutsModal
              isOpen={showKeyboardHint}
              onClose={() => setShowKeyboardHint(false)}
              currentTheme={currentTheme}
            />
            
            <button
              onClick={() => setShowKeyboardHint(true)}
              style={{
                ...styles.headerIconBtn,
                background: showKeyboardHint ? currentTheme.primary : `${currentTheme.primary}15`,
                color: showKeyboardHint ? "#fff" : currentTheme.primary,
              }}
              title={showKeyboardHint ? "Скрыть подсказки" : "Показать подсказки"}
            >
              <FontAwesomeIcon icon={faKeyboard} />
            </button>

            <TrainingSettingsModal
              mode="sprint"
              currentTheme={currentTheme}
              trigger={
                <button
                  style={{
                    ...styles.headerIconBtn,
                    background: `${currentTheme.primary}15`,
                    color: currentTheme.primary,
                  }}
                  title="Настройки тренировки"
                >
                  <FontAwesomeIcon icon={faGear} />
                </button>
              }
            />
            <span style={styles.scoreCorrect}>{score}</span>
            <span style={styles.scoreIncorrect}>{incorrectCount}</span>
            <span style={{ ...styles.timerBadge, color: timeColor }}>
              <FontAwesomeIcon icon={faClock} style={{ marginRight: "6px" }} />
              {formatTime(timeLeft)}
            </span>
          </div>
        </div>

        {/* Combo display */}
        {combo >= 2 && (
          <div style={{
            ...styles.comboBadge,
            background: combo >= 10 
              ? "linear-gradient(135deg, #f39c12, #e74c3c)" 
              : combo >= 5 
                ? "linear-gradient(135deg, #3498db, #9b59b6)"
                : `${currentTheme.primary}20`,
            color: combo >= 5 ? "#fff" : currentTheme.primary,
          }}>
            <FontAwesomeIcon icon={faFire} style={{ marginRight: "4px" }} />
            x{combo}
          </div>
        )}

        {/* Time bar */}
        <div style={styles.timeBar}>
          <div
            style={{
              ...styles.timeBarFill,
              width: `${timePercent}%`,
              background: timeColor,
            }}
          />
        </div>

        {/* Live stats */}
        <div style={styles.liveStats}>
          <span>
            <FontAwesomeIcon icon={faChartBar} style={{ marginRight: "6px" }} />
            {score} очков
          </span>
          <span>
            <FontAwesomeIcon icon={faLayerGroup} style={{ marginRight: "6px" }} />
            {answered} ответов
          </span>
        </div>
      </div>

      {/* Card area */}
      <div style={styles.cardArea}>
        <div style={styles.card}>
          {!showAnswer ? (
            // Только вопрос
            <>
              <div style={styles.cardLabel}>Вопрос:</div>
              <div style={styles.cardText}>{currentCard?.front}</div>
              <button onClick={handleShowAnswer} style={styles.showAnswerButton}>
                <FontAwesomeIcon icon={faEye} style={{ marginRight: "8px" }} />
                Показать ответ
              </button>
            </>
          ) : (
            // Вопрос и ответ
            <>
              <div style={styles.cardLabel}>Вопрос:</div>
              <div style={styles.cardText}>{currentCard?.front}</div>
              
              <div style={styles.divider}></div>
              
              <div style={styles.cardLabel}>Ответ:</div>
              <div style={{ ...styles.cardText, color: "#2ecc71" }}>{currentCard?.back}</div>

              {speedBonus > 0 && (
                <div style={styles.speedBonusBadge}>
                  <FontAwesomeIcon icon={faBolt} style={{ marginRight: "6px" }} />
                  +{speedBonus} очков за скорость и комбо!
                </div>
              )}

              <div style={styles.answerButtons}>
                <button
                  onClick={() => handleSelfAssessment(false)}
                  style={{
                    ...styles.actionBtn,
                    background: "#e74c3c",
                  }}
                >
                  <FontAwesomeIcon icon={faXmark} style={{ marginRight: "8px" }} />
                  Не знал
                </button>
                <button
                  onClick={() => handleSelfAssessment(true)}
                  style={{
                    ...styles.actionBtn,
                    background: "#27ae60",
                  }}
                >
                  <FontAwesomeIcon icon={faCheck} style={{ marginRight: "8px" }} />
                  Знал!
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div style={styles.info}>
        <p>
          <FontAwesomeIcon icon={faClock} style={{ marginRight: "6px" }} />
          Отвечайте быстро для максимальных очков! +1с за правильный ответ
        </p>
      </div>
    </PageShell>
  );
}

const styles = {
  // Start screen
  startContainer: {
    minHeight: "calc(100vh - 140px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
  },
  startCard: {
    background: "var(--nt-surface, #ffffff)",
    borderRadius: "16px",
    padding: "40px",
    maxWidth: "600px",
    width: "100%",
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
    border: "1px solid var(--nt-border, #e0e0e0)",
  },
  title: {
    fontSize: "28px",
    fontWeight: "700",
    color: "var(--nt-text, #333)",
    marginBottom: "12px",
    textAlign: "center",
  },
  description: {
    fontSize: "16px",
    color: "var(--nt-text-secondary, #666)",
    textAlign: "center",
    marginBottom: "32px",
  },
  durationSelector: {
    marginBottom: "32px",
  },
  durationLabel: {
    display: "block",
    fontSize: "14px",
    fontWeight: "600",
    color: "var(--nt-text, #333)",
    marginBottom: "12px",
  },
  durationButtons: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "12px",
  },
  durationBtn: {
    padding: "12px",
    fontSize: "16px",
    fontWeight: "600",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    transition: "all 0.2s ease",
  },
  rules: {
    background: "var(--nt-background-secondary, #f8f9fa)",
    borderRadius: "12px",
    padding: "24px",
    marginBottom: "32px",
    color: "var(--nt-text, #333)",
  },
  stats: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "16px",
    marginBottom: "32px",
  },
  statItem: {
    textAlign: "center",
    padding: "16px",
    background: "var(--nt-background-secondary, #f8f9fa)",
    borderRadius: "10px",
  },
  statValue: {
    display: "block",
    fontSize: "32px",
    fontWeight: "700",
    color: "var(--nt-primary, #667eea)",
    marginBottom: "4px",
  },
  statLabel: {
    fontSize: "14px",
    color: "var(--nt-text-secondary, #666)",
  },
  startButton: {
    width: "100%",
    padding: "16px",
    fontSize: "18px",
    fontWeight: "700",
    background: "var(--nt-primary, #667eea)",
    color: "#fff",
    border: "none",
    borderRadius: "12px",
    cursor: "pointer",
    transition: "transform 0.2s ease, box-shadow 0.2s ease",
  },

  // Complete screen
  completeContainer: {
    minHeight: "calc(100vh - 140px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
  },
  completeCard: {
    background: "var(--nt-surface, #ffffff)",
    borderRadius: "16px",
    padding: "40px",
    maxWidth: "600px",
    width: "100%",
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
    border: "1px solid var(--nt-border, #e0e0e0)",
  },
  completeTitle: {
    fontSize: "28px",
    fontWeight: "700",
    color: "var(--nt-text, #333)",
    marginBottom: "32px",
    textAlign: "center",
  },
  mainStat: {
    textAlign: "center",
    marginBottom: "32px",
  },
  bigScore: {
    display: "block",
    fontSize: "56px",
    fontWeight: "700",
    background: "linear-gradient(135deg, #667eea, #764ba2)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    marginBottom: "8px",
  },
  bigLabel: {
    fontSize: "18px",
    color: "var(--nt-text-secondary, #666)",
  },
  actions: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "16px",
    marginTop: "32px",
  },
  button: {
    padding: "14px",
    fontSize: "16px",
    fontWeight: "600",
    background: "var(--nt-background-secondary, #f8f9fa)",
    color: "var(--nt-text, #333)",
    border: "2px solid var(--nt-border, #ddd)",
    borderRadius: "12px",
    cursor: "pointer",
    transition: "all 0.2s ease",
  },
  buttonPrimary: {
    padding: "14px",
    fontSize: "16px",
    fontWeight: "600",
    background: "var(--nt-primary, #667eea)",
    color: "#fff",
    border: "none",
    borderRadius: "12px",
    cursor: "pointer",
    transition: "all 0.2s ease",
  },

  // Game screen
  header: {
    maxWidth: "900px",
    margin: "0 auto",
    padding: "20px",
  },
  headerTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "16px",
  },
  pageTitle: {
    fontSize: "24px",
    fontWeight: "700",
    color: "var(--nt-text, #333)",
    margin: 0,
  },
  headerControls: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  headerIconBtn: {
    padding: "10px 14px",
    borderRadius: "10px",
    border: "none",
    cursor: "pointer",
    fontSize: "18px",
    transition: "all 0.2s ease",
  },
  scoreCorrect: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: "36px",
    height: "36px",
    padding: "0 12px",
    borderRadius: "10px",
    background: "rgba(39,174,96,0.15)",
    color: "#27ae60",
    fontWeight: "700",
    fontSize: "16px",
  },
  scoreIncorrect: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minWidth: "36px",
    height: "36px",
    padding: "0 12px",
    borderRadius: "10px",
    background: "rgba(231,76,60,0.15)",
    color: "#e74c3c",
    fontWeight: "700",
    fontSize: "16px",
  },
  timerBadge: {
    padding: "8px 16px",
    borderRadius: "20px",
    fontSize: "18px",
    fontWeight: "700",
    background: "var(--nt-surface, #ffffff)",
    border: "2px solid currentColor",
    fontFamily: "monospace",
  },
  comboBadge: {
    padding: "8px 16px",
    borderRadius: "20px",
    fontSize: "16px",
    fontWeight: "700",
    display: "inline-flex",
    alignItems: "center",
    marginBottom: "16px",
  },
  timeBar: {
    width: "100%",
    height: "12px",
    background: "var(--nt-border-light, #f0f0f0)",
    borderRadius: "8px",
    overflow: "hidden",
    marginBottom: "16px",
  },
  timeBarFill: {
    height: "100%",
    transition: "width 0.3s, background 0.3s",
  },
  liveStats: {
    display: "flex",
    gap: "24px",
    color: "var(--nt-text-secondary, #666)",
    fontSize: "16px",
    flexWrap: "wrap",
  },
  cardArea: {
    maxWidth: "900px",
    margin: "0 auto",
    padding: "0 20px 20px",
  },
  card: {
    background: "var(--nt-surface, #ffffff)",
    borderRadius: "16px",
    padding: "32px",
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
    border: "1px solid var(--nt-border, #e0e0e0)",
    minHeight: "300px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  },
  cardLabel: {
    fontSize: "14px",
    fontWeight: "600",
    color: "var(--nt-text-muted, #999)",
    marginBottom: "8px",
    textTransform: "uppercase",
    letterSpacing: "1px",
  },
  cardText: {
    fontSize: "24px",
    fontWeight: "600",
    color: "var(--nt-text, #333)",
    lineHeight: "1.4",
    marginBottom: "24px",
  },
  divider: {
    height: "2px",
    background: "var(--nt-border, #e0e0e0)",
    margin: "24px 0",
  },
  showAnswerButton: {
    width: "100%",
    padding: "16px 24px",
    fontSize: "18px",
    fontWeight: "600",
    background: "var(--nt-primary, #667eea)",
    color: "#fff",
    border: "none",
    borderRadius: "12px",
    cursor: "pointer",
    transition: "all 0.2s ease",
    marginTop: "16px",
  },
  answerButtons: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "16px",
    marginTop: "24px",
  },
  actionBtn: {
    padding: "16px 24px",
    fontSize: "16px",
    fontWeight: "600",
    color: "#fff",
    border: "none",
    borderRadius: "12px",
    cursor: "pointer",
    transition: "all 0.2s ease",
  },
  speedBonusBadge: {
    padding: "12px 16px",
    borderRadius: "10px",
    fontSize: "14px",
    fontWeight: "600",
    background: "linear-gradient(135deg, #f39c12, #e74c3c)",
    color: "#fff",
    textAlign: "center",
    marginTop: "16px",
    marginBottom: "16px",
  },
  info: {
    textAlign: "center",
    marginTop: "24px",
    color: "var(--nt-text-secondary, #666)",
    fontSize: "14px",
    maxWidth: "900px",
    margin: "24px auto 0",
    padding: "0 20px",
  },
};
