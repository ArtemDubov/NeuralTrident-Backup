import React, { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faUpload } from "../../utils/icons";
import { LanguageSelector } from "../../features/cardSets/components/CardSideEditor";

export default function ImportModal({ isOpen, onClose, onImport, currentTheme, existingSets = [] }) {
  const [file, setFile] = useState(null);
  const [importMode, setImportMode] = useState("new"); // 'new' или 'existing'
  const [selectedSetId, setSelectedSetId] = useState("");
  const [setName, setSetName] = useState("");
  const [description, setDescription] = useState("");
  const [frontLang, setFrontLang] = useState("ru");
  const [backLang, setBackLang] = useState("ru");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showValidation, setShowValidation] = useState(false);

  // Валидация
  const nameValid = setName.trim().length >= 3 && setName.trim().length <= 100;
  const descriptionValid = !description || description.trim().length <= 500;

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    const validTypes = [
      "text/csv",
      "text/plain",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];
    const validExtensions = [".csv", ".txt", ".xls", ".xlsx"];
    const hasValidExtension = validExtensions.some((ext) =>
      selectedFile.name.toLowerCase().endsWith(ext),
    );

    if (!hasValidExtension && !validTypes.includes(selectedFile.type)) {
      setError("Поддерживаются только файлы CSV, TXT, XLS, XLSX");
      return;
    }

    setFile(selectedFile);
    setError("");
  };

  const handleImport = async () => {
    if (!file) {
      setError("Выберите файл");
      return;
    }

    // Валидация в зависимости от режима
    if (importMode === "new") {
      if (!nameValid) {
        setShowValidation(true);
        setError("Название должно быть от 3 до 100 символов");
        return;
      }
      if (!descriptionValid) {
        setShowValidation(true);
        setError("Описание не должно превышать 500 символов");
        return;
      }
    }

    if (importMode === "existing" && !selectedSetId) {
      setError("Выберите набор");
      return;
    }

    setShowValidation(false);
    setLoading(true);
    setError("");

    try {
      await onImport({
        file,
        importMode,
        setId: selectedSetId || null,
        setName: setName.trim(),
        description: description.trim(),
        frontLang,
        backLang,
      });
      resetForm();
      onClose();
    } catch (err) {
      setError(err.message || "Ошибка при импорте");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFile(null);
    setImportMode("new");
    setSelectedSetId("");
    setSetName("");
    setDescription("");
    setFrontLang("ru");
    setBackLang("ru");
    setError("");
    setShowValidation(false);
  };

  const styles = {
    overlay: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: "rgba(0, 0, 0, 0.7)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 1000,
    },
    modal: {
      background: currentTheme.background,
      borderRadius: "12px",
      width: "480px",
      maxWidth: "90vw",
      maxHeight: "85vh",
      overflow: "auto",
      boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "16px 20px",
      borderBottom: `1px solid ${currentTheme.border}`,
    },
    titleContainer: {
      display: "flex",
      alignItems: "center",
      gap: "12px",
      flex: 1,
    },
    title: {
      color: currentTheme.text,
      margin: 0,
      fontSize: "18px",
    },
    modeButtons: {
      display: "flex",
      gap: "6px",
    },
    modeButtonHeader: {
      padding: "4px 10px",
      borderRadius: "4px",
      border: "1px solid",
      cursor: "pointer",
      fontSize: "11px",
      fontWeight: "500",
      transition: "all 0.2s",
    },
    closeButton: {
      background: "transparent",
      border: "none",
      color: currentTheme.textSecondary,
      fontSize: "20px",
      cursor: "pointer",
      padding: "4px",
    },
    content: {
      padding: "16px 20px",
    },
    formGroup: {
      marginBottom: "10px",
    },
    label: {
      display: "block",
      color: currentTheme.text,
      marginBottom: "4px",
      fontWeight: "500",
      fontSize: "13px",
    },
    input: {
      width: "100%",
      padding: "8px 10px",
      borderRadius: "6px",
      border: `1px solid ${currentTheme.border}`,
      background: currentTheme.backgroundAlt || "#f5f5f5",
      color: currentTheme.text,
      fontSize: "13px",
    },
    textarea: {
      width: "100%",
      padding: "8px 10px",
      borderRadius: "6px",
      border: `1px solid ${currentTheme.border}`,
      background: currentTheme.backgroundAlt || "#f5f5f5",
      color: currentTheme.text,
      fontSize: "13px",
      minHeight: "60px",
      resize: "vertical",
    },
    charCounter: {
      fontSize: "11px",
      textAlign: "right",
      marginTop: "4px",
      color: currentTheme.textMuted || "#999",
    },
    validationError: {
      color: currentTheme.error || "#ff4444",
      fontSize: "12px",
      fontWeight: "normal",
    },
    uploadArea: {
      border: `2px dashed ${currentTheme.border}`,
      borderRadius: "8px",
      padding: "16px 14px",
      textAlign: "center",
      marginBottom: "10px",
      background: currentTheme.backgroundAlt || "#f5f5f5",
      cursor: "pointer",
      transition: "all 0.3s",
    },
    uploadIcon: {
      fontSize: "32px",
      color: currentTheme.primary,
      marginBottom: "8px",
    },
    uploadText: {
      color: currentTheme.textSecondary,
      marginBottom: "6px",
      fontSize: "13px",
    },
    fileName: {
      color: currentTheme.success,
      marginTop: "6px",
      fontWeight: "500",
      fontSize: "12px",
    },
    langRow: {
      display: "grid",
      gridTemplateColumns: "1fr auto 1fr",
      gap: "8px",
      alignItems: "start",
    },
    langDivider: {
      width: "1px",
      background: currentTheme.border,
      alignSelf: "stretch",
      marginTop: "20px",
    },
    modeSelector: {
      display: "flex",
      gap: "10px",
    },
    modeButton: {
      flex: 1,
      padding: "8px",
      borderRadius: "6px",
      border: "2px solid",
      cursor: "pointer",
      fontSize: "12px",
      fontWeight: "500",
      transition: "all 0.2s",
    },
    select: {
      width: "100%",
      padding: "8px 10px",
      borderRadius: "6px",
      border: `1px solid ${currentTheme.border}`,
      background: currentTheme.backgroundAlt || "#f5f5f5",
      color: currentTheme.text,
      fontSize: "13px",
    },
    error: {
      color: "#ff4444",
      background: "rgba(255, 68, 68, 0.1)",
      padding: "12px",
      borderRadius: "8px",
      marginBottom: "15px",
      fontSize: "14px",
    },
    footer: {
      display: "flex",
      gap: "10px",
      padding: "16px 20px",
      borderTop: `1px solid ${currentTheme.border}`,
    },
    cancelButton: {
      flex: 1,
      padding: "10px",
      borderRadius: "6px",
      border: `1px solid ${currentTheme.border}`,
      background: "transparent",
      color: currentTheme.text,
      fontSize: "14px",
      cursor: "pointer",
    },
    importButton: {
      flex: 2,
      padding: "10px",
      borderRadius: "6px",
      border: "none",
      background: loading ? currentTheme.border : currentTheme.primary,
      color: "#fff",
      fontSize: "14px",
      cursor: loading ? "not-allowed" : "pointer",
      fontWeight: "600",
    },
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <div style={styles.titleContainer}>
            <h2 style={styles.title}>Импорт</h2>
            <div style={styles.modeButtons}>
              <button
                type="button"
                onClick={() => setImportMode("new")}
                style={{
                  ...styles.modeButtonHeader,
                  background: importMode === "new" ? currentTheme.primary : "transparent",
                  color: importMode === "new" ? "#fff" : currentTheme.textSecondary,
                  border: `1px solid ${importMode === "new" ? currentTheme.primary : currentTheme.border}`,
                }}
              >
                Новый набор
              </button>
              <button
                type="button"
                onClick={() => setImportMode("existing")}
                style={{
                  ...styles.modeButtonHeader,
                  background: importMode === "existing" ? currentTheme.primary : "transparent",
                  color: importMode === "existing" ? "#fff" : currentTheme.textSecondary,
                  border: `1px solid ${importMode === "existing" ? currentTheme.primary : currentTheme.border}`,
                }}
              >
                В существующий
              </button>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeButton}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div style={styles.content}>
          {/* Загрузка файла */}
          <div style={styles.formGroup}>
            <label style={styles.label}>Файл с карточками</label>
            <div style={styles.uploadArea}>
              <input
                type="file"
                accept=".csv,.txt,.xls,.xlsx"
                onChange={handleFileChange}
                style={{ display: "none" }}
                id="import-file-input"
              />
              <label htmlFor="import-file-input" style={{ cursor: "pointer" }}>
                <FontAwesomeIcon icon={faUpload} style={styles.uploadIcon} />
                <div style={styles.uploadText}>
                  Нажмите для выбора файла или перетащите сюда
                </div>
                {file && <div style={styles.fileName}>{file.name}</div>}
              </label>
            </div>
          </div>

          {/* Выбор существующего набора */}
          {importMode === "existing" && existingSets.length > 0 && (
            <div style={styles.formGroup}>
              <label style={styles.label}>Выберите набор *</label>
              <select
                value={selectedSetId}
                onChange={(e) => setSelectedSetId(e.target.value)}
                style={styles.select}
              >
                <option value="">-- Выберите набор --</option>
                {existingSets.map((set) => (
                  <option key={set.id} value={set.id}>
                    {set.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Название набора (только для нового режима) */}
          {importMode === "new" && (
            <div style={styles.formGroup}>
              <label style={styles.label}>
                Название набора *
                {showValidation && !nameValid && (
                  <span style={styles.validationError}> (мин. 3 символа)</span>
                )}
              </label>
              <input
                type="text"
                value={setName}
                onChange={(e) => {
                  setSetName(e.target.value);
                  setShowValidation(false);
                }}
                placeholder="Введите название набора"
                maxLength={100}
                style={{
                  ...styles.input,
                  borderColor: showValidation && !nameValid ? currentTheme.error : currentTheme.border,
                }}
              />
              <div style={styles.charCounter}>
                {setName.length}/100
              </div>
            </div>
          )}

          {/* Описание (только для нового режима) */}
          {importMode === "new" && (
            <div style={styles.formGroup}>
              <label style={styles.label}>
                Описание
                {showValidation && !descriptionValid && (
                  <span style={styles.validationError}> (макс. 500 символов)</span>
                )}
              </label>
              <textarea
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setShowValidation(false);
                }}
                placeholder="Необязательно"
                rows={2}
                maxLength={500}
                style={{
                  ...styles.textarea,
                  borderColor: showValidation && !descriptionValid ? currentTheme.error : currentTheme.border,
                }}
              />
              <div style={styles.charCounter}>
                {description.length}/500
              </div>
            </div>
          )}

          {/* Языки озвучки */}
          <div style={styles.formGroup}>
            <label style={styles.label}>Языки озвучки</label>
            <div style={styles.langRow}>
              <div>
                <label
                  style={{ ...styles.label, fontSize: "13px", marginBottom: "5px" }}
                >
                  Основная сторона
                </label>
                <LanguageSelector 
                  value={frontLang} 
                  onChange={setFrontLang} 
                  currentTheme={currentTheme} 
                />
              </div>
              <div style={styles.langDivider}></div>
              <div>
                <label
                  style={{ ...styles.label, fontSize: "13px", marginBottom: "5px" }}
                >
                  Обратная сторона
                </label>
                <LanguageSelector 
                  value={backLang} 
                  onChange={setBackLang} 
                  currentTheme={currentTheme} 
                />
              </div>
            </div>
          </div>

          {/* Ошибка */}
          {error && <div style={styles.error}>{error}</div>}
        </div>

        <div style={styles.footer}>
          <button onClick={onClose} style={styles.cancelButton}>
            Отмена
          </button>
          <button
            onClick={handleImport}
            disabled={!file || !setName.trim() || loading}
            style={styles.importButton}
          >
            {loading ? "Импортируется..." : "Импортировать"}
          </button>
        </div>
      </div>
    </div>
  );
}
