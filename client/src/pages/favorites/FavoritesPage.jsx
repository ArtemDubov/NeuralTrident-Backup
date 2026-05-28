import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTheme } from "../../contexts/ThemeContext";
import { cardSetsApi } from "../../features/cardSets/api/cardSetsApi";
import { favoritesApi } from "../../features/favorites";
import TagsOverflow from "../../components/common/TagsOverflow";
import PageShell from "../../components/layout/PageShell";
import {
  faStar,
  faBook,
  faLayerGroup,
  faList,
  faThLarge,
} from "../../utils/icons";

export default function FavoritesPage() {
  const { currentTheme } = useTheme();
  const [activeTab, setActiveTab] = useState("sets");
  const [sets, setSets] = useState([]);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cardViewMode, setCardViewMode] = useState("grid"); // 'grid' | 'list'

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    setLoading(true);
    try {
      const [setIds, cardIds] = await Promise.all([
        favoritesApi.getList("card_set"),
        favoritesApi.getList("card"),
      ]);

      // Загружаем наборы
      if (setIds.length > 0) {
        const response = await cardSetsApi.getCardSets(true);
        const allSets = response.data;
        setSets(allSets.filter((s) => setIds.includes(s.id)));
      } else {
        setSets([]);
      }

      // Загружаем карточки
      if (cardIds.length > 0) {
        const response = await cardSetsApi.getCardSets(true);
        const allCards = [];
        for (const set of response.data) {
          if (set.cards) {
            for (const card of set.cards) {
              if (cardIds.includes(card.id)) {
                allCards.push({ ...card, setName: set.title, setId: set.id });
              }
            }
          }
        }
        setCards(allCards);
      } else {
        setCards([]);
      }
    } catch (error) {
      console.error("Error loading favorites:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavorite = async (type, id) => {
    try {
      await favoritesApi.remove(type, id);
      if (type === "card_set") {
        setSets(sets.filter((s) => s.id !== id));
      } else {
        setCards(cards.filter((c) => c.id !== id));
      }
    } catch (error) {
      console.error("Error removing favorite:", error);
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
          Загрузка избранного...
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell currentTheme={currentTheme}>
      <div style={styles.header}>
        <h1 style={{ color: currentTheme.text }}>
          <FontAwesomeIcon
            icon={faStar}
            style={{ marginRight: "8px", color: "#f1c40f" }}
          />
          Избранное
        </h1>
      </div>

      {/* Табы */}
      <div style={styles.tabs}>
        <button
          onClick={() => setActiveTab("sets")}
          style={{
            ...styles.tab,
            background:
              activeTab === "sets"
                ? currentTheme.primary
                : currentTheme.backgroundSecondary,
            color: activeTab === "sets" ? "#fff" : currentTheme.text,
          }}
        >
          <FontAwesomeIcon icon={faBook} style={{ marginRight: "6px" }} />
          Наборы ({sets.length})
        </button>
        <button
          onClick={() => setActiveTab("cards")}
          style={{
            ...styles.tab,
            background:
              activeTab === "cards"
                ? currentTheme.primary
                : currentTheme.backgroundSecondary,
            color: activeTab === "cards" ? "#fff" : currentTheme.text,
          }}
        >
          <FontAwesomeIcon icon={faLayerGroup} style={{ marginRight: "6px" }} />
          Карточки ({cards.length})
        </button>
      </div>

      {/* Наборы — только плитка */}
      {activeTab === "sets" &&
        (sets.length === 0 ? (
          <div style={styles.empty}>
            <p style={{ color: currentTheme.textSecondary }}>
              В избранном пока пусто
            </p>
            <p style={{ color: currentTheme.textMuted, fontSize: "14px" }}>
              Нажмите на звёздочку у набора, чтобы добавить его сюда
            </p>
          </div>
        ) : (
          <div style={styles.grid}>
            {sets.map((set) => (
              <div key={set.id} className="nt-fav-card">
                <button
                  className="nt-fav-card-remove"
                  onClick={() => handleRemoveFavorite("card_set", set.id)}
                  title="Убрать из избранного"
                >
                  <FontAwesomeIcon icon={faStar} />
                </button>

                <Link to={`/card-sets/${set.id}`} style={styles.cardLink}>
                  <h3 style={{ color: currentTheme.text }}>{set.title}</h3>
                  {set.description && (
                    <p
                      style={{
                        color: currentTheme.textSecondary,
                        fontSize: "14px",
                        margin: "4px 0",
                      }}
                    >
                      {set.description}
                    </p>
                  )}
                  <p style={{ ...styles.meta, color: currentTheme.textMuted }}>
                    {set.cards?.length || 0} карточек
                  </p>
                </Link>

                {set.tags && set.tags.length > 0 && (
                  <TagsOverflow
                    tags={set.tags.map((t) => t.name)}
                    currentTheme={currentTheme}
                  />
                )}
              </div>
            ))}
          </div>
        ))}

      {/* Карточки — список/плитка */}
      {activeTab === "cards" &&
        (cards.length === 0 ? (
          <div style={styles.empty}>
            <p style={{ color: currentTheme.textSecondary }}>
              Избранных карточек пока нет
            </p>
            <p style={{ color: currentTheme.textMuted, fontSize: "14px" }}>
              Нажмите на звёздочку у карточки, чтобы добавить её сюда
            </p>
          </div>
        ) : (
          <div>
            {/* Переключатель вида */}
            <div style={styles.viewToggle}>
              <button
                onClick={() => setCardViewMode(cardViewMode === "list" ? "grid" : "list")}
                style={{
                  ...styles.viewBtn,
                  background: currentTheme.backgroundSecondary,
                  color: currentTheme.text,
                }}
                title={cardViewMode === "list" ? "Переключить на плитку" : "Переключить на список"}
              >
                <FontAwesomeIcon icon={cardViewMode === "list" ? faThLarge : faList} />
              </button>
            </div>

            {cardViewMode === "grid" ? (
              <div style={styles.grid}>
                {cards.map((card) => (
                  <div key={card.id} className="nt-fav-card">
                    <button
                      className="nt-fav-card-remove"
                      onClick={() => handleRemoveFavorite("card", card.id)}
                      title="Убрать из избранного"
                    >
                      <FontAwesomeIcon icon={faStar} />
                    </button>

                    <Link
                      to={`/card-sets/${card.setId}`}
                      style={styles.cardLink}
                    >
                      <h3 style={{ color: currentTheme.text }}>{card.front}</h3>
                      <p
                        style={{
                          color: currentTheme.success,
                          fontSize: "14px",
                          margin: "4px 0",
                        }}
                      >
                        {card.back}
                      </p>
                      <p
                        style={{
                          ...styles.meta,
                          color: currentTheme.textMuted,
                        }}
                      >
                        {card.setName}
                      </p>
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div style={styles.cardList}>
                {cards.map((card) => (
                  <div
                    key={card.id}
                    className="nt-fav-card"
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: "16px",
                    }}
                  >
                    <button
                      className="nt-fav-card-remove"
                      onClick={() => handleRemoveFavorite("card", card.id)}
                      title="Убрать из избранного"
                    >
                      <FontAwesomeIcon icon={faStar} />
                    </button>

                    <Link
                      to={`/card-sets/${card.setId}`}
                      style={{ ...styles.cardLink, flex: 1 }}
                    >
                      <div style={styles.cardListContent}>
                        <span
                          style={{ color: currentTheme.text, fontWeight: 500 }}
                        >
                          {card.front}
                        </span>
                        <span
                          style={{
                            color: currentTheme.success,
                            fontSize: "13px",
                          }}
                        >
                          {card.back}
                        </span>
                        <span
                          style={{
                            fontSize: "11px",
                            color: currentTheme.textMuted,
                          }}
                        >
                          {card.setName}
                        </span>
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
    </PageShell>
  );
}

const styles = {
  header: {
    marginBottom: "20px",
  },
  tabs: {
    display: "flex",
    gap: "8px",
    marginBottom: "24px",
  },
  tab: {
    padding: "10px 20px",
    border: "none",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: "500",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    transition: "all 0.2s",
  },
  empty: {
    textAlign: "center",
    padding: "60px 20px",
  },
  viewToggle: {
    display: "flex",
    gap: "6px",
    marginBottom: "16px",
  },
  viewBtn: {
    width: "36px",
    height: "36px",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "14px",
    transition: "all 0.2s",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
    gap: "16px",
  },
  cardLink: {
    textDecoration: "none",
    display: "block",
    cursor: "pointer",
  },
  meta: {
    fontSize: "13px",
    marginTop: "4px",
  },
  cardList: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  cardListContent: {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  },
};
