import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../../contexts/ThemeContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { guestApi } from "../../features/guest/api/guestApi";
import PageShell from "../../components/layout/PageShell";
import { faGraduationCap } from "../../utils/icons";

export default function GuestPage() {
  const { currentTheme } = useTheme();
  const [sets, setSets] = useState([]);
  const [selectedSet, setSelectedSet] = useState(null);
  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSets();
  }, []);

  const loadSets = async () => {
    try {
      const response = await guestApi.getSets();
      setSets(response.data);
    } catch (error) {
      console.error("Error loading sets:", error);
    } finally {
      setLoading(false);
    }
  };

  const startTraining = async (setId) => {
    try {
      const response = await guestApi.getSetCards(setId);
      setSelectedSet(response.data);
      setCards(response.data.cards || []);
      setCurrentIndex(0);
      setShowAnswer(false);
      setCompleted(false);
    } catch (error) {
      console.error("Error starting training:", error);
    }
  };

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowAnswer(false);
    } else {
      setCompleted(true);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setShowAnswer(false);
    }
  };

  if (loading) {
    return (
      <PageShell currentTheme={currentTheme}>
        <div style={styles.loading}>Загрузка...</div>
      </PageShell>
    );
  }

  // Режим тренировки
  if (selectedSet && cards.length > 0 && !completed) {
    const card = cards[currentIndex];
    return (
      <PageShell
        currentTheme={currentTheme}
        showBackButton={true}
        backTo="/guest"
        backText="Назад к наборам"
      >
        <div style={styles.trainingHeader}>
          <h2>{selectedSet.title}</h2>
        </div>

        <div style={styles.progress}>
          <div style={styles.progressBar}>
            <div
              style={{
                ...styles.progressFill,
                width: `${((currentIndex + 1) / cards.length) * 100}%`,
              }}
            />
          </div>
          <span>
            {currentIndex + 1} / {cards.length}
          </span>
        </div>

        <div style={styles.cardContainer}>
          <div style={styles.card}>
            <div style={styles.cardFront}>
              <h3>{card.front}</h3>
            </div>

            {!showAnswer ? (
              <button
                onClick={() => setShowAnswer(true)}
                style={styles.showButton}
              >
                👁️ Показать перевод
              </button>
            ) : (
              <div style={styles.answer}>
                <p style={styles.answerText}>{card.back}</p>
                <button
                  onClick={() => setShowAnswer(false)}
                  style={styles.hideButton}
                >
                  🙈 Скрыть
                </button>
              </div>
            )}
          </div>
        </div>

        <div style={styles.controls}>
          <button
            onClick={handlePrev}
            style={styles.button}
            disabled={currentIndex === 0}
          >
            ← Назад
          </button>
          <button onClick={handleNext} style={styles.buttonPrimary}>
            {currentIndex === cards.length - 1 ? "✓ Завершить" : "Далее →"}
          </button>
        </div>
      </PageShell>
    );
  }

  // Завершено
  if (completed) {
    return (
      <PageShell
        currentTheme={currentTheme}
        showBackButton={true}
        backTo="/guest"
        backText="Назад к наборам"
      >
        <div style={styles.completeCard}>
          <h1 style={styles.completeTitle}>🎉 Поздравляем!</h1>
          <p style={styles.completeText}>
            Вы прошли все {cards.length} карточек из набора "
            {selectedSet?.title}"
          </p>
          <div style={styles.completeActions}>
            <Link to="/guest" style={styles.button}>
              К наборам
            </Link>
            <button
              onClick={() => startTraining(selectedSet.id)}
              style={styles.buttonPrimary}
            >
              Повторить
            </button>
          </div>
        </div>
      </PageShell>
    );
  }

  // Выбор набора
  return (
    <PageShell currentTheme={currentTheme}>
      <div style={styles.guestHeader}>
        <h1>
          <FontAwesomeIcon
            icon={faGraduationCap}
            style={{ marginRight: "8px" }}
          />
          NeuralCards - Гостевой режим
        </h1>
        <p>Выберите набор для тренировки</p>
      </div>

      <div style={styles.setsGrid}>
        {sets.map((set) => (
          <div key={set.id} style={styles.setCard}>
            <h3>{set.title}</h3>
            <p>{set.description}</p>
            <p style={styles.cardsCount}>{set.cards_count} карточек</p>
            <button
              onClick={() => startTraining(set.id)}
              style={styles.buttonPrimary}
            >
              Начать тренировку
            </button>
          </div>
        ))}
      </div>

      <div style={styles.authPrompt}>
        <p>
          Хотите сохранить прогресс?{" "}
          <Link to="/login" style={styles.link}>
            Войти
          </Link>{" "}
          |{" "}
          <Link to="/register" style={styles.link}>
            Зарегистрироваться
          </Link>
        </p>
      </div>
    </PageShell>
  );
}

const styles = {
  guestHeader: {
    textAlign: "center",
    marginBottom: "40px",
  },
  setsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
    gap: "24px",
    marginBottom: "40px",
  },
  setCard: {
    background: "white",
    padding: "24px",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  },
  cardsCount: {
    color: "#666",
    fontSize: "14px",
    marginBottom: "16px",
  },
  buttonPrimary: {
    width: "100%",
    padding: "12px",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    cursor: "pointer",
    fontWeight: "600",
  },
  authPrompt: {
    textAlign: "center",
    padding: "20px",
    background: "white",
    borderRadius: "12px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  },
  link: {
    color: "#667eea",
    textDecoration: "underline",
  },
  trainingHeader: {
    marginBottom: "24px",
  },
  backLink: {
    color: "#667eea",
    textDecoration: "none",
    display: "inline-block",
    marginBottom: "16px",
  },
  progress: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
    marginBottom: "24px",
  },
  progressBar: {
    flex: 1,
    height: "8px",
    background: "rgba(0,0,0,0.1)",
    borderRadius: "4px",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    transition: "width 0.3s",
  },
  cardContainer: {
    maxWidth: "600px",
    margin: "0 auto 24px",
  },
  card: {
    background: "white",
    padding: "40px",
    borderRadius: "12px",
    boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
    textAlign: "center",
    minHeight: "200px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  },
  cardFront: {
    marginBottom: "24px",
  },
  showButton: {
    padding: "12px 24px",
    background: "#667eea",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    cursor: "pointer",
  },
  answer: {
    marginTop: "16px",
  },
  answerText: {
    fontSize: "18px",
    color: "#666",
    marginBottom: "16px",
  },
  hideButton: {
    padding: "8px 16px",
    background: "#e0e0e0",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  controls: {
    display: "flex",
    justifyContent: "center",
    gap: "16px",
    maxWidth: "600px",
    margin: "0 auto",
  },
  button: {
    padding: "12px 24px",
    background: "#e0e0e0",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    cursor: "pointer",
  },
  completeCard: {
    maxWidth: "600px",
    margin: "0 auto",
    background: "white",
    padding: "40px",
    borderRadius: "12px",
    boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
    textAlign: "center",
  },
  completeTitle: {
    fontSize: "32px",
    marginBottom: "16px",
  },
  completeText: {
    fontSize: "18px",
    color: "#666",
    marginBottom: "32px",
  },
  completeActions: {
    display: "flex",
    gap: "16px",
    justifyContent: "center",
  },
};
