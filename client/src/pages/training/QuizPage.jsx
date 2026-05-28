import React, { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTheme } from "../../contexts/ThemeContext";
import { useToast } from "../../contexts/ToastContext";
import { loadTrainingSettings } from "../../components/common/TrainingSettings";
import TrainingSettingsModal from "../../components/common/TrainingSettingsModal";
import KeyboardShortcutsModal from "../../components/common/KeyboardShortcutsModal";
import { trainingApi } from "../../features/training/api/trainingApi";
import {
  textToSpeech,
  getTtsAudioUrl,
} from "../../features/speech/api/speechApi";
import PageShell from "../../components/layout/PageShell";
import {
  faArrowLeft,
  faCheck,
  faXmark,
  faVolumeHigh,
  faRotateRight,
  faTrophy,
  faSpinner,
  faLayerGroup,
  faGear,
  faFire,
  faKeyboard,
  faDumbbell,
  faChartBar,
} from "../../utils/icons";

export default function QuizPage() {
  const { setId } = useParams();
  const navigate = useNavigate();
  const { currentTheme } = useTheme();
  const toast = useToast();
  const audioRef = useRef(null);

  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isCorrect, setIsCorrect] = useState(null);
  const [isAnswering, setIsAnswering] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [options, setOptions] = useState([]);
  
  // Streak counter для мотивации
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);

  // Keyboard shortcuts hint - по умолчанию скрыта
  const [showKeyboardHint, setShowKeyboardHint] = useState(false);

  // Training session
  const [trainingSessionId, setTrainingSessionId] = useState(null);

  // Настройки тренировки из localStorage - реактивные
  const [trainingSettings, setTrainingSettings] = useState(loadTrainingSettings());

  // Обновляем настройки при изменении в модалке
  useEffect(() => {
    const handleStorageChange = () => {
      setTrainingSettings(loadTrainingSettings());
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('trainingSettingsChanged', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('trainingSettingsChanged', handleStorageChange);
    };
  });

  const loadCards = useCallback(async () => {
    try {
      // Создаём TrainingSession для статистики
      const sessionResponse = await trainingApi.createSession({
        card_set_id: parseInt(setId),
        mode: "quiz",
      });
      setTrainingSessionId(sessionResponse.data.id);

      const response = await trainingApi.createPracticeSession(setId);
      let cardsData = response.data.cards;
      
      if (!cardsData || cardsData.length < 4) {
        toast.error("Для режима квиза нужно минимум 4 карточки");
        navigate(-1);
        return;
      }
      
      // Перемешиваем карточки если включено в настройках
      if (trainingSettings.shuffleCards) {
        cardsData = [...cardsData].sort(() => Math.random() - 0.5);
      }
      
      setCards(cardsData);
      setTotal(cardsData.length);
      generateOptions(cardsData, 0);
    } catch (error) {
      console.error("Error loading quiz:", error);
      navigate(-1);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setId, navigate, trainingSettings.shuffleCards]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  // Keyboard shortcuts handler
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (finished || isAnswering) return;

      switch(e.key) {
        case '1':
        case '2':
        case '3':
        case '4':
          const optionIndex = parseInt(e.key) - 1;
          if (optionIndex >= 0 && optionIndex < options.length) {
            handleAnswer(options[optionIndex]);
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
  }, [options, finished, isAnswering]);

  const generateOptions = (allCards, currentIdx) => {
    const correctCard = allCards[currentIdx];
    const wrongCards = allCards.filter((_, i) => i !== currentIdx);

    // Перемешиваем и берём 3 неправильных
    const shuffled = wrongCards.sort(() => Math.random() - 0.5).slice(0, 3);
    const allOptions = [...shuffled, correctCard].sort(
      () => Math.random() - 0.5,
    );

    setOptions(allOptions);
    
    // Авто-чтение лицевой стороны (вопроса) если включено в настройках
    if (trainingSettings.autoReadTTS && trainingSettings.playFront && correctCard?.front) {
      setTimeout(() => {
        handleTTS(correctCard.front, correctCard.front_lang || "ru");
      }, 300);
    }
  };

  const handleAnswer = async (optionCard) => {
    if (isAnswering) return;
    setIsAnswering(true);

    const correct = optionCard.id === cards[currentIndex].id;
    setIsCorrect(correct);
    setSelectedAnswer(optionCard.id);

    if (correct) {
      setScore((prev) => prev + 1);
      // Увеличиваем streak
      setStreak(prev => {
        const newStreak = prev + 1;
        setMaxStreak(max => Math.max(max, newStreak));
        return newStreak;
      });
    } else {
      // Сбрасываем streak при ошибке
      setStreak(0);
      setIncorrectCount(prev => prev + 1);
    }

    // Отправляем ответ на сервер для статистики
    if (trainingSessionId) {
      try {
        await trainingApi.submitAnswer(trainingSessionId, "", correct);
      } catch (error) {
        console.error("Error submitting quiz answer:", error);
      }
    }

    // Авто-чтение обратной стороны (ответа) если включено в настройках
    if (trainingSettings.autoReadTTS && trainingSettings.playBack && cards[currentIndex]?.back) {
      await handleTTS(cards[currentIndex].back, cards[currentIndex].back_lang || "ru");
    } else {
      // Если TTS не включен, просто ждем 800ms
      await new Promise(resolve => setTimeout(resolve, 800));
    }
    
    const nextIdx = currentIndex + 1;
    if (nextIdx >= cards.length) {
      setFinished(true);
      // Завершаем тренировку
      if (trainingSessionId) {
        trainingApi
          .completeSession(trainingSessionId)
          .then(() => {
            window.dispatchEvent(new Event("trainingCompleted"));
          })
          .catch((err) =>
            console.error("Error completing quiz session:", err),
          );
      }
    } else {
      setCurrentIndex(nextIdx);
      generateOptions(cards, nextIdx);
      setSelectedAnswer(null);
      setIsCorrect(null);
    }
    setIsAnswering(false);
  };

  const handleTTS = async (text, lang = "ru") => {
    if (!text?.trim()) return;
    setTtsLoading(true);

    // Останавливаем предыдущее воспроизведение
    stopTTS();

    return new Promise((resolve) => {
      textToSpeech(text, lang)
        .then(async (result) => {
          if (result.audio_url === "browser-synthesis") {
            setTtsPlaying(true);
            // Ждем завершения speechSynthesis
            const checkSpeaking = () => {
              if (!window.speechSynthesis.speaking) {
                setTtsPlaying(false);
                resolve();
              } else {
                setTimeout(checkSpeaking, 200);
              }
            };
            checkSpeaking();
            return;
          }

          const url = getTtsAudioUrl(result.audio_url);
          const audio = new Audio(url);
          audioRef.current = audio;
          
          audio.onended = () => {
            setTtsPlaying(false);
            audioRef.current = null;
            resolve();
          };
          audio.onerror = () => {
            setTtsPlaying(false);
            audioRef.current = null;
            resolve();
          };
          setTtsPlaying(true);
          await audio.play();
        })
        .catch((err) => {
          console.error("TTS error:", err);
          setTtsLoading(false);
          resolve();
        })
        .finally(() => {
          setTtsLoading(false);
        });
    });
  };

  const stopTTS = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setTtsPlaying(false);
    setTtsLoading(false);
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setScore(0);
    setIncorrectCount(0);
    setStreak(0);
    setMaxStreak(0);
    setFinished(false);
    setSelectedAnswer(null);
    setIsCorrect(null);
    setIsAnswering(false);
    generateOptions(cards, 0);
  };

  if (loading) {
    return (
      <PageShell currentTheme={currentTheme}>
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            color: currentTheme.text,
          }}
        >
          Загрузка квиза...
        </div>
      </PageShell>
    );
  }

  if (finished) {
    const accuracy = total > 0 ? Math.round((score / total) * 100) : 0;

    return (
      <PageShell currentTheme={currentTheme} showBackButton backTo="/card-sets" backText="Назад">
        <div style={styles.completeContainer}>
          <div style={styles.completeCard}>
            <h1 style={styles.completeTitle}>
              {accuracy >= 90 ? (
                <>
                  <FontAwesomeIcon icon={faTrophy} style={{ marginRight: "8px" }} />
                  Превосходно! 🏆
                </>
              ) : accuracy >= 70 ? (
                <>
                  <FontAwesomeIcon icon={faFire} style={{ marginRight: "8px" }} />
                  Отличная работа! 🔥
                </>
              ) : accuracy >= 50 ? (
                <>
                  <FontAwesomeIcon icon={faDumbbell} style={{ marginRight: "8px" }} />
                  Хороший результат! 💪
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faChartBar} style={{ marginRight: "8px" }} />
                  Продолжайте тренироваться! 👍
                </>
              )}
            </h1>

            <div style={styles.mainStat}>
              <span style={styles.bigScore}>{accuracy}%</span>
              <span style={styles.bigLabel}>точность ответов</span>
            </div>

            <div style={styles.stats}>
              <div style={styles.statItem}>
                <span style={{ ...styles.statValue, color: "#2ecc71" }}>
                  {score}
                </span>
                <span style={styles.statLabel}>Правильно</span>
              </div>
              <div style={styles.statItem}>
                <span style={{ ...styles.statValue, color: "#e74c3c" }}>
                  {incorrectCount}
                </span>
                <span style={styles.statLabel}>Ошибки</span>
              </div>
              <div style={styles.statItem}>
                <span style={{ ...styles.statValue, color: "#f39c12" }}>
                  {maxStreak}x
                </span>
                <span style={styles.statLabel}>Макс. серия</span>
              </div>
              <div style={styles.statItem}>
                <span style={{ ...styles.statValue, color: "#9b59b6" }}>
                  {total}
                </span>
                <span style={styles.statLabel}>Всего вопросов</span>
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
                onClick={handleRestart}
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
  if (!currentCard) return null;

  const progress = total > 0 ? (currentIndex / total) * 100 : 0;

  return (
    <PageShell currentTheme={currentTheme}>
      <div style={styles.container}>
        {/* Шапка */}
        <div style={styles.header}>
          <button onClick={() => navigate(-1)} style={styles.backBtn}>
            <FontAwesomeIcon icon={faArrowLeft} />
          </button>

          <div style={styles.progressInfo}>
            <div style={styles.progressRow}>
              <FontAwesomeIcon
                icon={faLayerGroup}
                style={styles.progressIcon}
              />
              <span style={styles.progressText}>
                {currentIndex + 1} / {total}
              </span>
            </div>
            <div style={styles.progressBar}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${progress}%`,
                  background: currentTheme.primary,
                }}
              />
            </div>
          </div>

          <div style={styles.headerRight}>
            {/* Streak counter */}
            {streak > 0 && (
              <div style={{
                ...styles.streakBadge,
                background: streak >= 5 ? "linear-gradient(135deg, #f39c12, #e74c3c)" : `${currentTheme.primary}20`,
                color: streak >= 5 ? "#fff" : currentTheme.primary,
              }}>
                <FontAwesomeIcon icon={faFire} style={{ marginRight: "4px" }} />
                {streak}
              </div>
            )}
            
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
              mode="quiz"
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
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleTTS(currentCard.front, currentCard.front_lang || "ru");
              }}
              disabled={ttsLoading}
              style={{
                ...styles.headerIconBtn,
                background: ttsPlaying
                  ? `${currentTheme.success}30`
                  : `${currentTheme.primary}15`,
                color: ttsPlaying ? currentTheme.success : currentTheme.primary,
              }}
              title="Озвучить вопрос"
            >
              <FontAwesomeIcon
                icon={ttsLoading ? faSpinner : faVolumeHigh}
                spin={ttsLoading}
              />
            </button>
            <span style={styles.scoreCorrect}>{score}</span>
            <span style={styles.scoreIncorrect}>{incorrectCount}</span>
          </div>
        </div>

        {/* Вопрос */}
        <div style={styles.questionArea}>
          <div style={styles.questionLabel}>Вопрос</div>
          <div style={styles.questionText}>{currentCard.front}</div>
        </div>

        {/* Варианты ответов */}
        <div style={styles.optionsArea}>
          {options.map((option, idx) => {
            const isSelected = selectedAnswer === option.id;
            const isCorrectOption = option.id === currentCard.id;
            const showResult = selectedAnswer !== null;

            let bgColor = currentTheme.backgroundSecondary || "#f5f5f5";
            let borderColor = currentTheme.border || "#e0e0e0";
            let textColor = currentTheme.text || "#333";

            if (showResult) {
              if (isCorrectOption) {
                bgColor = "rgba(39,174,96,0.15)";
                borderColor = "#27ae60";
                textColor = "#27ae60";
              } else if (isSelected && !isCorrect) {
                bgColor = "rgba(231,76,60,0.15)";
                borderColor = "#e74c3c";
                textColor = "#e74c3c";
              }
            }

            return (
              <button
                key={option.id}
                onClick={() => handleAnswer(option)}
                disabled={isAnswering}
                style={{
                  ...styles.optionBtn,
                  background: bgColor,
                  borderColor,
                  color: textColor,
                  opacity: isAnswering ? 0.7 : 1,
                  cursor: isAnswering ? "not-allowed" : "pointer",
                  transform: showResult && trainingSettings.flipAnimation 
                    ? (isCorrectOption ? 'scale(1.02)' : (isSelected ? 'scale(0.98)' : 'scale(1)'))
                    : 'scale(1)',
                  transition: trainingSettings.flipAnimation ? 'all 0.3s ease' : 'none',
                }}
              >
                <span style={styles.optionLetter}>
                  {String.fromCharCode(65 + idx)}
                </span>
                <span style={styles.optionText}>{option.back}</span>
                {showResult && isCorrectOption && (
                  <FontAwesomeIcon
                    icon={faCheck}
                    style={{ color: "#27ae60", marginLeft: "8px" }}
                  />
                )}
                {showResult && isSelected && !isCorrect && (
                  <FontAwesomeIcon
                    icon={faXmark}
                    style={{ color: "#e74c3c", marginLeft: "8px" }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </PageShell>
  );
}

const styles = {
  container: {
    maxWidth: "700px",
    margin: "0 auto",
    padding: "20px 0",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "24px",
    padding: "0 4px",
    gap: "12px",
    flexWrap: "wrap",
  },
  backBtn: {
    width: "40px",
    height: "40px",
    border: "none",
    borderRadius: "10px",
    background: "rgba(0,0,0,0.06)",
    color: "#666",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "16px",
    fontWeight: "600",
  },
  progressInfo: {
    flex: 1,
    margin: "0 12px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
    minWidth: "150px",
  },
  progressRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  progressIcon: {
    fontSize: "14px",
    color: "#999",
  },
  progressText: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#666",
  },
  progressBar: {
    width: "100%",
    height: "6px",
    background: "#eee",
    borderRadius: "3px",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: "3px",
    transition: "width 0.3s ease",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  },
  headerIconBtn: {
    width: "36px",
    height: "36px",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "15px",
    fontWeight: "600",
    transition: "all 0.2s",
  },
  scoreCorrect: {
    padding: "6px 12px",
    background: "rgba(39,174,96,0.15)",
    color: "#27ae60",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: "700",
  },
  scoreIncorrect: {
    padding: "6px 12px",
    background: "rgba(231,76,60,0.15)",
    color: "#e74c3c",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: "700",
  },
  questionArea: {
    background: "#fff",
    borderRadius: "16px",
    border: "3px solid var(--nt-border, #e0e0e0)",
    padding: "28px",
    marginBottom: "20px",
    textAlign: "center",
  },
  questionLabel: {
    fontSize: "13px",
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: "1.5px",
    color: "#999",
    marginBottom: "12px",
  },
  questionText: {
    fontSize: "22px",
    fontWeight: "600",
    color: "#333",
    lineHeight: "1.5",
  },
  optionsArea: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  optionBtn: {
    display: "flex",
    alignItems: "center",
    padding: "16px 18px",
    border: "3px solid",
    borderRadius: "12px",
    background: "#fff",
    cursor: "pointer",
    transition: "all 0.2s",
    textAlign: "left",
  },
  optionLetter: {
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    background: "rgba(0,0,0,0.06)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "14px",
    fontWeight: "700",
    color: "#666",
    flexShrink: 0,
    marginRight: "14px",
  },
  optionText: {
    flex: 1,
    fontSize: "16px",
    fontWeight: "600",
  },
  // Streak badge
  streakBadge: {
    padding: "8px 14px",
    borderRadius: "24px",
    fontSize: "15px",
    fontWeight: "700",
    display: "flex",
    alignItems: "center",
    gap: "6px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
  },
  // Finish
  finishContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "calc(100vh - 160px)",
    padding: "20px",
  },
  finishCard: {
    padding: "40px",
    borderRadius: "20px",
    textAlign: "center",
    maxWidth: "500px",
    width: "100%",
    border: `3px solid var(--nt-border, #e0e0e0)`,
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
  },
  finishIcon: {
    fontSize: "64px",
    color: "#f1c40f",
    marginBottom: "20px",
  },
  finishStats: {
    display: "flex",
    justifyContent: "center",
    gap: "28px",
    marginBottom: "32px",
  },
  finishStat: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
  },
  finishStatValue: {
    fontSize: "36px",
    fontWeight: "bold",
  },
  finishStatLabel: {
    fontSize: "13px",
    fontWeight: "600",
    color: "#666",
  },
  finishActions: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  finishBtn: {
    padding: "14px 20px",
    border: "none",
    borderRadius: "12px",
    fontSize: "16px",
    fontWeight: "700",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  // Complete screen styles (from Sprint)
  completeContainer: {
    minHeight: "calc(100vh - 140px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
  },
  completeCard: {
    background: "#ffffff",
    borderRadius: "16px",
    padding: "40px",
    maxWidth: "600px",
    width: "100%",
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
    border: "1px solid #e0e0e0",
  },
  completeTitle: {
    fontSize: "28px",
    fontWeight: "700",
    color: "#333",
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
    color: "#666",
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
    background: "#f8f9fa",
    borderRadius: "10px",
  },
  statValue: {
    display: "block",
    fontSize: "32px",
    fontWeight: "700",
    color: "#667eea",
    marginBottom: "4px",
  },
  statLabel: {
    fontSize: "14px",
    color: "#666",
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
    background: "#f8f9fa",
    color: "#333",
    border: "2px solid #ddd",
    borderRadius: "12px",
    cursor: "pointer",
    transition: "all 0.2s ease",
  },
  buttonPrimary: {
    padding: "14px",
    fontSize: "16px",
    fontWeight: "600",
    background: "#667eea",
    color: "#fff",
    border: "none",
    borderRadius: "12px",
    cursor: "pointer",
    transition: "transform 0.2s ease, box-shadow 0.2s ease",
  },
};

