import React, { useState, useEffect } from "react";
import { useToast } from "../../contexts/ToastContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { cardSetsApi } from "../../features/cardSets/api/cardSetsApi";
import { CardSideEditor } from "../../features/cardSets";
import { faXmark, faPlus, faArrowRight, faSpinner } from "../../utils/icons";
import { translateText } from "../../features/speech/api/speechApi";

const LANG_STORAGE_KEY = "card_language_preferences";

export default function AddCardModal({
  setId,
  onClose,
  onAdd,
  currentTheme,
  insertPosition,
}) {
  const toast = useToast();
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [loading, setLoading] = useState(false);

  // Медиа
  const [frontImage, setFrontImage] = useState(null);
  const [frontAudio, setFrontAudio] = useState(null);
  const [frontVideo, setFrontVideo] = useState(null);
  const [backImage, setBackImage] = useState(null);
  const [backAudio, setBackAudio] = useState(null);
  const [backVideo, setBackVideo] = useState(null);

  // Языки сторон - загружаем из localStorage или используем значения по умолчанию
  const [frontLang, setFrontLang] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved ? JSON.parse(saved).frontLang || "ru" : "ru";
    } catch {
      return "ru";
    }
  });
  
  const [backLang, setBackLang] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved ? JSON.parse(saved).backLang || "ru" : "ru";
    } catch {
      return "ru";
    }
  });

  // Сохраняем выбор языка при изменении
  useEffect(() => {
    try {
      localStorage.setItem(
        LANG_STORAGE_KEY,
        JSON.stringify({ frontLang, backLang })
      );
    } catch (error) {
      console.error("Failed to save language preferences:", error);
    }
  }, [frontLang, backLang]);

  // Состояние для перевода
  const [translating, setTranslating] = useState(false);

  const handleTranslate = async () => {
    if (!front.trim()) return;
    setTranslating(true);
    try {
      const res = await translateText(front, backLang);
      setBack(res.translated_text);
    } catch (error) {
      toast.error("Ошибка перевода");
    } finally {
      setTranslating(false);
    }
  };

  // Валидация
  const [showValidation, setShowValidation] = useState(false);
  const frontHasContent = () =>
    front.trim() || frontImage || frontAudio || frontVideo;
  const backHasContent = () =>
    back.trim() || backImage || backAudio || backVideo;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!frontHasContent() || !backHasContent()) {
      setShowValidation(true);
      return;
    }
    setShowValidation(false);
    setLoading(true);

    try {
      // insertPosition — это индекс в массиве (0-based), после которого вставляем
      // null/undefined = добавить в конец (без указания позиции)
      // Бэкенд ожидает position (1-based) — позицию новой карточки
      const apiPosition =
        insertPosition !== null && insertPosition !== undefined
          ? insertPosition + 1
          : undefined;

      const response = await cardSetsApi.createCard(setId, {
        front: front.trim(),
        back: back.trim(),
        position: apiPosition,
        front_lang: frontLang,
        back_lang: backLang,
        front_image: frontImage,
        front_audio: frontAudio,
        front_video: frontVideo,
        back_image: backImage,
        back_audio: backAudio,
        back_video: backVideo,
      });
      onAdd(response.data);
    } catch (error) {
      toast.error("Ошибка: " + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={styles.overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          ...styles.modal,
          background: currentTheme?.surface || "#fff",
          color: currentTheme?.text || "#333",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Шапка */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <h2 style={{ margin: 0, color: currentTheme?.text || "#333" }}>
              <FontAwesomeIcon
                icon={faPlus}
                style={{ marginRight: "8px", opacity: 0.7 }}
              />
              {insertPosition !== null && insertPosition !== undefined
                ? `Создать карточку (позиция ${insertPosition + 1})`
                : "Создать карточку"}
            </h2>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Две колонки с кнопкой перевода между ними */}
          <div style={styles.twoColumnsWithTranslate}>
            <CardSideEditor
              side="front"
              text={front}
              onTextChange={(v) => {
                setFront(v);
                setShowValidation(false);
              }}
              image={frontImage}
              audio={frontAudio}
              video={frontVideo}
              onImageChange={(v) => {
                setFrontImage(v);
                setShowValidation(false);
              }}
              onAudioChange={(v) => {
                setFrontAudio(v);
                setShowValidation(false);
              }}
              onVideoChange={(v) => {
                setFrontVideo(v);
                setShowValidation(false);
              }}
              currentTheme={currentTheme}
              lang={frontLang}
              onLangChange={setFrontLang}
              isFrontSide={true}
              isInvalid={showValidation && !frontHasContent()}
            />

            {/* Кнопка перевода между колонками */}
            <div style={styles.translateColumn}>
              <button
                type="button"
                onClick={handleTranslate}
                disabled={translating || !front.trim()}
                style={{
                  ...styles.translateButton,
                  background: translating
                    ? "#95a5a6"
                    : `${currentTheme?.primary || "#3498db"}20`,
                  color: translating
                    ? "#fff"
                    : currentTheme?.primary || "#3498db",
                  cursor: translating || !front.trim() ? "not-allowed" : "pointer",
                  opacity: translating || !front.trim() ? 0.5 : 1,
                }}
                title={`Перевести с ${frontLang.toUpperCase()} на ${backLang.toUpperCase()}`}
              >
                <FontAwesomeIcon
                  icon={translating ? faSpinner : faArrowRight}
                  spin={translating}
                />
              </button>
              <div style={styles.translateLabel}>
                {frontLang.toUpperCase()} → {backLang.toUpperCase()}
              </div>
            </div>

            <CardSideEditor
              side="back"
              text={back}
              onTextChange={(v) => {
                setBack(v);
                setShowValidation(false);
              }}
              image={backImage}
              audio={backAudio}
              video={backVideo}
              onImageChange={(v) => {
                setBackImage(v);
                setShowValidation(false);
              }}
              onAudioChange={(v) => {
                setBackAudio(v);
                setShowValidation(false);
              }}
              onVideoChange={(v) => {
                setBackVideo(v);
                setShowValidation(false);
              }}
              currentTheme={currentTheme}
              lang={backLang}
              onLangChange={setBackLang}
              isFrontSide={false}
              isInvalid={showValidation && !backHasContent()}
            />
          </div>

          {/* Кнопки */}
          <div style={styles.actions}>
            <button
              type="button"
              onClick={onClose}
              style={{
                ...styles.cancelButton,
                background: currentTheme?.backgroundSecondary || "#f0f0f0",
                color: currentTheme?.text || "#333",
              }}
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                ...styles.submitButton,
                background: `linear-gradient(135deg, ${currentTheme?.primary || "#3498db"}, ${currentTheme?.secondary || "#9b59b6"})`,
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? "Добавление..." : "Добавить"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: "rgba(0,0,0,0.6)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modal: {
    padding: "24px",
    borderRadius: "16px",
    width: "95%",
    maxWidth: "1100px",
    maxHeight: "90vh",
    overflowY: "auto",
    boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
  },
  closeBtn: {
    width: "36px",
    height: "36px",
    border: "none",
    borderRadius: "50%",
    background: "rgba(0,0,0,0.08)",
    color: "#666",
    fontSize: "18px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "background 0.2s",
  },
  twoColumnsWithTranslate: {
    display: "grid",
    gridTemplateColumns: "1fr auto 1fr",
    gap: "16px",
    alignItems: "start",
  },
  translateColumn: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    paddingTop: "40px",
  },
  translateButton: {
    width: "40px",
    height: "40px",
    borderRadius: "50%",
    border: "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "16px",
    transition: "all 0.2s",
  },
  translateLabel: {
    marginTop: "8px",
    fontSize: "12px",
    opacity: 0.7,
    textAlign: "center",
    whiteSpace: "nowrap",
  },
  actions: {
    display: "flex",
    gap: "12px",
    justifyContent: "flex-end",
    marginTop: "20px",
    paddingTop: "16px",
    borderTop: "1px solid var(--nt-border, #e0e0e0)",
  },
  cancelButton: {
    padding: "10px 20px",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "14px",
  },
  submitButton: {
    padding: "10px 24px",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "14px",
  },
};
