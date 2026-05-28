import React, { useState, useEffect } from "react";
import { useToast } from "../../contexts/ToastContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { cardSetsApi } from "../../features/cardSets/api/cardSetsApi";
import { faXmark, faSave, faSpinner, faList } from "../../utils/icons";

export default function EditSetModal({ set, onClose, onUpdate, currentTheme }) {
  const toast = useToast();
  const [title, setTitle] = useState(set?.title || "");
  const [description, setDescription] = useState(set?.description || "");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState(
    set?.tags ? set.tags.map((t) => t.name || t) : []
  );
  const [isPublic, setIsPublic] = useState(set?.is_public || false);
  const [loading, setLoading] = useState(false);

  // Валидация
  const [showValidation, setShowValidation] = useState(false);
  const titleValid = title.trim().length >= 3 && title.trim().length <= 100;
  const descriptionValid = !description || description.trim().length <= 500;

  useEffect(() => {
    if (set) {
      setTitle(set.title || "");
      setDescription(set.description || "");
      setTags(set.tags ? set.tags.map((t) => t.name || t) : []);
      setIsPublic(set.is_public || false);
    }
  }, [set]);

  const handleTagInput = (e) => {
    const value = e.target.value;
    
    // Проверяем разделители: запятая, точка или Enter
    const separators = /[,.\n]/;
    
    if (separators.test(value)) {
      // Разделяем по всем возможным разделителям
      const parts = value.split(separators).map(p => p.trim()).filter(p => p.length > 0);
      
      // Добавляем все части как теги с проверкой ограничений
      if (parts.length > 0 && tags.length < 10) {
        const newTags = [...tags];
        parts.forEach(part => {
          // Ограничение: максимум 10 символов и максимум 10 тегов
          const trimmedPart = part.substring(0, 10);
          if (!newTags.includes(trimmedPart) && newTags.length < 10) {
            newTags.push(trimmedPart);
          }
        });
        setTags(newTags);
      }
      
      // Очищаем поле ввода
      setTagInput("");
    } else {
      // Ограничиваем ввод в реальном времени до 10 символов
      setTagInput(value.substring(0, 10));
    }
  };

  const handleTagKeyDown = (e) => {
    // Обработка Enter
    if (e.key === "Enter") {
      e.preventDefault();
      const tagValue = tagInput.trim().substring(0, 10);
      if (tagValue && !tags.includes(tagValue) && tags.length < 10) {
        setTags([...tags, tagValue]);
        setTagInput("");
      }
    }
    // Обработка Backspace для удаления последнего тега
    else if (e.key === "Backspace" && tagInput === "" && tags.length > 0) {
      setTags(tags.slice(0, -1));
    }
  };

  const removeTag = (indexToRemove) => {
    setTags(tags.filter((_, index) => index !== indexToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!titleValid || !descriptionValid) {
      setShowValidation(true);
      return;
    }
    setShowValidation(false);
    setLoading(true);

    try {
      const response = await cardSetsApi.updateCardSet(set.id, {
        title: title.trim(),
        description: description.trim() || null,
        tags: tags,
        is_public: isPublic,
      });

      toast.success("Набор обновлен!");
      onUpdate(response.data);
      onClose();
    } catch (error) {
      console.error("Error updating set:", error);
      toast.error(error.response?.data?.detail || "Ошибка при обновлении набора");
    } finally {
      setLoading(false);
    }
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const modalStyles = {
    overlay: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: "rgba(0,0,0,0.5)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 1000,
      backdropFilter: "blur(4px)",
    },
    modal: {
      background: currentTheme.surface,
      borderRadius: "16px",
      padding: "24px",
      maxWidth: "600px",
      width: "90%",
      maxHeight: "90vh",
      overflowY: "auto",
      boxShadow: "0 10px 40px rgba(0,0,0,0.3)",
      position: "relative",
    },
    header: {
      marginBottom: "20px",
      paddingRight: "40px",
    },
    closeBtn: {
      position: "absolute",
      top: "16px",
      right: "16px",
      background: "none",
      border: "none",
      fontSize: "20px",
      cursor: "pointer",
      color: currentTheme.textSecondary,
      padding: "8px",
      borderRadius: "8px",
      transition: "all 0.2s",
    },
    formGroup: {
      marginBottom: "16px",
    },
    label: {
      display: "block",
      marginBottom: "6px",
      fontWeight: "600",
      fontSize: "14px",
      color: currentTheme.text,
    },
    input: {
      width: "100%",
      padding: "10px 12px",
      border: `1px solid ${currentTheme.border}`,
      borderRadius: "8px",
      fontSize: "14px",
      outline: "none",
      transition: "border-color 0.2s",
      background: currentTheme.background,
      color: currentTheme.text,
      fontFamily: "inherit",
    },
    textarea: {
      width: "100%",
      padding: "10px 12px",
      border: `1px solid ${currentTheme.border}`,
      borderRadius: "8px",
      fontSize: "14px",
      outline: "none",
      resize: "vertical",
      fontFamily: "inherit",
      minHeight: "80px",
      background: currentTheme.background,
      color: currentTheme.text,
    },
    charCounter: {
      fontSize: "11px",
      textAlign: "right",
      marginTop: "4px",
      color: currentTheme.textMuted,
    },
    tagContainer: {
      display: "flex",
      flexWrap: "wrap",
      gap: "8px",
      padding: "8px",
      border: `1px solid ${currentTheme.border}`,
      borderRadius: "8px",
      background: currentTheme.background,
      minHeight: "44px",
      alignItems: "center",
      transition: "border-color 0.2s, box-shadow 0.2s",
    },
    tagContainerFocus: {
      borderColor: currentTheme.primary,
      boxShadow: `0 0 0 3px ${currentTheme.primary}20`,
    },
    tagChip: {
      display: "inline-flex",
      alignItems: "center",
      gap: "6px",
      padding: "4px 10px",
      borderRadius: "16px",
      background: `${currentTheme.primary}20`,
      color: currentTheme.primary,
      fontSize: "13px",
      fontWeight: "500",
    },
    tagRemove: {
      background: "none",
      border: "none",
      color: "inherit",
      cursor: "pointer",
      padding: "0",
      fontSize: "14px",
      lineHeight: "1",
      opacity: 0.7,
      transition: "opacity 0.2s",
    },
    tagInput: {
      border: "none",
      outline: "none",
      background: "transparent",
      color: currentTheme.text,
      fontSize: "14px",
      flex: "1",
      minWidth: "100px",
      padding: "4px 0",
    },
    tagInputFocus: {
      outline: "none",
      boxShadow: "none",
    },
    tagList: {
      display: "flex",
      flexWrap: "wrap",
      gap: "8px",
      marginTop: "8px",
      minHeight: "32px",
    },
    toggleGroup: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      marginBottom: "20px",
    },
    toggle: {
      position: "relative",
      width: "48px",
      height: "24px",
      borderRadius: "12px",
      background: isPublic ? currentTheme.primary : currentTheme.border,
      cursor: "pointer",
      transition: "background 0.2s",
    },
    toggleKnob: {
      position: "absolute",
      top: "2px",
      left: isPublic ? "26px" : "2px",
      width: "20px",
      height: "20px",
      borderRadius: "50%",
      background: "#fff",
      transition: "left 0.2s",
      boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
    },
    actions: {
      display: "flex",
      gap: "10px",
      justifyContent: "flex-end",
      marginTop: "20px",
    },
    cancelButton: {
      padding: "10px 20px",
      border: "none",
      borderRadius: "8px",
      cursor: "pointer",
      fontSize: "14px",
      fontWeight: "500",
      transition: "all 0.2s",
      background: currentTheme.backgroundSecondary,
      color: currentTheme.text,
    },
    submitButton: {
      padding: "10px 20px",
      border: "none",
      borderRadius: "8px",
      color: "white",
      cursor: "pointer",
      fontSize: "14px",
      fontWeight: "500",
      transition: "all 0.2s",
      background: `linear-gradient(135deg, ${currentTheme.primary}, ${currentTheme.secondary})`,
      display: "flex",
      alignItems: "center",
      gap: "8px",
    },
    validationError: {
      color: currentTheme.error,
      fontSize: "12px",
      marginTop: "4px",
    },
  };

  return (
    <div style={modalStyles.overlay} onClick={handleOverlayClick}>
      <div style={modalStyles.modal}>
        <button
          onClick={onClose}
          style={modalStyles.closeBtn}
          disabled={loading}
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>

        <div style={modalStyles.header}>
          <h2 style={{ margin: 0, color: currentTheme.text }}>
            Редактирование набора
          </h2>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Название */}
          <div style={modalStyles.formGroup}>
            <label style={modalStyles.label}>Название *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Введите название набора"
              maxLength={100}
              style={{
                ...modalStyles.input,
                borderColor: showValidation && !titleValid ? currentTheme.error : currentTheme.border,
              }}
              disabled={loading}
            />
            <div style={modalStyles.charCounter}>
              {title.length}/100
            </div>
            {showValidation && !titleValid && (
              <div style={modalStyles.validationError}>
                Название должно содержать минимум 3 символа
              </div>
            )}
          </div>

          {/* Описание */}
          <div style={modalStyles.formGroup}>
            <label style={modalStyles.label}>Описание</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Краткое описание набора (необязательно)"
              maxLength={500}
              style={modalStyles.textarea}
              disabled={loading}
            />
            <div style={modalStyles.charCounter}>
              {description.length}/500
            </div>
          </div>

          {/* Теги */}
          <div style={modalStyles.formGroup}>
            <label style={modalStyles.label}>
              <FontAwesomeIcon icon={faList} style={{ marginRight: "6px" }} />
              Теги
            </label>
            <div style={modalStyles.tagContainer}>
              {tags.map((tag, index) => (
                <span key={index} style={modalStyles.tagChip}>
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeTag(index)}
                    style={modalStyles.tagRemove}
                    onMouseEnter={(e) => e.target.style.opacity = "1"}
                    onMouseLeave={(e) => e.target.style.opacity = "0.7"}
                  >
                    ×
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={tagInput}
                onChange={handleTagInput}
                onKeyDown={handleTagKeyDown}
                placeholder={tags.length === 0 ? "Введите тег и нажмите Enter..." : ""}
                maxLength={10}
                style={{
                  ...modalStyles.tagInput,
                  opacity: tags.length >= 10 ? 0.5 : 1,
                }}
                disabled={loading || tags.length >= 10}
              />
            </div>
            <div style={{ ...modalStyles.charCounter, fontSize: "11px" }}>
              {tags.length}/10 тегов • Максимум 10 символов на тег
            </div>
          </div>

          {/* Публичный доступ */}
          <div style={modalStyles.toggleGroup}>
            <div
              style={modalStyles.toggle}
              onClick={() => !loading && setIsPublic(!isPublic)}
            >
              <div style={modalStyles.toggleKnob} />
            </div>
            <span style={{ color: currentTheme.text, fontSize: "14px" }}>
              Сделать набор публичным
            </span>
          </div>

          {/* Кнопки */}
          <div style={modalStyles.actions}>
            <button
              type="button"
              onClick={onClose}
              style={modalStyles.cancelButton}
              disabled={loading}
            >
              Отмена
            </button>
            <button
              type="submit"
              style={{
                ...modalStyles.submitButton,
                opacity: loading ? 0.7 : 1,
              }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <FontAwesomeIcon icon={faSpinner} spin />
                  Сохранение...
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faSave} />
                  Сохранить
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
