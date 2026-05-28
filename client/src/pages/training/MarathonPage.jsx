import React, { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTheme } from "../../contexts/ThemeContext";
import { useToast } from "../../contexts/ToastContext";
import TrainingSettingsModal from "../../components/common/TrainingSettingsModal";
import { trainingApi } from "../../features/training/api/trainingApi";
import { mediaApi } from "../../features/media";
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
  faVideo,
  faGear,
} from "../../utils/icons";

let visualCardId = 0;

export default function MarathonPage() {
  const { setId } = useParams();
  const navigate = useNavigate();
  const { currentTheme } = useTheme();
  const toast = useToast();

  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [knewCount, setKnewCount] = useState(0);
  const [didntKnowCount, setDidntKnowCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [finished, setFinished] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsPlaying, setTtsPlaying] = useState(false);

  // Training session
  const [sessionId, setSessionId] = useState(null);

  // Flip animation
  const [isFlipped, setIsFlipped] = useState(false);
  const [flipAnimating, setFlipAnimating] = useState(false);

  // Swipe
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartTime, setDragStartTime] = useState(0);
  const startXRef = useRef(0);
  const hasMovedRef = useRef(false);

  const SWIPE_THRESHOLD = 60;
  const MAX_DRAG = 150;

  const loadCards = useCallback(async () => {
    try {
      // Create marathon session
      try {
        const sessionResponse = await trainingApi.createMarathonSession(
          parseInt(setId),
        );
        setSessionId(sessionResponse.data.id);
      } catch (sessionError) {
        console.warn("Could not create marathon session:", sessionError);
      }

      const response = await trainingApi.createPracticeSession(setId);
      const cardsData = response.data.cards;
      if (!cardsData || cardsData.length === 0) {
        navigate(-1);
        return;
      }
      setCards(cardsData);
    } catch (error) {
      console.error("Error loading marathon:", error);
      const status = error.response?.status;
      const detail = error.response?.data?.detail;
      if (status === 404) {
        toast.error(
          `Эндпоинт не найден (404). Проверьте что бэкенд запущен с последними изменениями. ${detail || error.message}`,
        );
      } else if (status === 401) {
        toast.error("Сессия истекла. Войдите заново.");
        navigate("/auth/login");
      } else {
        toast.error(`Ошибка загрузки марафона: ${detail || error.message}`);
      }
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }, [setId, navigate]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const currentCard = cards[currentIndex];
  const totalCards = cards.length;
  const answered = currentIndex;
  const progress = totalCards > 0 ? (answered / totalCards) * 100 : 0;

  const handleFlip = useCallback(() => {
    if (flipAnimating) return;

    setFlipAnimating(true);
    setTimeout(() => {
      setIsFlipped((prev) => !prev);
      setFlipAnimating(false);
      // Auto-read TTS when revealing answer
      if (!isFlipped && currentCard?.back) {
        handleTTS(currentCard.back, currentCard.back_lang || "ru");
      }
    }, 250);
  }, [flipAnimating, isFlipped, currentCard]);

  const handlePointerDown = (e) => {
    if (finished || flipAnimating) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    startXRef.current = clientX;
    setDragStartTime(Date.now());
    hasMovedRef.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const diff = clientX - startXRef.current;

    if (Math.abs(diff) > 5) {
      hasMovedRef.current = true;
    }

    const clamped = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, diff));
    setDragOffset(clamped);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const elapsed = Date.now() - dragStartTime;
    const isClick = !hasMovedRef.current && elapsed < 300;

    if (isClick) {
      handleFlip();
      setDragOffset(0);
      return;
    }

    // Swipe
    if (Math.abs(dragOffset) > SWIPE_THRESHOLD && isFlipped) {
      const direction = dragOffset > 0 ? "right" : "left";
      handleSwipeAction(direction);
    } else {
      setDragOffset(0);
    }
  };

  const handleSwipeAction = useCallback(
    async (direction) => {
      if (flipAnimating || !currentCard) return;

      const knew = direction === "right";

      // Submit answer to server
      if (sessionId) {
        try {
          await trainingApi.submitMarathonAnswer(
            sessionId,
            currentCard.id,
            knew,
          );
        } catch (error) {
          console.error("Error submitting marathon answer:", error);
        }
      }

      if (knew) {
        setKnewCount((prev) => prev + 1);
      } else {
        setDidntKnowCount((prev) => prev + 1);
      }

      // Animate exit
      const exitOffset = direction === "right" ? 500 : -500;
      setDragOffset(exitOffset);

      setTimeout(() => {
        const nextIdx = currentIndex + 1;
        if (nextIdx >= cards.length) {
          // Marathon complete
          setFinished(true);
          if (sessionId) {
            trainingApi
              .completeMarathon(sessionId)
              .then(() => {
                window.dispatchEvent(new Event("trainingCompleted"));
              })
              .catch((err) =>
                console.error("Error completing marathon session:", err),
              );
          }
        } else {
          setCurrentIndex(nextIdx);
          setIsFlipped(false);
          setDragOffset(0);
        }
      }, 300);
    },
    [flipAnimating, currentCard, sessionId, currentIndex, cards.length],
  );

  const handleTTS = async (text, lang = "ru") => {
    if (!text?.trim()) return;
    setTtsLoading(true);

    try {
      const result = await textToSpeech(text, lang);

      if (result.audio_url === "browser-synthesis") {
        setTtsPlaying(true);
        const checkInterval = setInterval(() => {
          if (!window.speechSynthesis.speaking) {
            clearInterval(checkInterval);
            setTtsPlaying(false);
          }
        }, 500);
        return;
      }

      const url = getTtsAudioUrl(result.audio_url);
      const audio = new Audio(url);
      audio.onended = () => setTtsPlaying(false);
      setTtsPlaying(true);
      audio.play();
    } catch (err) {
      console.error("TTS error:", err);
    } finally {
      setTtsLoading(false);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setKnewCount(0);
    setDidntKnowCount(0);
    setFinished(false);
    setIsFlipped(false);
    setDragOffset(0);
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
          Загрузка марафона...
        </div>
      </PageShell>
    );
  }

  if (finished) {
    const accuracy =
      knewCount + didntKnowCount > 0
        ? Math.round((knewCount / (knewCount + didntKnowCount)) * 100)
        : 0;

    return (
      <PageShell currentTheme={currentTheme} showBackButton backTo="/dashboard">
        <div style={marathonStyles.finishContainer}>
          <div
            style={{
              ...marathonStyles.finishCard,
              background: currentTheme.surface,
            }}
          >
            <FontAwesomeIcon
              icon={faTrophy}
              style={marathonStyles.finishIcon}
            />
            <h2 style={{ color: currentTheme.text, margin: "16px 0 8px" }}>
              Марафон завершён!
            </h2>
            <p
              style={{ color: currentTheme.textSecondary, margin: "0 0 24px" }}
            >
              Вы прошли все {totalCards} карточек
            </p>

            <div style={marathonStyles.finishStats}>
              <div style={marathonStyles.finishStat}>
                <span
                  style={{
                    ...marathonStyles.finishStatValue,
                    color: "#27ae60",
                  }}
                >
                  {knewCount}
                </span>
                <span style={marathonStyles.finishStatLabel}>Помню</span>
              </div>
              <div style={marathonStyles.finishStat}>
                <span
                  style={{
                    ...marathonStyles.finishStatValue,
                    color: "#e74c3c",
                  }}
                >
                  {didntKnowCount}
                </span>
                <span style={marathonStyles.finishStatLabel}>Не помню</span>
              </div>
              <div style={marathonStyles.finishStat}>
                <span
                  style={{
                    ...marathonStyles.finishStatValue,
                    color: currentTheme.primary,
                  }}
                >
                  {accuracy}%
                </span>
                <span style={marathonStyles.finishStatLabel}>Точность</span>
              </div>
            </div>

            <div style={marathonStyles.finishActions}>
              <button
                onClick={handleRestart}
                style={{
                  ...marathonStyles.finishBtn,
                  background: currentTheme.primary,
                }}
              >
                <FontAwesomeIcon
                  icon={faRotateRight}
                  style={{ marginRight: "6px" }}
                />
                Пройти снова
              </button>
              <button
                onClick={() => navigate(-1)}
                style={{
                  ...marathonStyles.finishBtn,
                  background: currentTheme.backgroundSecondary,
                  color: currentTheme.text,
                }}
              >
                <FontAwesomeIcon
                  icon={faArrowLeft}
                  style={{ marginRight: "6px" }}
                />
                Назад
              </button>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  if (!currentCard) return null;

  const displayText = isFlipped ? currentCard.back : currentCard.front;
  const displayImage = isFlipped
    ? currentCard.back_image
    : currentCard.front_image;
  const displayAudio = isFlipped
    ? currentCard.back_audio
    : currentCard.front_audio;

  const cardStyle = {
    ...marathonStyles.card,
    transform: `translateX(${dragOffset}px) rotateY(${flipAnimating ? 90 : 0}deg)`,
    opacity:
      Math.abs(dragOffset) > 30
        ? Math.max(0, 1 - Math.abs(dragOffset) / 350)
        : 1,
    transition: isDragging
      ? "none"
      : "transform 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.3s ease",
    background:
      dragOffset > 30
        ? `rgba(39,174,96,${Math.min(Math.abs(dragOffset) / 200, 0.15)})`
        : dragOffset < -30
          ? `rgba(231,76,60,${Math.min(Math.abs(dragOffset) / 200, 0.15)})`
          : "#fff",
    cursor: isDragging ? "grabbing" : "pointer",
  };

  return (
    <PageShell currentTheme={currentTheme} showBackButton backTo="/dashboard">
      <div style={marathonStyles.container}>
        {/* Header */}
        <div style={marathonStyles.header}>
          <button onClick={() => navigate(-1)} style={marathonStyles.backBtn}>
            <FontAwesomeIcon icon={faArrowLeft} />
          </button>

          <div style={marathonStyles.progressInfo}>
            <div style={marathonStyles.progressRow}>
              <FontAwesomeIcon
                icon={faLayerGroup}
                style={marathonStyles.progressIcon}
              />
              <span style={marathonStyles.progressText}>
                {answered} / {totalCards}
              </span>
            </div>
            <div style={marathonStyles.progressBar}>
              <div
                style={{
                  ...marathonStyles.progressFill,
                  width: `${progress}%`,
                  background: currentTheme.primary,
                }}
              />
            </div>
          </div>

          <div style={marathonStyles.headerRight}>
            <TrainingSettingsModal
              mode="marathon"
              currentTheme={currentTheme}
              trigger={
                <button
                  style={{
                    ...marathonStyles.headerIconBtn,
                    background: `${currentTheme.primary}15`,
                    color: currentTheme.primary,
                  }}
                  title="Настройки тренировки"
                >
                  <FontAwesomeIcon icon={faGear} />
                </button>
              }
            />
            <span style={marathonStyles.scoreKnew}>{knewCount}</span>
            <span style={marathonStyles.scoreDidntKnow}>{didntKnowCount}</span>
          </div>
        </div>

        {/* Card area */}
        <div
          style={marathonStyles.cardArea}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
          onMouseDown={handlePointerDown}
          onMouseMove={isDragging ? handlePointerMove : undefined}
          onMouseUp={handlePointerUp}
          onMouseLeave={isDragging ? handlePointerUp : undefined}
        >
          <div style={cardStyle}>
            <div style={marathonStyles.cardText}>{displayText}</div>
            {displayImage && (
              <img
                src={mediaApi.getMediaUrl(displayImage)}
                alt=""
                style={marathonStyles.cardImage}
              />
            )}
            {displayAudio && (
              <audio
                controls
                src={mediaApi.getMediaUrl(displayAudio)}
                style={marathonStyles.cardAudio}
              />
            )}
            {/* TTS button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                const lang = isFlipped
                  ? currentCard.back_lang || "ru"
                  : currentCard.front_lang || "ru";
                handleTTS(displayText, lang);
              }}
              disabled={ttsLoading}
              style={marathonStyles.cardTtsBtn}
              title="Озвучить текст"
            >
              <FontAwesomeIcon
                icon={ttsLoading ? faSpinner : faVolumeHigh}
                spin={ttsLoading}
              />
            </button>
            <div style={marathonStyles.hint}>
              {isFlipped
                ? "← Не помню · Помню →"
                : "Нажмите, чтобы увидеть ответ"}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div style={marathonStyles.buttonsRow}>
          <button
            onClick={() => handleSwipeAction("left")}
            disabled={flipAnimating}
            style={{
              ...marathonStyles.actionBtn,
              background: "#e74c3c",
              opacity: flipAnimating ? 0.5 : 1,
            }}
          >
            <FontAwesomeIcon icon={faXmark} style={{ marginRight: "8px" }} />
            Не помню
          </button>
          <button
            onClick={() => handleSwipeAction("right")}
            disabled={flipAnimating}
            style={{
              ...marathonStyles.actionBtn,
              background: "#27ae60",
              opacity: flipAnimating ? 0.5 : 1,
            }}
          >
            <FontAwesomeIcon icon={faCheck} style={{ marginRight: "8px" }} />
            Помню
          </button>
        </div>
      </div>
    </PageShell>
  );
}

const marathonStyles = {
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
  scoreKnew: {
    padding: "3px 8px",
    background: "rgba(39,174,96,0.15)",
    color: "#27ae60",
    borderRadius: "10px",
    fontSize: "12px",
    fontWeight: "600",
  },
  scoreDidntKnow: {
    padding: "3px 8px",
    background: "rgba(231,76,60,0.15)",
    color: "#e74c3c",
    borderRadius: "10px",
    fontSize: "12px",
    fontWeight: "600",
  },
  cardArea: {
    position: "relative",
    minHeight: "220px",
    marginBottom: "12px",
    borderRadius: "14px",
    userSelect: "none",
    touchAction: "pan-y",
  },
  card: {
    position: "relative",
    borderRadius: "14px",
    boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
    border: "2px solid #e8e8e8",
    minHeight: "220px",
    padding: "16px 20px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    boxSizing: "border-box",
    willChange: "transform, opacity",
    transformStyle: "preserve-3d",
    perspective: "1000px",
    background: "#fff",
  },
  cardText: {
    fontSize: "18px",
    fontWeight: "500",
    textAlign: "center",
    lineHeight: "1.5",
    color: "#333",
    wordBreak: "break-word",
  },
  cardImage: {
    maxWidth: "100%",
    maxHeight: "100px",
    borderRadius: "8px",
    marginTop: "10px",
  },
  cardAudio: {
    width: "100%",
    maxWidth: "240px",
    marginTop: "10px",
    height: "30px",
  },
  cardTtsBtn: {
    position: "absolute",
    bottom: "8px",
    right: "8px",
    width: "30px",
    height: "30px",
    border: "none",
    borderRadius: "50%",
    background: "rgba(0,0,0,0.08)",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "12px",
    zIndex: 10,
    transition: "all 0.2s",
  },
  hint: {
    marginTop: "12px",
    fontSize: "11px",
    color: "#bbb",
  },
  buttonsRow: {
    display: "flex",
    gap: "10px",
    marginBottom: "12px",
  },
  actionBtn: {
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
};
