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
  faRotateRight,
  faTrophy,
  faLink,
  faArrowsLeftRight,
  faKeyboard,
  faGear,
  faFire,
  faDumbbell,
  faChartBar,
  faVolumeHigh,
  faSpinner,
} from "../../utils/icons";

export default function MatchingPage() {
  const { setId } = useParams();
  const navigate = useNavigate();
  const { currentTheme } = useTheme();
  const toast = useToast();
  const audioRef = useRef(null);

  const [allCards, setAllCards] = useState([]); // Все карточки
  const [currentBatch, setCurrentBatch] = useState([]); // Текущая пачка из 5 карточек
  const [batchIndex, setBatchIndex] = useState(0); // Индекс текущей пачки
  const [leftItems, setLeftItems] = useState([]);
  const [rightItems, setRightItems] = useState([]);
  const [connections, setConnections] = useState([]); // [{leftId, rightId}]
  const [selectedLeft, setSelectedLeft] = useState(null);
  const [selectedRight, setSelectedRight] = useState(null);
  const [feedback, setFeedback] = useState({}); // { connectionKey: 'correct' | 'incorrect' }
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [totalBatches, setTotalBatches] = useState(0); // Общее количество пачек
  
  // TTS states
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [currentTtsCard, setCurrentTtsCard] = useState(null);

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

  const loadBatch = useCallback((batch) => {
    setCurrentBatch(batch);
    
    // Left column = front words (ordered)
    const left = batch.map((c) => ({
      id: c.id,
      text: c.front,
      lang: c.front_lang || "ru",
    }));
    setLeftItems(left);

    // Right column = back words (shuffled)
    const right = [...batch]
      .sort(() => Math.random() - 0.5)
      .map((c) => ({
        id: c.id,
        text: c.back,
        lang: c.back_lang || "es",
      }));
    setRightItems(right);
    
    // Reset state for new batch
    setConnections([]);
    setSelectedLeft(null);
    setSelectedRight(null);
    setFeedback({});
  }, []);

  const loadCards = useCallback(async () => {
    try {
      // Create matching session
      try {
        const sessionResponse = await trainingApi.createMatchingSession(
          parseInt(setId),
        );
        setSessionId(sessionResponse.data.id);
      } catch (sessionError) {
        console.warn("Could not create matching session:", sessionError);
      }

      const response = await trainingApi.createPracticeSession(setId);
      let cardsData = response.data.cards;
      if (!cardsData || cardsData.length < 2) {
        navigate(-1);
        return;
      }
      
      // Перемешиваем карточки если включено в настройках
      if (trainingSettings.shuffleCards) {
        cardsData = [...cardsData].sort(() => Math.random() - 0.5);
      }

      setAllCards(cardsData);
      
      // Split into batches of 5 cards
      const batchSize = 5;
      const batches = [];
      for (let i = 0; i < cardsData.length; i += batchSize) {
        batches.push(cardsData.slice(i, i + batchSize));
      }
      
      setTotalBatches(batches.length);
      setBatchIndex(0);
      
      // Load first batch
      loadBatch(batches[0]);
    } catch (error) {
      console.error("Error loading matching:", error);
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
        toast.error(`Ошибка загрузки соответствий: ${detail || error.message}`);
      }
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }, [setId, navigate, loadBatch]);

  const stopTTS = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setTtsPlaying(false);
    setTtsLoading(false);
  };

  const handleTTS = async (text, lang = "ru") => {
    if (!text?.trim()) return;
    
    // Останавливаем предыдущее воспроизведение
    stopTTS();
    setTtsLoading(true);

    return new Promise((resolve) => {
      textToSpeech(text, lang)
        .then(async (result) => {
          if (result.audio_url === "browser-synthesis") {
            setTtsPlaying(true);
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

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  // Keyboard shortcuts handler
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (finished || isSubmitting) return;

      switch(e.key) {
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
  }, [finished, isSubmitting]);

  const totalPairs = leftItems.length;
  const connectedCount = connections.length;
  const progress = totalPairs > 0 ? (connectedCount / totalPairs) * 100 : 0;

  const handleLeftClick = (leftId) => {
    if (feedback[leftId] || isSubmitting) return;

    // Check if this left item is already connected
    const alreadyConnected = connections.find((c) => c.leftId === leftId);
    if (alreadyConnected) return;

    // If already selected, deselect
    if (selectedLeft === leftId) {
      setSelectedLeft(null);
      return;
    }

    setSelectedLeft(leftId);

    // If right is already selected, try to connect
    if (selectedRight !== null) {
      tryConnect(leftId, selectedRight);
    }
  };

  const handleRightClick = (rightId) => {
    if (isSubmitting) return;

    // Check if this right item is already connected
    const alreadyConnected = connections.find((c) => c.rightId === rightId);
    if (alreadyConnected) return;

    // If already selected, deselect
    if (selectedRight === rightId) {
      setSelectedRight(null);
      return;
    }

    setSelectedRight(rightId);

    // If left is already selected, try to connect
    if (selectedLeft !== null) {
      tryConnect(selectedLeft, rightId);
    }
  };

  const tryConnect = (leftId, rightId) => {
    const correctMatch = leftId === rightId;

    // Check if left is already connected
    const existingConn = connections.find((c) => c.leftId === leftId);
    if (existingConn) {
      // Remove old connection
      setConnections((prev) => prev.filter((c) => c.leftId !== leftId));
      setFeedback((prev) => {
        const next = { ...prev };
        delete next[existingConn.leftId];
        return next;
      });
    }

    // Add new connection
    setConnections((prev) => [...prev, { leftId, rightId }]);

    if (correctMatch) {
      setFeedback((prev) => ({ ...prev, [leftId]: "correct" }));
      setCorrectCount((prev) => prev + 1);
    } else {
      setFeedback((prev) => ({ ...prev, [leftId]: "incorrect" }));
      setIncorrectCount((prev) => prev + 1);
    }

    // Clear selections
    setSelectedLeft(null);
    setSelectedRight(null);

    // Clear feedback after delay
    setTimeout(() => {
      setFeedback((prev) => {
        const next = { ...prev };
        delete next[leftId];
        return next;
      });
    }, 1000);
  };

  // Check if all pairs in current batch are connected
  useEffect(() => {
    if (connectedCount === totalPairs && totalPairs > 0 && !isSubmitting) {
      // Submit matches for current batch
      setIsSubmitting(true);

      const matches = connections.map((c) => ({
        card_id: c.leftId,
        matched_id: c.rightId,
      }));

      const submitAndProceed = () => {
        if (sessionId) {
          trainingApi
            .submitMatchingAnswer(sessionId, matches)
            .catch((err) => {
              console.error("Error submitting matching answers:", err);
            });
        }

        setTimeout(() => {
          // Check if there are more batches
          if (batchIndex < totalBatches - 1) {
            // Load next batch
            const nextIndex = batchIndex + 1;
            setBatchIndex(nextIndex);
            loadBatch(allCards.slice(nextIndex * 5, nextIndex * 5 + 5));
            setIsSubmitting(false);
          } else {
            // All batches finished
            if (sessionId) {
              trainingApi
                .completeDictation(sessionId)
                .then(() => {
                  window.dispatchEvent(new Event("trainingCompleted"));
                })
                .catch((err) => {
                  console.error("Error completing session:", err);
                });
            }
            setFinished(true);
            setIsSubmitting(false);
          }
        }, 800);
      };

      submitAndProceed();
    }
  }, [connectedCount, totalPairs, isSubmitting, sessionId, connections, batchIndex, totalBatches, allCards, loadBatch]);

  const handleRestart = () => {
    // Restart from the first batch
    setBatchIndex(0);
    setCorrectCount(0);
    setIncorrectCount(0);
    setFinished(false);
    
    if (allCards.length > 0) {
      loadBatch(allCards.slice(0, 5));
    }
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
          Загрузка соответствий...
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
        <div style={matchingStyles.completeContainer}>
          <div style={matchingStyles.completeCard}>
            <h1 style={matchingStyles.completeTitle}>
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

            <div style={matchingStyles.mainStat}>
              <span style={matchingStyles.bigScore}>{accuracy}%</span>
              <span style={matchingStyles.bigLabel}>точность ответов</span>
            </div>

            <div style={matchingStyles.stats}>
              <div style={matchingStyles.statItem}>
                <span style={{ ...matchingStyles.statValue, color: "#2ecc71" }}>
                  {correctCount}
                </span>
                <span style={matchingStyles.statLabel}>Верно</span>
              </div>
              <div style={matchingStyles.statItem}>
                <span style={{ ...matchingStyles.statValue, color: "#e74c3c" }}>
                  {incorrectCount}
                </span>
                <span style={matchingStyles.statLabel}>Ошибки</span>
              </div>
              <div style={matchingStyles.statItem}>
                <span style={{ ...matchingStyles.statValue, color: "#f39c12" }}>
                  {totalBatches}
                </span>
                <span style={matchingStyles.statLabel}>Пачек пройдено</span>
              </div>
              <div style={matchingStyles.statItem}>
                <span style={{ ...matchingStyles.statValue, color: "#9b59b6" }}>
                  {correctCount}/{correctCount + incorrectCount}
                </span>
                <span style={matchingStyles.statLabel}>Правильно</span>
              </div>
            </div>

            <div style={matchingStyles.actions}>
              <button
                onClick={() => navigate("/card-sets")}
                style={matchingStyles.button}
              >
                К наборам
              </button>
              <button
                onClick={handleRestart}
                style={matchingStyles.buttonPrimary}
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

  // Build visual connection lines
  const getConnectedRightId = (leftId) => {
    const conn = connections.find((c) => c.leftId === leftId);
    return conn ? conn.rightId : null;
  };

  return (
    <PageShell currentTheme={currentTheme} showBackButton backTo="/dashboard">
      <div style={matchingStyles.container}>
        {/* Header */}
        <div style={matchingStyles.header}>
          <button onClick={() => navigate(-1)} style={matchingStyles.backBtn}>
            <FontAwesomeIcon icon={faArrowLeft} />
          </button>

          <div style={matchingStyles.progressInfo}>
            <div style={matchingStyles.progressRow}>
              <FontAwesomeIcon
                icon={faArrowsLeftRight}
                style={matchingStyles.progressIcon}
              />
              <span style={matchingStyles.progressText}>
                Пачка {batchIndex + 1} / {totalBatches}
              </span>
            </div>
            <div style={matchingStyles.progressBar}>
              <div
                style={{
                  ...matchingStyles.progressFill,
                  width: `${progress}%`,
                  background: currentTheme.primary,
                }}
              />
            </div>
          </div>

          <div style={matchingStyles.headerRight}>
            <KeyboardShortcutsModal
              isOpen={showKeyboardHint}
              onClose={() => setShowKeyboardHint(false)}
              currentTheme={currentTheme}
            />
            
            <button
              onClick={() => setShowKeyboardHint(true)}
              style={{
                ...matchingStyles.headerIconBtn,
                background: showKeyboardHint ? currentTheme.primary : `${currentTheme.primary}15`,
                color: showKeyboardHint ? "#fff" : currentTheme.primary,
              }}
              title={showKeyboardHint ? "Скрыть подсказки" : "Показать подсказки"}
            >
              <FontAwesomeIcon icon={faKeyboard} />
            </button>

            <TrainingSettingsModal
              mode="matching"
              currentTheme={currentTheme}
              trigger={
                <button
                  style={{
                    ...matchingStyles.headerIconBtn,
                    background: `${currentTheme.primary}15`,
                    color: currentTheme.primary,
                  }}
                  title="Настройки тренировки"
                >
                  <FontAwesomeIcon icon={faGear} />
                </button>
              }
            />
            <span style={matchingStyles.scoreCorrect}>{correctCount}</span>
            <span style={matchingStyles.scoreIncorrect}>{incorrectCount}</span>
          </div>
        </div>

        {/* Instructions */}
        <div style={matchingStyles.instructions}>
          <FontAwesomeIcon
            icon={faLink}
            style={{ marginRight: "6px", color: currentTheme.primary }}
          />
          Нажмите на слово слева, затем на перевод справа
        </div>

        {/* Matching area */}
        <div style={matchingStyles.matchingArea}>
          {/* Left column */}
          <div style={matchingStyles.column}>
            {leftItems.map((item) => {
              const connectedRightId = getConnectedRightId(item.id);
              const isSelected = selectedLeft === item.id;
              const feedbackState = feedback[item.id];
              const isConnected = connectedRightId !== null;

              let bgColor = currentTheme.backgroundSecondary || "#f5f5f5";
              let borderColor = currentTheme.border || "#e0e0e0";
              let textColor = currentTheme.text || "#333";
              let itemOpacity = 1;
              let itemCursor = isSubmitting ? "not-allowed" : "pointer";

              if (isSelected) {
                bgColor = `${currentTheme.primary}20`;
                borderColor = currentTheme.primary;
                textColor = currentTheme.primary;
              } else if (isConnected) {
                itemOpacity = 0.3;
                itemCursor = "default";
                if (feedbackState === "correct") {
                  bgColor = "rgba(39,174,96,0.15)";
                  borderColor = "#27ae60";
                  textColor = "#27ae60";
                } else if (feedbackState === "incorrect") {
                  bgColor = "rgba(231,76,60,0.15)";
                  borderColor = "#e74c3c";
                  textColor = "#e74c3c";
                }
              }

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    // Озвучиваем текст ТОЛЬКО при активации (не при снятии выделения)
                    const isCurrentlySelected = selectedLeft === item.id;
                    if (!isCurrentlySelected && item.text && trainingSettings.autoReadTTS) {
                      handleTTS(item.text, item.lang || "ru");
                    }
                    handleLeftClick(item.id);
                  }}
                  disabled={isConnected || isSubmitting}
                  style={{
                    ...matchingStyles.item,
                    background: bgColor,
                    borderColor,
                    color: textColor,
                    opacity: itemOpacity,
                    cursor: itemCursor,
                    pointerEvents: isConnected ? "none" : "auto",
                    transform: feedbackState === 'correct' && trainingSettings.flipAnimation 
                      ? 'scale(1.05)' 
                      : (feedbackState === 'incorrect' && trainingSettings.flipAnimation ? 'scale(0.95)' : 'scale(1)'),
                    transition: trainingSettings.flipAnimation ? 'all 0.3s ease' : 'none',
                  }}
                >
                  {item.text}
                  {isConnected && (
                    <FontAwesomeIcon
                      icon={feedbackState === "correct" ? faCheck : faXmark}
                      style={{
                        marginLeft: "8px",
                        fontSize: "12px",
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Connection arrows (center column) */}
          <div style={matchingStyles.arrowsColumn}>
            {leftItems.map((item) => {
              const connectedRightId = getConnectedRightId(item.id);
              const feedbackState = feedback[item.id];

              return (
                <div key={`arrow-${item.id}`} style={matchingStyles.arrowCell}>
                  {connectedRightId ? (
                    <FontAwesomeIcon
                      icon={feedbackState === "correct" ? faCheck : faXmark}
                      style={{
                        color:
                          feedbackState === "correct" ? "#27ae60" : "#e74c3c",
                        fontSize: "16px",
                      }}
                    />
                  ) : (
                    <FontAwesomeIcon
                      icon={faArrowsLeftRight}
                      style={{ color: "#ccc", fontSize: "14px" }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Right column */}
          <div style={matchingStyles.column}>
            {rightItems.map((item) => {
              // Check if this right item is already connected
              const isConnected = connections.some(
                (c) => c.rightId === item.id,
              );
              const isSelected = selectedRight === item.id;

              let bgColor = currentTheme.backgroundSecondary || "#f5f5f5";
              let borderColor = currentTheme.border || "#e0e0e0";
              let textColor = currentTheme.text || "#333";

              if (isSelected) {
                bgColor = `${currentTheme.primary}20`;
                borderColor = currentTheme.primary;
                textColor = currentTheme.primary;
              } else if (isConnected) {
                bgColor = "rgba(39,174,96,0.1)";
                borderColor = "rgba(39,174,96,0.3)";
                textColor = "rgba(39,174,96,0.6)";
              }

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    // Озвучиваем текст ТОЛЬКО при активации (не при снятии выделения)
                    const isCurrentlySelected = selectedRight === item.id;
                    if (!isCurrentlySelected && item.text && trainingSettings.autoReadTTS) {
                      handleTTS(item.text, item.lang || "ru");
                    }
                    handleRightClick(item.id);
                  }}
                  disabled={isConnected || isSubmitting}
                  style={{
                    ...matchingStyles.item,
                    background: bgColor,
                    borderColor,
                    color: textColor,
                    opacity: isConnected || isSubmitting ? 0.5 : 1,
                    cursor:
                      isConnected || isSubmitting ? "not-allowed" : "pointer",
                  }}
                >
                  {item.text}
                </button>
              );
            })}
          </div>
        </div>

        {/* Reset button */}
        <div style={matchingStyles.resetRow}>
          <button onClick={handleRestart} style={matchingStyles.resetBtn}>
            <FontAwesomeIcon
              icon={faRotateRight}
              style={{ marginRight: "6px" }}
            />
            Перемешать заново
          </button>
        </div>
      </div>
    </PageShell>
  );
}

const matchingStyles = {
  container: {
    maxWidth: "700px",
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
  instructions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "10px 16px",
    borderRadius: "10px",
    background: "rgba(0,0,0,0.04)",
    marginBottom: "16px",
    fontSize: "13px",
    color: "#666",
  },
  matchingArea: {
    display: "flex",
    gap: "8px",
    alignItems: "flex-start",
  },
  column: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  arrowsColumn: {
    width: "36px",
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    alignItems: "center",
    paddingTop: "4px",
  },
  arrowCell: {
    width: "36px",
    height: "48px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  item: {
    width: "100%",
    minHeight: "48px",
    padding: "10px 14px",
    border: "2px solid",
    borderRadius: "10px",
    fontSize: "14px",
    fontWeight: "500",
    textAlign: "center",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    transition: "all 0.2s",
    wordBreak: "break-word",
    boxSizing: "border-box",
  },
  resetRow: {
    display: "flex",
    justifyContent: "center",
    marginTop: "20px",
  },
  resetBtn: {
    padding: "10px 20px",
    border: "2px solid #e0e0e0",
    borderRadius: "10px",
    background: "transparent",
    color: "#888",
    fontSize: "13px",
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
