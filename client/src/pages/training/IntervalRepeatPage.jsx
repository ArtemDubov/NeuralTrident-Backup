import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTheme } from "../../contexts/ThemeContext";
import { loadTrainingSettings } from "../../components/common/TrainingSettings";
import TrainingSettings from "../../components/common/TrainingSettings";
import { trainingApi } from "../../features/training/api/trainingApi";
import { CardMedia, TrainingPlaybackSettings } from "../../features/media";
import PageShell from "../../components/layout/PageShell";
import { faRotateRight, faLightbulb } from "../../utils/icons";

export default function IntervalRepeatPage() {
  const { setId } = useParams();
  const navigate = useNavigate();
  const { currentTheme } = useTheme();
  const trainingSettings = loadTrainingSettings();
  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(null);
  const cardSetId = setId ? parseInt(setId) : null;

  // Настройки воспроизведения
  const [autoPlayEnabled, setAutoPlayEnabled] = useState(false);
  const [playFront, setPlayFront] = useState(true);
  const [playBack, setPlayBack] = useState(true);

  useEffect(() => {
    loadCards();
  }, []);

  const loadCards = async () => {
    try {
      const [cardsResponse, statusResponse] = await Promise.all([
        trainingApi.getIntervalCards(cardSetId),
        trainingApi.getIntervalStatus(),
      ]);

      setCards(cardsResponse.data);
      setStatus(statusResponse.data);

      if (cardsResponse.data.length === 0) {
        setCompleted(true);
      }
    } catch (error) {
      console.error("Error loading cards:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = async (quality) => {
    const card = cards[currentIndex];

    try {
      await trainingApi.submitIntervalAnswer(card.id, quality);

      if (currentIndex < cards.length - 1) {
        setCurrentIndex(currentIndex + 1);
        setShowAnswer(false);
      } else {
        // Завершаем сессию интервального повторения
        await trainingApi.completeIntervalSession(cards.length, cardSetId);
        window.dispatchEvent(new Event("trainingCompleted"));
        setCompleted(true);
      }
    } catch (error) {
      console.error("Error submitting answer:", error);
    }
  };

  if (loading) {
    return <div style={styles.loading}>Загрузка карточек...</div>;
  }

  if (completed && cards.length === 0) {
    return (
      <div style={styles.container}>
        <div style={styles.completeCard}>
          <h1 style={styles.completeTitle}>
            {status?.cards_ready === 0 ? "🎉 Всё готово!" : "⏰ Придите позже"}
          </h1>
          <p style={styles.completeText}>
            {status?.message || "На данный момент нет карточек для повторения"}
          </p>
          <p style={styles.completeSubtext}>
            Алгоритм запланировал следующие повторения на другое время
          </p>
          <button onClick={() => navigate("/card-sets")} style={styles.button}>
            К наборам
          </button>
        </div>
      </div>
    );
  }

  if (completed) {
    return (
      <div style={styles.container}>
        <div style={styles.completeCard}>
          <h1 style={styles.completeTitle}>🎉 Повторение завершено!</h1>
          <p style={styles.completeText}>
            Вы повторили {cards.length} карточек
          </p>
          <button onClick={() => navigate("/card-sets")} style={styles.button}>
            К наборам
          </button>
        </div>
      </div>
    );
  }

  const card = cards[currentIndex];

  return (
    <PageShell
      currentTheme={currentTheme}
      showBackButton={true}
      backTo={`/card-sets`}
      backText="Назад к набору"
    >
      <div style={styles.content}>
        <div style={styles.innerHeader}>
          <h1>
            <FontAwesomeIcon
              icon={faRotateRight}
              style={{ marginRight: "8px" }}
            />
            Интервальное повторение
          </h1>
          <p>
            Карточка {currentIndex + 1} из {cards.length}
          </p>
        </div>

        {/* Настройки воспроизведения */}
        <TrainingPlaybackSettings
          currentTheme={currentTheme}
          autoPlayEnabled={autoPlayEnabled}
          playFront={playFront}
          playBack={playBack}
          onAutoPlayChange={setAutoPlayEnabled}
          onPlayFrontChange={setPlayFront}
          onPlayBackChange={setPlayBack}
        />
      </div>

      <div style={styles.progressBar}>
        <div
          style={{
            ...styles.progressFill,
            width: `${((currentIndex + 1) / cards.length) * 100}%`,
          }}
        />
      </div>

      <div style={styles.cardContainer}>
        <div style={styles.card}>
          <div style={styles.cardSide}>
            <span style={styles.cardLabel}>Вопрос:</span>
            <p style={styles.cardText}>{card.front}</p>
            {/* Медиа для вопроса */}
            <CardMedia
              image={card.front_image}
              audio={card.play_front ? card.front_audio : null}
              video={card.play_front ? card.front_video : null}
              autoPlay={card.auto_play_enabled && card.play_front}
              playEnabled={card.play_front}
              currentTheme={currentTheme}
            />
          </div>

          {!showAnswer ? (
            <button
              onClick={() => setShowAnswer(true)}
              style={styles.showButton}
            >
              👁️ Показать ответ
            </button>
          ) : (
            <div style={styles.answer}>
              <span style={styles.cardLabel}>Ответ:</span>
              <p style={{ ...styles.cardText, color: "#2ecc71" }}>
                {card.back}
              </p>
              {/* Медиа для ответа */}
              <CardMedia
                image={card.back_image}
                audio={card.play_back ? card.back_audio : null}
                video={card.play_back ? card.back_video : null}
                autoPlay={card.auto_play_enabled && card.play_back}
                playEnabled={card.play_back}
                currentTheme={currentTheme}
              />

              <div style={styles.qualityButtons}>
                <p style={styles.qualityLabel}>
                  Оцените, насколько хорошо запомнили:
                </p>
                <div style={styles.buttonsRow}>
                  <button
                    onClick={() => handleAnswer(1)}
                    style={styles.qualityButton1}
                  >
                    1<br />
                    <small>Плохо</small>
                  </button>
                  <button
                    onClick={() => handleAnswer(2)}
                    style={styles.qualityButton2}
                  >
                    2<br />
                    <small>С трудом</small>
                  </button>
                  <button
                    onClick={() => handleAnswer(3)}
                    style={styles.qualityButton3}
                  >
                    3<br />
                    <small>Нормально</small>
                  </button>
                  <button
                    onClick={() => handleAnswer(4)}
                    style={styles.qualityButton4}
                  >
                    4<br />
                    <small>Хорошо</small>
                  </button>
                  <button
                    onClick={() => handleAnswer(5)}
                    style={styles.qualityButton5}
                  >
                    5<br />
                    <small>Отлично</small>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div style={styles.info}>
        <p>
          <FontAwesomeIcon icon={faLightbulb} style={{ marginRight: "6px" }} />
          <strong>Как это работает:</strong>
        </p>
        <p>Чем выше оценка, тем больше интервал до следующего повторения</p>
        <p>Оценка 1-2 → повторение через 1 день</p>
        <p>Оценка 4-5 → повторение через несколько дней/недель</p>
      </div>

      {/* Настройки тренировки */}
      <TrainingSettings currentTheme={currentTheme} />
    </PageShell>
  );
}

const styles = {
  content: {
    maxWidth: "800px",
    margin: "0 auto",
  },
  innerHeader: {
    textAlign: "center",
    marginBottom: "30px",
  },
  progressBar: {
    width: "100%",
    maxWidth: "600px",
    height: "8px",
    background: "rgba(255,255,255,0.3)",
    borderRadius: "4px",
    overflow: "hidden",
    marginBottom: "30px",
  },
  progressFill: {
    height: "100%",
    background: "white",
    transition: "width 0.3s",
  },
  cardContainer: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  card: {
    background: "white",
    padding: "40px",
    borderRadius: "16px",
    boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
    width: "100%",
    maxWidth: "700px",
    textAlign: "center",
  },
  cardSide: {
    marginBottom: "24px",
  },
  cardLabel: {
    display: "block",
    fontSize: "14px",
    color: "#666",
    marginBottom: "8px",
    textTransform: "uppercase",
    letterSpacing: "1px",
  },
  cardText: {
    fontSize: "28px",
    fontWeight: "600",
    color: "#333",
    margin: 0,
  },
  showButton: {
    padding: "14px 32px",
    background: "linear-gradient(135deg, #2ecc71 0%, #27ae60 100%)",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    cursor: "pointer",
  },
  answer: {
    marginTop: "20px",
  },
  qualityButtons: {
    marginTop: "30px",
  },
  qualityLabel: {
    marginBottom: "16px",
    color: "#666",
  },
  buttonsRow: {
    display: "flex",
    gap: "8px",
    justifyContent: "center",
    flexWrap: "wrap",
  },
  qualityButton1: {
    padding: "12px 20px",
    background: "#e74c3c",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    minWidth: "70px",
  },
  qualityButton2: {
    padding: "12px 20px",
    background: "#e67e22",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    minWidth: "70px",
  },
  qualityButton3: {
    padding: "12px 20px",
    background: "#f1c40f",
    color: "#333",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    minWidth: "70px",
  },
  qualityButton4: {
    padding: "12px 20px",
    background: "#3498db",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    minWidth: "70px",
  },
  qualityButton5: {
    padding: "12px 20px",
    background: "#2ecc71",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    minWidth: "70px",
  },
  info: {
    background: "rgba(255,255,255,0.9)",
    padding: "20px 30px",
    borderRadius: "12px",
    maxWidth: "600px",
    marginTop: "30px",
    textAlign: "center",
  },
  completeCard: {
    background: "white",
    padding: "40px",
    borderRadius: "16px",
    boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
    textAlign: "center",
    maxWidth: "500px",
    marginTop: "60px",
  },
  completeTitle: {
    fontSize: "32px",
    marginBottom: "16px",
  },
  completeText: {
    fontSize: "18px",
    color: "#666",
    marginBottom: "24px",
  },
  completeSubtext: {
    color: "#999",
    marginBottom: "30px",
  },
  button: {
    padding: "14px 28px",
    background: "linear-gradient(135deg, #2ecc71 0%, #27ae60 100%)",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    cursor: "pointer",
  },
  loading: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
    fontSize: "20px",
    color: "white",
  },
};
