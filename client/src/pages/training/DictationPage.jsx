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
  faKeyboard,
  faGear,
  faFire,
  faDumbbell,
  faChartBar,
} from "../../utils/icons";

export default function DictationPage() {
  const { setId } = useParams();
  const navigate = useNavigate();
  const { currentTheme } = useTheme();
  const toast = useToast();

  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState(null); // { isCorrect, correctAnswer }
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [ttsUrl, setTtsUrl] = useState(null);

  // Keyboard shortcuts hint - по умолчанию скрыта
  const [showKeyboardHint, setShowKeyboardHint] = useState(false);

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

  // Training session
  const [sessionId, setSessionId] = useState(null);

  const inputRef = useRef(null);
  const audioRef = useRef(null);

  const loadCards = useCallback(async () => {
    try {
      // Create dictation session
      try {
        const sessionResponse = await trainingApi.createDictationSession(
          parseInt(setId),
        );
        setSessionId(sessionResponse.data.id);
      } catch (sessionError) {
        console.warn("Could not create dictation session:", sessionError);
      }

      const response = await trainingApi.createPracticeSession(setId);
      let cardsData = response.data.cards;
      if (!cardsData || cardsData.length === 0) {
        navigate(-1);
        return;
      }
      
      // Перемешиваем карточки если включено в настройках
      if (trainingSettings.shuffleCards) {
        cardsData = [...cardsData].sort(() => Math.random() - 0.5);
      }
      
      setCards(cardsData);
    } catch (error) {
      console.error("Error loading dictation:", error);
      const status = error.response?.status;
      const detail = error.response?.data?.detail;
      if (status === 404) {
        toast.error(
          `Эндпоинт не найден (404). Проверьте что бэкенд запущен. ${detail || error.message}`,
        );
      } else if (status === 401) {
        toast.error("Сессия истекла. Войдите заново.");
        navigate("/auth/login");
      } else {
        toast.error(`Ошибка загрузки диктанта: ${detail || error.message}`);
      }
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }, [setId, navigate]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  // Keyboard shortcuts handler
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Разрешаем клавиши даже при фокусе на input для некоторых действий
      if (finished || isSubmitting) return;

      switch(e.key) {
        case 'Enter':
          // Enter отправляет ответ если есть текст и нет feedback
          if (e.target.tagName === 'INPUT' && answer.trim() && !feedback) {
            e.preventDefault();
            handleSubmit(e);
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
  }, [finished, isSubmitting, answer, feedback]);

  // Focus input on card change
  useEffect(() => {
    if (inputRef.current && !feedback) {
      inputRef.current.focus();
    }
  }, [currentIndex, feedback]);

  const currentCard = cards[currentIndex];
  const totalCards = cards.length;
  const answered = currentIndex;
  const progress = totalCards > 0 ? (answered / totalCards) * 100 : 0;

  const handleTTS = useCallback(async () => {
    if (!currentCard?.front?.trim()) return;
    setTtsLoading(true);
    setTtsUrl(null);

    return new Promise((resolve) => {
      textToSpeech(currentCard.front, currentCard.front_lang || "ru")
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
          setTtsUrl(url);
          setTtsPlaying(true);
          
          if (audioRef.current) {
            audioRef.current.src = url;
            audioRef.current.onended = () => {
              setTtsPlaying(false);
              resolve();
            };
            audioRef.current.onerror = () => {
              setTtsPlaying(false);
              resolve();
            };
            await audioRef.current.play();
          } else {
            resolve();
          }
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
  }, [currentCard]);

  // Auto-play TTS when card changes
  useEffect(() => {
    if (currentCard && !feedback && trainingSettings.autoReadTTS && trainingSettings.playFront) {
      handleTTS();
    }
  }, [currentIndex, currentCard, feedback, handleTTS, trainingSettings.autoReadTTS, trainingSettings.playFront]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!answer.trim() || isSubmitting || !currentCard) return;

    setIsSubmitting(true);

    const userAnswer = answer.trim();
    const correctWord = currentCard.back.trim();
    const isCorrect = userAnswer.toLowerCase() === correctWord.toLowerCase();

    // Submit answer to server
    if (sessionId) {
      try {
        await trainingApi.submitDictationAnswer(
          sessionId,
          currentCard.id,
          userAnswer,
        );
      } catch (error) {
        console.error("Error submitting dictation answer:", error);
      }
    }

    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
    } else {
      setIncorrectCount((prev) => prev + 1);
    }

    setFeedback({ isCorrect, correctAnswer: correctWord });

    // Move to next card after delay
    setTimeout(() => {
      const nextIdx = currentIndex + 1;
      if (nextIdx >= cards.length) {
        setFinished(true);
        if (sessionId) {
          trainingApi
            .completeDictation(sessionId)
            .then(() => {
              window.dispatchEvent(new Event("trainingCompleted"));
            })
            .catch((err) =>
              console.error("Error completing dictation session:", err),
            );
        }
      } else {
        setCurrentIndex(nextIdx);
        setAnswer("");
        setFeedback(null);
      }
      setIsSubmitting(false);
    }, 1500);
  };

  const handleSkip = () => {
    if (!currentCard) return;

    setIncorrectCount((prev) => prev + 1);
    setFeedback({
      isCorrect: false,
      correctAnswer: currentCard.back.trim(),
    });

    if (sessionId) {
      trainingApi
        .submitDictationAnswer(sessionId, currentCard.id, "")
        .catch((err) => console.error("Error submitting skip answer:", err));
    }

    setTimeout(() => {
      const nextIdx = currentIndex + 1;
      if (nextIdx >= cards.length) {
        setFinished(true);
        if (sessionId) {
          trainingApi
            .completeDictation(sessionId)
            .then(() => {
              window.dispatchEvent(new Event("trainingCompleted"));
            })
            .catch((err) =>
              console.error("Error completing dictation session:", err),
            );
        }
      } else {
        setCurrentIndex(nextIdx);
        setAnswer("");
        setFeedback(null);
      }
    }, 1500);
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setCorrectCount(0);
    setIncorrectCount(0);
    setFinished(false);
    setAnswer("");
    setFeedback(null);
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
          Загрузка диктанта...
        </div>
      </PageShell>
    );
  }

  if (finished) {
    const accuracy =
      correctCount + incorrectCount > 0
        ? Math.round((correctCount / (correctCount + incorrectCount)) * 100)
        : 0;

    return (
      <PageShell currentTheme={currentTheme} showBackButton backTo="/card-sets" backText="Назад">
        <div style={dictationStyles.completeContainer}>
          <div style={dictationStyles.completeCard}>
            <h1 style={dictationStyles.completeTitle}>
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

            <div style={dictationStyles.mainStat}>
              <span style={dictationStyles.bigScore}>{accuracy}%</span>
              <span style={dictationStyles.bigLabel}>точность ответов</span>
            </div>

            <div style={dictationStyles.stats}>
              <div style={dictationStyles.statItem}>
                <span style={{ ...dictationStyles.statValue, color: "#2ecc71" }}>
                  {correctCount}
                </span>
                <span style={dictationStyles.statLabel}>Верно</span>
              </div>
              <div style={dictationStyles.statItem}>
                <span style={{ ...dictationStyles.statValue, color: "#e74c3c" }}>
                  {incorrectCount}
                </span>
                <span style={dictationStyles.statLabel}>Ошибки</span>
              </div>
              <div style={dictationStyles.statItem}>
                <span style={{ ...dictationStyles.statValue, color: "#f39c12" }}>
                  {totalCards}
                </span>
                <span style={dictationStyles.statLabel}>Всего слов</span>
              </div>
              <div style={dictationStyles.statItem}>
                <span style={{ ...dictationStyles.statValue, color: "#9b59b6" }}>
                  {correctCount}/{totalCards}
                </span>
                <span style={dictationStyles.statLabel}>Правильно</span>
              </div>
            </div>

            <div style={dictationStyles.actions}>
              <button
                onClick={() => navigate("/card-sets")}
                style={dictationStyles.button}
              >
                К наборам
              </button>
              <button
                onClick={handleRestart}
                style={dictationStyles.buttonPrimary}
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

  if (!currentCard) return null;

  const inputBorderColor = feedback
    ? feedback.isCorrect
      ? "#27ae60"
      : "#e74c3c"
    : currentTheme.border || "#ccc";

  const inputBgColor = feedback
    ? feedback.isCorrect
      ? "rgba(39,174,96,0.08)"
      : "rgba(231,76,60,0.08)"
    : currentTheme.backgroundSecondary || "#f5f5f5";

  return (
    <PageShell currentTheme={currentTheme} showBackButton backTo="/dashboard">
      <div style={dictationStyles.container}>
        {/* Header */}
        <div style={dictationStyles.header}>
          <button onClick={() => navigate(-1)} style={dictationStyles.backBtn}>
            <FontAwesomeIcon icon={faArrowLeft} />
          </button>

          <div style={dictationStyles.progressInfo}>
            <div style={dictationStyles.progressRow}>
              <FontAwesomeIcon
                icon={faLayerGroup}
                style={dictationStyles.progressIcon}
              />
              <span style={dictationStyles.progressText}>
                {answered} / {totalCards}
              </span>
            </div>
            <div style={dictationStyles.progressBar}>
              <div
                style={{
                  ...dictationStyles.progressFill,
                  width: `${progress}%`,
                  background: currentTheme.primary,
                }}
              />
            </div>
          </div>

          <div style={dictationStyles.headerRight}>
            <KeyboardShortcutsModal
              isOpen={showKeyboardHint}
              onClose={() => setShowKeyboardHint(false)}
              currentTheme={currentTheme}
            />
            
            <button
              onClick={() => setShowKeyboardHint(true)}
              style={{
                ...dictationStyles.headerIconBtn,
                background: showKeyboardHint ? currentTheme.primary : `${currentTheme.primary}15`,
                color: showKeyboardHint ? "#fff" : currentTheme.primary,
              }}
              title={showKeyboardHint ? "Скрыть подсказки" : "Показать подсказки"}
            >
              <FontAwesomeIcon icon={faKeyboard} />
            </button>

            <TrainingSettingsModal
              mode="dictation"
              currentTheme={currentTheme}
              trigger={
                <button
                  style={{
                    ...dictationStyles.headerIconBtn,
                    background: `${currentTheme.primary}15`,
                    color: currentTheme.primary,
                  }}
                  title="Настройки тренировки"
                >
                  <FontAwesomeIcon icon={faGear} />
                </button>
              }
            />
            <span style={dictationStyles.scoreCorrect}>{correctCount}</span>
            <span style={dictationStyles.scoreIncorrect}>{incorrectCount}</span>
          </div>
        </div>

        {/* Audio section */}
        <div style={dictationStyles.audioSection}>
          <button
            onClick={handleTTS}
            disabled={ttsLoading}
            style={{
              ...dictationStyles.audioBtn,
              background: ttsPlaying
                ? `${currentTheme.success}20`
                : `${currentTheme.primary}15`,
              color: ttsPlaying ? currentTheme.success : currentTheme.primary,
            }}
          >
            <FontAwesomeIcon
              icon={ttsLoading ? faSpinner : faVolumeHigh}
              spin={ttsLoading}
            />
            <span style={{ marginLeft: "8px" }}>
              {ttsLoading
                ? "Генерация..."
                : ttsPlaying
                  ? "Воспроизведение..."
                  : "Слушать слово"}
            </span>
          </button>

          {/* Hidden audio element for playback */}
          <audio ref={audioRef} onEnded={() => setTtsPlaying(false)} />
        </div>

        {/* Input form */}
        <form onSubmit={handleSubmit} style={dictationStyles.form}>
          <div style={dictationStyles.inputWrapper}>
            <FontAwesomeIcon
              icon={faKeyboard}
              style={dictationStyles.inputIcon}
            />
            <input
              ref={inputRef}
              type="text"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Введите услышанное слово..."
              disabled={isSubmitting || !!feedback}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              style={{
                ...dictationStyles.input,
                background: inputBgColor,
                borderColor: inputBorderColor,
                color: currentTheme.text,
              }}
            />
          </div>

          {/* Feedback */}
          {feedback && (
            <div
              style={{
                ...dictationStyles.feedback,
                background: feedback.isCorrect
                  ? "rgba(39,174,96,0.12)"
                  : "rgba(231,76,60,0.12)",
                borderColor: feedback.isCorrect ? "#27ae60" : "#e74c3c",
              }}
            >
              <FontAwesomeIcon
                icon={feedback.isCorrect ? faCheck : faXmark}
                style={{
                  color: feedback.isCorrect ? "#27ae60" : "#e74c3c",
                  marginRight: "8px",
                }}
              />
              {feedback.isCorrect ? (
                <span>Верно!</span>
              ) : (
                <span>
                  Правильный ответ: <strong>{feedback.correctAnswer}</strong>
                </span>
              )}
            </div>
          )}

          {/* Buttons */}
          <div style={dictationStyles.buttonsRow}>
            <button
              type="submit"
              disabled={isSubmitting || !answer.trim() || !!feedback}
              style={{
                ...dictationStyles.submitBtn,
                background:
                  isSubmitting || !answer.trim() || !!feedback
                    ? "#999"
                    : currentTheme.primary,
                opacity: isSubmitting || !answer.trim() || !!feedback ? 0.5 : 1,
              }}
            >
              <FontAwesomeIcon icon={faCheck} style={{ marginRight: "8px" }} />
              Проверить
            </button>
            <button
              type="button"
              onClick={handleSkip}
              disabled={isSubmitting || !!feedback}
              style={{
                ...dictationStyles.skipBtn,
                opacity: isSubmitting || !!feedback ? 0.5 : 1,
              }}
            >
              <FontAwesomeIcon icon={faXmark} style={{ marginRight: "8px" }} />
              Пропустить
            </button>
          </div>
        </form>
      </div>
    </PageShell>
  );
}

const dictationStyles = {
  container: {
    maxWidth: "500px",
    margin: "0 auto",
    padding: "16px 0",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "16px",
    padding: "0 4px",
  },
  backBtn: {
    width: "36px",
    height: "36px",
    border: "none",
    borderRadius: "8px",
    background: "rgba(0,0,0,0.06)",
    color: "#666",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "14px",
  },
  progressInfo: {
    flex: 1,
    margin: "0 12px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
  },
  progressRow: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },
  progressIcon: {
    fontSize: "12px",
    color: "#999",
  },
  progressText: {
    fontSize: "12px",
    fontWeight: "600",
    color: "#666",
  },
  progressBar: {
    width: "100%",
    height: "4px",
    background: "#eee",
    borderRadius: "2px",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: "2px",
    transition: "width 0.3s ease",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "4px",
  },
  headerIconBtn: {
    width: "32px",
    height: "32px",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "13px",
    transition: "all 0.2s",
  },
  scoreCorrect: {
    padding: "3px 8px",
    background: "rgba(39,174,96,0.15)",
    color: "#27ae60",
    borderRadius: "10px",
    fontSize: "12px",
    fontWeight: "600",
  },
  scoreIncorrect: {
    padding: "3px 8px",
    background: "rgba(231,76,60,0.15)",
    color: "#e74c3c",
    borderRadius: "10px",
    fontSize: "12px",
    fontWeight: "600",
  },
  audioSection: {
    display: "flex",
    justifyContent: "center",
    marginBottom: "16px",
  },
  audioBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "14px 28px",
    border: "none",
    borderRadius: "12px",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "all 0.2s",
    width: "100%",
  },
  hintCard: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 16px",
    borderRadius: "10px",
    background: "rgba(0,0,0,0.04)",
    marginBottom: "16px",
  },
  hintLabel: {
    fontSize: "12px",
    fontWeight: "600",
    color: "#888",
  },
  hintText: {
    fontSize: "14px",
    color: "#555",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  inputWrapper: {
    position: "relative",
    display: "flex",
    alignItems: "center",
  },
  inputIcon: {
    position: "absolute",
    left: "14px",
    color: "#999",
    fontSize: "14px",
    pointerEvents: "none",
  },
  input: {
    width: "100%",
    padding: "14px 14px 14px 40px",
    border: "2px solid",
    borderRadius: "12px",
    fontSize: "16px",
    outline: "none",
    transition: "all 0.2s",
    boxSizing: "border-box",
  },
  feedback: {
    display: "flex",
    alignItems: "center",
    padding: "12px 16px",
    borderRadius: "10px",
    border: "2px solid",
    fontSize: "14px",
    fontWeight: "500",
  },
  buttonsRow: {
    display: "flex",
    gap: "10px",
  },
  submitBtn: {
    flex: 1,
    padding: "12px",
    border: "none",
    borderRadius: "10px",
    color: "#fff",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "opacity 0.2s",
  },
  skipBtn: {
    flex: "0 0 auto",
    padding: "12px 18px",
    border: "2px solid #e0e0e0",
    borderRadius: "10px",
    background: "transparent",
    color: "#888",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "all 0.2s",
  },
  finishContainer: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "calc(100vh - 160px)",
    padding: "20px",
  },
  finishCard: {
    padding: "32px",
    borderRadius: "16px",
    textAlign: "center",
    maxWidth: "380px",
    width: "100%",
    boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
  },
  finishIcon: {
    fontSize: "56px",
    color: "#f1c40f",
  },
  finishStats: {
    display: "flex",
    justifyContent: "center",
    gap: "20px",
    marginBottom: "28px",
  },
  finishStat: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "4px",
  },
  finishStatValue: {
    fontSize: "28px",
    fontWeight: "bold",
  },
  finishStatLabel: {
    fontSize: "11px",
    color: "#666",
  },
  finishActions: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  finishBtn: {
    padding: "12px",
    border: "none",
    borderRadius: "10px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "opacity 0.2s",
    color: "#fff",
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
