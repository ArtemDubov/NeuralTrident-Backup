import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { useToast } from "../../contexts/ToastContext";
import { profileApi } from "../../features/auth/api/profileApi";
import { accountApi } from "../../features/auth/api/accountApi";
import PageShell from "../../components/layout/PageShell";
import {
  faPen,
  faUser,
  faRightFromBracket,
  faKey,
  faEnvelope,
  faImage,
  faCheck,
  faTimes,
  faSignature,
  faTrash,
  faUpload,
} from "../../utils/icons";

const EMOJI_OPTIONS = [
  "👤",
  "😎",
  "🤓",
  "😊",
  "😃",
  "😄",
  "🧑‍🎓",
  "👨‍💻",
  "👩‍💻",
  "🦸",
  "🦹",
  "🦶",
  "🎓",
  "📚",
  "🎯",
  "🚀",
  "⭐",
  "🔥",
  "🌟",
  "💎",
  "🎨",
  "🎮",
  "🎵",
  "🌈",
];

const COLOR_OPTIONS = [
  "#667eea",
  "#764ba2",
  "#f093fb",
  "#f5576c",
  "#4facfe",
  "#00f2fe",
  "#43e97b",
  "#38f9d7",
  "#fa709a",
  "#fee140",
  "#30cfd0",
  "#330867",
  "#a8edea",
  "#fed6e3",
  "#e2d1c3",
  "#d299c2",
];

// Уровни сложности пароля
const PASSWORD_STRENGTH_LEVELS = [
  { level: 0, label: "Не введён", color: "#e0e0e0" },
  { level: 1, label: "Очень слабый", color: "#e74c3c" },
  { level: 2, label: "Слабый", color: "#e67e22" },
  { level: 3, label: "Средний", color: "#f39c12" },
  { level: 4, label: "Надёжный", color: "#27ae60" },
  { level: 5, label: "Очень надёжный", color: "#2ecc71" },
];

function calculatePasswordStrength(password) {
  let level = 0;

  if (password.length >= 6) level++;
  if (password.length >= 10) level++;
  if (password.length >= 16) level++;
  if (/[a-z]/.test(password)) level++;
  if (/[A-Z]/.test(password)) level++;
  if (/\d/.test(password)) level++;
  if (/[!@#$%^&*(),.?":{}|<>_\-+=[\]\\;'"`~]/.test(password)) level++;

  return Math.min(level, 5);
}

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { currentTheme } = useTheme();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);

  // Модальные окна
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [showEmojiModal, setShowEmojiModal] = useState(false);
  const [showColorModal, setShowColorModal] = useState(false);
  const [showNameModal, setShowNameModal] = useState(false);
  const [showAvatarSettingsModal, setShowAvatarSettingsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showAvatarMenu, setShowAvatarMenu] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [nameForm, setNameForm] = useState({
    new_name: "",
    current_password: "",
  });

  // Выпадающее меню
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = React.useRef(null);

  // Формы
  const [formData, setFormData] = useState({
    bio: "",
    avatar_type: "letter",
    avatar_emoji: "👤",
    avatar_color: "#667eea",
    avatar_url: "",
    last_avatar_emoji: "👤",
    last_avatar_color: "#667eea",
    dark_mode: false,
  });
  const [emailForm, setEmailForm] = useState({
    new_email: "",
    current_password: "",
  });
  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [imagePreview, setImagePreview] = useState(null);

  useEffect(() => {
    loadProfile();
  }, []);

  // Закрытие меню при клике вне его
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  // Обновление сложности пароля при вводе
  useEffect(() => {
    setPasswordStrength(calculatePasswordStrength(passwordForm.new_password));
  }, [passwordForm.new_password]);

  // Стили компонента с поддержкой темы
  const styles = React.useMemo(() => {
    const theme = currentTheme || {};
    return {
      section: {
        marginBottom: "32px",
      },
      bio: {
        fontSize: "14px",
        color: theme.textSecondary || "#666",
        lineHeight: "1.6",
      },
      avatarSection: {
        display: "flex",
        alignItems: "center",
        gap: "24px",
        flexWrap: "wrap",
      },
      avatarClickableWrapper: {
        cursor: "pointer",
        transition: "transform 0.2s",
        position: "relative",
      },
      avatarPreview: {
        width: "120px",
        height: "120px",
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
        position: "relative",
      },
      avatarImage: {
        width: "100%",
        height: "100%",
        objectFit: "cover",
      },
      avatarEditOverlay: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: 0,
        transition: "opacity 0.2s",
        color: "#fff",
        fontSize: "24px",
      },
      avatarEmoji: {
        fontSize: "64px",
      },
      avatarLetter: {
        fontSize: "64px",
        fontWeight: "bold",
        color: "#fff",
      },
      avatarOptions: {
        flex: 1,
        minWidth: "300px",
      },
      avatarHint: {
        fontSize: "13px",
        color: theme.primary || "#667eea",
        marginBottom: "16px",
        padding: "12px",
        background: theme.backgroundSecondary || "#f0f0ff",
        borderRadius: "8px",
        lineHeight: "1.5",
      },
      quickActions: {
        display: "flex",
        gap: "8px",
        flexWrap: "wrap",
      },
      actionButton: {
        flex: 1,
        minWidth: "140px",
        padding: "12px 16px",
        border: `2px solid ${theme.border || "#e0e0e0"}`,
        borderRadius: "8px",
        cursor: "pointer",
        fontSize: "14px",
        fontWeight: "500",
        background: theme.surface || "#ffffff",
        color: theme.text || "#333",
        transition: "all 0.2s",
      },
      actionButtonDanger: {
        flex: 1,
        minWidth: "140px",
        padding: "12px 16px",
        border: "2px solid #e74c3c",
        borderRadius: "8px",
        cursor: "pointer",
        fontSize: "14px",
        fontWeight: "500",
        background: "#fee",
        color: "#e74c3c",
        transition: "all 0.2s",
      },
      currentSettings: {
        marginTop: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      },
      settingRow: {
        display: "flex",
        alignItems: "center",
        gap: "12px",
      },
      settingLabel: {
        fontSize: "14px",
        color: theme.textSecondary || "#666",
        minWidth: "120px",
      },
      currentSettingButton: {
        border: `2px solid ${theme.border || "#e0e0e0"}`,
        borderRadius: "8px",
        cursor: "pointer",
        transition: "all 0.2s",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      },
      optionGroup: {
        marginBottom: "16px",
      },
      // Верхняя панель
      topBar: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: "32px",
      },
      topBarLeft: {
        display: "flex",
        alignItems: "center",
        gap: "16px",
      },
      pageTitle: {
        fontSize: "28px",
        fontWeight: "bold",
      },
      topBarActions: {
        display: "flex",
        gap: "8px",
        alignItems: "center",
      },
      iconButton: {
        padding: "10px",
        border: `2px solid ${theme.border || "#e0e0e0"}`,
        borderRadius: "8px",
        background: theme.surface || "#fff",
        color: theme.text || "#333",
        cursor: "pointer",
        fontSize: "16px",
        transition: "all 0.2s",
      },
      iconButtonCancel: {
        padding: "10px",
        border: `2px solid #e74c3c`,
        borderRadius: "8px",
        background: "#fee",
        color: "#e74c3c",
        cursor: "pointer",
        fontSize: "16px",
        transition: "all 0.2s",
      },
      iconButtonSave: {
        padding: "10px",
        border: "none",
        borderRadius: "8px",
        background: theme.primary || "#667eea",
        color: "#fff",
        cursor: "pointer",
        fontSize: "16px",
        transition: "all 0.2s",
      },
      // Выпадающее меню
      dropdown: {
        position: "relative",
      },
      menuButton: {
        padding: "10px",
        border: `2px solid ${theme.border || "#e0e0e0"}`,
        borderRadius: "8px",
        background: theme.surface || "#fff",
        color: theme.text || "#333",
        cursor: "pointer",
        fontSize: "16px",
      },
      dropdownMenu: {
        position: "absolute",
        top: "100%",
        right: 0,
        marginTop: "8px",
        background: theme.surface || "#fff",
        border: `2px solid ${theme.border || "#e0e0e0"}`,
        borderRadius: "12px",
        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
        minWidth: "200px",
        zIndex: 100,
      },
      dropdownItem: {
        width: "100%",
        padding: "12px 16px",
        border: "none",
        background: "transparent",
        color: theme.text || "#333",
        cursor: "pointer",
        fontSize: "14px",
        textAlign: "left",
        display: "flex",
        alignItems: "center",
        transition: "background 0.2s",
      },
      dropdownItemDanger: {
        width: "100%",
        padding: "12px 16px",
        border: "none",
        background: "transparent",
        color: "#e74c3c",
        cursor: "pointer",
        fontSize: "14px",
        textAlign: "left",
        display: "flex",
        alignItems: "center",
        transition: "background 0.2s",
      },
      dropdownDivider: {
        margin: "8px 0",
        border: "none",
        borderTop: `1px solid ${theme.border || "#e0e0e0"}`,
      },
    };
  }, [currentTheme]);

  // Стили модальных окон с поддержкой темы
  const modalStyles = React.useMemo(() => ({
    overlay: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: "rgba(0, 0, 0, 0.5)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 1000,
    },
    modal: {
      background: currentTheme?.surface || "#fff",
      borderRadius: "16px",
      padding: "32px",
      maxWidth: "500px",
      width: "90%",
      maxHeight: "90vh",
      overflowY: "auto",
      position: "relative",
      boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
    },
    closeButton: {
      position: "absolute",
      top: "16px",
      right: "16px",
      border: "none",
      background: "transparent",
      fontSize: "24px",
      cursor: "pointer",
      color: currentTheme?.text || "#666",
      width: "32px",
      height: "32px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      borderRadius: "50%",
      transition: "background 0.2s",
    },
    title: {
      fontSize: "24px",
      fontWeight: "bold",
      marginBottom: "24px",
      color: currentTheme?.text || "#333",
    },
    label: {
      display: "block",
      fontSize: "14px",
      fontWeight: "600",
      marginBottom: "8px",
      color: currentTheme?.textSecondary || "#555",
    },
    input: {
      width: "100%",
      padding: "12px",
      border: `2px solid ${currentTheme?.border || "#e0e0e0"}`,
      borderRadius: "8px",
      fontSize: "14px",
      outline: "none",
      transition: "border-color 0.2s",
      background: currentTheme?.backgroundSecondary || "#fff",
      color: currentTheme?.text || "#333",
    },
    actions: {
      display: "flex",
      gap: "12px",
      justifyContent: "flex-end",
      marginTop: "24px",
    },
    cancelButton: {
      padding: "12px 24px",
      background: currentTheme?.backgroundSecondary || "#f5f5f5",
      color: currentTheme?.text || "#333",
      border: "none",
      borderRadius: "8px",
      fontSize: "14px",
      cursor: "pointer",
      fontWeight: "600",
    },
    submitButton: {
      padding: "12px 24px",
      background: currentTheme?.primary || "linear-gradient(135deg, #667eea, #764ba2)",
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      fontSize: "14px",
      cursor: "pointer",
      fontWeight: "600",
    },
    emojiGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(8, 1fr)",
      gap: "8px",
      marginBottom: "20px",
    },
    emojiButton: {
      aspectRatio: "1",
      border: `2px solid ${currentTheme?.border || "#e0e0e0"}`,
      borderRadius: "8px",
      cursor: "pointer",
      fontSize: "24px",
      background: currentTheme?.background || "#fff",
      transition: "all 0.2s",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
    colorGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(5, 1fr)",
      gap: "8px",
    },
    colorButton: {
      aspectRatio: "1",
      border: "2px solid transparent",
      borderRadius: "8px",
      cursor: "pointer",
      boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
      transition: "all 0.2s",
    },
    colorPicker: {
      width: "100%",
      height: "40px",
      border: "none",
      borderRadius: "8px",
      cursor: "pointer",
    },
    colorText: {
      width: "100%",
      padding: "12px",
      border: `2px solid ${currentTheme?.border || "#e0e0e0"}`,
      borderRadius: "8px",
      fontSize: "14px",
      marginTop: "8px",
      background: currentTheme?.backgroundSecondary || "#fff",
      color: currentTheme?.text || "#333",
    },
    applyColorButton: {
      width: "100%",
      padding: "12px",
      background: currentTheme?.primary || "linear-gradient(135deg, #667eea, #764ba2)",
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      fontSize: "14px",
      cursor: "pointer",
      fontWeight: "600",
      marginTop: "12px",
    },
    imagePreview: {
      width: "100%",
      maxHeight: "300px",
      objectFit: "contain",
      borderRadius: "8px",
      marginBottom: "16px",
    },
    uploadButton: {
      width: "100%",
      padding: "16px",
      background: currentTheme?.primary || "linear-gradient(135deg, #667eea, #764ba2)",
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      fontSize: "14px",
      cursor: "pointer",
      fontWeight: "600",
      marginTop: "16px",
    },
    // Дополнительные стили для модалок
    modalContent: {
      display: "flex",
      flexDirection: "column",
      gap: "16px",
    },
    emojiGridModal: {
      display: "grid",
      gridTemplateColumns: "repeat(8, 1fr)",
      gap: "8px",
      marginBottom: "20px",
    },
    emojiButtonModal: {
      aspectRatio: "1",
      border: `2px solid ${currentTheme?.border || "#e0e0e0"}`,
      borderRadius: "8px",
      cursor: "pointer",
      fontSize: "24px",
      background: currentTheme?.background || "#fff",
      transition: "all 0.2s",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
    colorGridModal: {
      display: "grid",
      gridTemplateColumns: "repeat(5, 1fr)",
      gap: "8px",
      marginBottom: "16px",
    },
    colorButtonModal: {
      aspectRatio: "1",
      border: "2px solid transparent",
      borderRadius: "8px",
      cursor: "pointer",
      boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
      transition: "all 0.2s",
    },
    customColorSection: {
      marginTop: "16px",
      paddingTop: "16px",
      borderTop: `1px solid ${currentTheme?.border || "#e0e0e0"}`,
    },
    customColorInput: {
      display: "flex",
      gap: "12px",
      alignItems: "center",
      marginTop: "12px",
    },
    formGroup: {
      marginBottom: "16px",
    },
    strengthContainer: {
      marginTop: "8px",
    },
    strengthLabel: {
      fontSize: "12px",
      color: currentTheme?.textSecondary || "#666",
      marginBottom: "4px",
    },
    strengthBar: {
      height: "4px",
      borderRadius: "2px",
      background: currentTheme?.border || "#e0e0e0",
      overflow: "hidden",
    },
    strengthFill: {
      height: "100%",
      borderRadius: "2px",
      transition: "width 0.3s, background 0.3s",
    },
    imagePreviewContainer: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: "16px",
    },
    imagePlaceholder: {
      width: "100%",
      minHeight: "200px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      border: `2px dashed ${currentTheme?.border || "#e0e0e0"}`,
      borderRadius: "8px",
      color: currentTheme?.textSecondary || "#666",
    },
    selectButton: {
      padding: "12px 24px",
      background: currentTheme?.primary || "#667eea",
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      fontSize: "14px",
      cursor: "pointer",
      fontWeight: "600",
      marginTop: "16px",
    },
    textarea: {
      width: "100%",
      padding: "12px",
      border: `2px solid ${currentTheme?.border || "#e0e0e0"}`,
      borderRadius: "8px",
      fontSize: "14px",
      outline: "none",
      transition: "border-color 0.2s",
      background: currentTheme?.backgroundSecondary || "#fff",
      color: currentTheme?.text || "#333",
      minHeight: "100px",
      resize: "vertical",
      fontFamily: "inherit",
    },
  }), [currentTheme]);

  const loadProfile = async () => {
    try {
      const profileResponse = await profileApi.getProfile();

      setProfile(profileResponse.data);
      setFormData({
        bio: profileResponse.data.profile?.bio || "",
        avatar_type: profileResponse.data.profile?.avatar_type || "letter",
        avatar_emoji: profileResponse.data.profile?.avatar_emoji || "👤",
        avatar_color: profileResponse.data.profile?.avatar_color || "#667eea",
        avatar_url: profileResponse.data.profile?.avatar_url || "",
        last_avatar_emoji: profileResponse.data.profile?.last_avatar_emoji || "👤",
        last_avatar_color: profileResponse.data.profile?.last_avatar_color || "#667eea",
        dark_mode: profileResponse.data.profile?.dark_mode || false,
      });
    } catch (error) {
      console.error("Error loading profile:", error);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith("image/")) {
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleImageUpload = async () => {
    if (!imagePreview) return;

    try {
      // Загружаем изображение напрямую (сервер сам обрежет)
      const response = await fetch(imagePreview);
      const blob = await response.blob();

      // Создаём файл из blob
      const file = new File([blob], "avatar.jpg", { type: "image/jpeg" });

      const formDataImg = new FormData();
      formDataImg.append("file", file);

      const responseApi = await profileApi.uploadAvatar(formDataImg);
      
      // Обновляем formData с новыми данными
      setFormData({
        ...formData,
        avatar_type: "url",
        avatar_url: responseApi.data.avatar_url,
        // Сохраняем текущие настройки как последние
        last_avatar_emoji: formData.avatar_emoji,
        last_avatar_color: formData.avatar_color,
      });
      
      setShowImageModal(false);
      setImagePreview(null);
      toast.success("Аватар загружен и обработан!");
    } catch (error) {
      const errorMessage =
        error.response?.data?.detail ||
        error.message ||
        "Ошибка загрузки аватара";
      toast.error(
        typeof errorMessage === "string"
          ? errorMessage
          : JSON.stringify(errorMessage),
      );
    }
  };

  const handleRemoveAvatarPhoto = async () => {
    try {
      const response = await profileApi.removeAvatarPhoto();
      
      // Обновляем formData с восстановленными настройками
      setFormData({
        ...formData,
        avatar_type: response.data.avatar_type,
        avatar_emoji: response.data.avatar_emoji,
        avatar_color: response.data.avatar_color,
        avatar_url: "",
      });
      
      toast.success("Фото удалено, восстановлены последние настройки");
    } catch (error) {
      const errorMessage =
        error.response?.data?.detail ||
        error.message ||
        "Ошибка удаления фото";
      toast.error(
        typeof errorMessage === "string"
          ? errorMessage
          : JSON.stringify(errorMessage),
      );
    }
  };

  const handleSave = async () => {
    try {
      await profileApi.updateProfile(formData);
      await loadProfile();
      setEditing(false);
      toast.success("Профиль обновлён!");
    } catch (error) {
      toast.error(error.response?.data?.detail || error.message);
    }
  };

  const handleChangeEmail = async () => {
    if (!emailForm.new_email || !emailForm.current_password) {
      toast.warning("Заполните все поля");
      return;
    }
    if (!emailForm.new_email.includes("@")) {
      toast.warning("Введите корректный email");
      return;
    }

    try {
      await accountApi.changeEmail(emailForm);
      toast.success("Email успешно изменён!");
      setShowEmailModal(false);
      setEmailForm({ new_email: "", current_password: "" });
      await loadProfile();
    } catch (error) {
      toast.error(error.response?.data?.detail || error.message);
    }
  };

  const handleChangePassword = async () => {
    if (
      !passwordForm.current_password ||
      !passwordForm.new_password ||
      !passwordForm.confirm_password
    ) {
      toast.warning("Заполните все поля");
      return;
    }
    if (passwordForm.new_password.length < 6) {
      toast.warning("Пароль должен содержать минимум 6 символов");
      return;
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.warning("Пароли не совпадают");
      return;
    }

    try {
      await accountApi.changePassword(passwordForm);
      toast.success("Пароль успешно изменён!");
      setShowPasswordModal(false);
      setPasswordForm({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (error) {
      toast.error(error.response?.data?.detail || error.message);
    }
  };

  const handleChangeName = async () => {
    if (!nameForm.new_name || !nameForm.current_password) {
      toast.warning("Заполните все поля");
      return;
    }
    if (nameForm.new_name.length < 2) {
      toast.warning("Имя должно содержать минимум 2 символа");
      return;
    }

    try {
      await profileApi.updateProfile({
        name: nameForm.new_name,
        current_password: nameForm.current_password,
      });
      toast.success("Имя успешно изменено!");
      setShowNameModal(false);
      setNameForm({ new_name: "", current_password: "" });
      await loadProfile();
    } catch (error) {
      toast.error(error.response?.data?.detail || error.message);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      toast.warning("Введите пароль для подтверждения");
      return;
    }

    try {
      setDeleteLoading(true);
      await accountApi.deleteAccount({ password: deletePassword });
      toast.success("Аккаунт успешно удалён!");
      logout();
    } catch (error) {
      toast.error(error.response?.data?.detail || error.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const avatarUrl = profile?.profile?.avatar_url;
  // В режиме редактирования используем formData для мгновенного превью
  const displayAvatarType = editing
    ? formData.avatar_type
    : profile?.profile?.avatar_type || "letter";
  const displayAvatarEmoji = editing
    ? formData.avatar_emoji
    : profile?.profile?.avatar_emoji || "👤";
  const displayAvatarColor = editing
    ? formData.avatar_color
    : profile?.profile?.avatar_color || "#667eea";

  return (
    <PageShell currentTheme={currentTheme}>
      {/* Верхняя панель действий */}
      <div style={styles.topBar}>
        <div style={styles.topBarLeft}>
          <h1
            style={{ ...styles.pageTitle, color: currentTheme?.text || "#333" }}
          >
            <FontAwesomeIcon icon={faUser} style={{ marginRight: "10px" }} />
            Профиль
          </h1>
        </div>

        <div style={styles.topBarActions}>
          {!editing ? (
            <button
              onClick={() => setEditing(true)}
              style={styles.iconButton}
              title="Редактировать"
            >
              <FontAwesomeIcon icon={faPen} />
            </button>
          ) : (
            <>
              <button
                onClick={() => setEditing(false)}
                style={styles.iconButtonCancel}
                title="Отмена"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
              <button
                onClick={handleSave}
                style={styles.iconButtonSave}
                title="Сохранить"
              >
                <FontAwesomeIcon icon={faCheck} />
              </button>
            </>
          )}

          <div style={styles.dropdown} ref={menuRef}>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              style={styles.menuButton}
              title="Меню"
            >
              ⋮
            </button>
            {menuOpen && (
              <div style={styles.dropdownMenu}>
                <button
                  onClick={() => {
                    setShowNameModal(true);
                    setMenuOpen(false);
                  }}
                  style={styles.dropdownItem}
                >
                  <FontAwesomeIcon
                    icon={faSignature}
                    style={{ marginRight: "8px" }}
                  />
                  Сменить имя
                </button>
                <button
                  onClick={() => {
                    setShowEmailModal(true);
                    setMenuOpen(false);
                  }}
                  style={styles.dropdownItem}
                >
                  <FontAwesomeIcon
                    icon={faEnvelope}
                    style={{ marginRight: "8px" }}
                  />
                  Сменить email
                </button>
                <button
                  onClick={() => {
                    setShowPasswordModal(true);
                    setMenuOpen(false);
                  }}
                  style={styles.dropdownItem}
                >
                  <FontAwesomeIcon
                    icon={faKey}
                    style={{ marginRight: "8px" }}
                  />
                  Сменить пароль
                </button>
                <hr style={styles.dropdownDivider} />
                <button
                  onClick={() => {
                    setShowDeleteModal(true);
                    setMenuOpen(false);
                  }}
                  style={styles.dropdownItemDanger}
                >
                  <FontAwesomeIcon
                    icon={faTrash}
                    style={{ marginRight: "8px" }}
                  />
                  Удалить аккаунт
                </button>
                <button
                  onClick={() => {
                    logout();
                    setMenuOpen(false);
                  }}
                  style={styles.dropdownItemDanger}
                >
                  <FontAwesomeIcon
                    icon={faRightFromBracket}
                    style={{ marginRight: "8px" }}
                  />
                  Выйти
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Аватар */}
      <section style={styles.section}>
        <h2>Аватар</h2>
        <div style={styles.avatarSection}>
          {/* Кликабельная аватарка для быстрого редактирования */}
          {editing && (
            <div 
              style={styles.avatarClickableWrapper}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "scale(1.05)";
                const overlay = e.currentTarget.querySelector('[style*="avatarEditOverlay"]');
                if (overlay) overlay.style.opacity = "1";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "scale(1)";
                const overlay = e.currentTarget.querySelector('[style*="avatarEditOverlay"]');
                if (overlay) overlay.style.opacity = "0";
              }}
              onClick={() => {
                // Открываем единую панель настроек аватара
                setShowAvatarSettingsModal(true);
              }}
            >
              <div
                style={{ ...styles.avatarPreview, background: displayAvatarColor }}
              >
                {displayAvatarType === "url" && avatarUrl ? (
                  <>
                    <img src={avatarUrl} alt="Avatar" style={styles.avatarImage} />
                    <div style={styles.avatarEditOverlay}>
                      <FontAwesomeIcon icon={faPen} />
                    </div>
                  </>
                ) : displayAvatarType === "emoji" ? (
                  <>
                    <span style={styles.avatarEmoji}>{displayAvatarEmoji}</span>
                    <div style={styles.avatarEditOverlay}>
                      <FontAwesomeIcon icon={faPen} />
                    </div>
                  </>
                ) : (
                  <>
                    <span style={styles.avatarLetter}>
                      {typeof user?.name === "string"
                        ? user?.name?.[0]?.toUpperCase()
                        : "?"}
                    </span>
                    <div style={styles.avatarEditOverlay}>
                      <FontAwesomeIcon icon={faPen} />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Не-редактируемый режим */}
          {!editing && (
            <div
              style={{ ...styles.avatarPreview, background: displayAvatarColor }}
            >
              {displayAvatarType === "url" && avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" style={styles.avatarImage} />
              ) : displayAvatarType === "emoji" ? (
                <span style={styles.avatarEmoji}>{displayAvatarEmoji}</span>
              ) : (
                <span style={styles.avatarLetter}>
                  {typeof user?.name === "string"
                    ? user?.name?.[0]?.toUpperCase()
                    : "?"}
                </span>
              )}
            </div>
          )}

          {editing && (
            <div style={styles.avatarOptions}>
              <p style={styles.avatarHint}>
                💡 Нажмите на аватар для настройки или используйте кнопки ниже
              </p>
              
              <div style={styles.optionGroup}>
                <label>Быстрые действия:</label>
                <div style={styles.quickActions}>
                  <button
                    onClick={() => setShowImageModal(true)}
                    style={styles.actionButton}
                  >
                    📷 Загрузить фото
                  </button>
                  {formData.avatar_url && (
                    <button
                      onClick={handleRemoveAvatarPhoto}
                      style={styles.actionButtonDanger}
                    >
                      🗑️ Удалить фото
                    </button>
                  )}
                </div>
              </div>

              <div style={styles.currentSettings}>
                <div style={styles.settingRow}>
                  <span style={styles.settingLabel}>Текущий эмодзи:</span>
                  <button
                    onClick={() => setShowEmojiModal(true)}
                    style={{
                      ...styles.currentSettingButton,
                      fontSize: "24px",
                    }}
                  >
                    {formData.avatar_emoji}
                  </button>
                </div>
                
                <div style={styles.settingRow}>
                  <span style={styles.settingLabel}>Цвет фона:</span>
                  <button
                    onClick={() => setShowColorModal(true)}
                    style={{
                      ...styles.currentSettingButton,
                      background: formData.avatar_color,
                      width: "50px",
                      height: "40px",
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Информация о себе */}
      <section style={styles.section}>
        <h2>
          <FontAwesomeIcon icon={faPen} style={{ marginRight: "8px" }} />О себе
        </h2>
        {editing ? (
          <textarea
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            style={styles.textarea}
            placeholder="Расскажите о себе..."
            rows={4}
          />
        ) : (
          <p style={styles.bio}>{profile?.profile?.bio || "Не указано"}</p>
        )}
      </section>

      {/* Модальные окна */}
      {showEmailModal && (
        <EmailModal
          emailForm={emailForm}
          setEmailForm={setEmailForm}
          onClose={() => {
            setShowEmailModal(false);
            setEmailForm({ new_email: "", current_password: "" });
          }}
          onSubmit={handleChangeEmail}
          currentTheme={currentTheme}
          modalStyles={modalStyles}
        />
      )}

      {showPasswordModal && (
        <PasswordModal
          passwordForm={passwordForm}
          setPasswordForm={setPasswordForm}
          passwordStrength={passwordStrength}
          onClose={() => {
            setShowPasswordModal(false);
            setPasswordForm({
              current_password: "",
              new_password: "",
              confirm_password: "",
            });
          }}
          onSubmit={handleChangePassword}
          currentTheme={currentTheme}
          modalStyles={modalStyles}
        />
      )}

      {showImageModal && (
        <ImageModal
          imagePreview={imagePreview}
          onImageSelect={handleImageSelect}
          onClose={() => {
            setShowImageModal(false);
            setImagePreview(null);
          }}
          onSubmit={handleImageUpload}
          currentTheme={currentTheme}
          modalStyles={modalStyles}
        />
      )}

      {/* Единая панель настроек аватара */}
      {showAvatarSettingsModal && (
        <div 
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
          onClick={() => setShowAvatarSettingsModal(false)}
        >
          <div 
            style={{
              background: currentTheme?.surface || "#fff",
              borderRadius: "16px",
              padding: "32px",
              maxWidth: "600px",
              width: "90%",
              maxHeight: "90vh",
              overflowY: "auto",
              position: "relative",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setShowAvatarSettingsModal(false)}
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                border: "none",
                background: "transparent",
                fontSize: "24px",
                cursor: "pointer",
                color: currentTheme?.text || "#333",
              }}
            >
              ✕
            </button>
            
            <h2 style={{ 
              color: currentTheme?.text || "#333",
              marginBottom: "24px",
              textAlign: "center"
            }}>
              👤 Настройки аватара
            </h2>

            {/* Превью аватара */}
            <div style={{ 
              display: "flex", 
              justifyContent: "center", 
              marginBottom: "24px" 
            }}>
              <div
                style={{ 
                  ...styles.avatarPreview, 
                  background: formData.avatar_color,
                  width: "100px",
                  height: "100px",
                }}
              >
                {formData.avatar_type === "url" && formData.avatar_url ? (
                  <img src={formData.avatar_url} alt="Avatar" style={styles.avatarImage} />
                ) : formData.avatar_type === "emoji" ? (
                  <span style={{ ...styles.avatarEmoji, fontSize: "48px" }}>{formData.avatar_emoji}</span>
                ) : (
                  <span style={{ ...styles.avatarLetter, fontSize: "48px" }}>
                    {typeof user?.name === "string" ? user.name[0]?.toUpperCase() : "?"}
                  </span>
                )}
              </div>
            </div>

            {/* Быстрые действия */}
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {!formData.avatar_url ? (
                <>
                  <p style={{ 
                    color: currentTheme?.textSecondary || "#666",
                    textAlign: "center",
                    marginBottom: "8px"
                  }}>
                    Загрузите фотографию для аватара
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file && file.type.startsWith("image/")) {
                        setImagePreview(URL.createObjectURL(file));
                        setShowImageModal(true);
                        setShowAvatarSettingsModal(false);
                      }
                    }}
                    style={{ display: "none" }}
                    id="avatar-photo-input-modal"
                  />
                  <label 
                    htmlFor="avatar-photo-input-modal"
                    style={{
                      padding: "40px 20px",
                      border: `2px dashed ${currentTheme?.border || "#e0e0e0"}`,
                      borderRadius: "12px",
                      textAlign: "center",
                      cursor: "pointer",
                      transition: "all 0.2s",
                      background: currentTheme?.backgroundSecondary || "#f8f9fa",
                    }}
                  >
                    <FontAwesomeIcon 
                      icon={faUpload} 
                      style={{ fontSize: "48px", color: currentTheme?.primary || "#667eea", marginBottom: "12px" }}
                    />
                    <p style={{ 
                      color: currentTheme?.text || "#333",
                      fontSize: "16px",
                      fontWeight: "600",
                      margin: "12px 0 8px"
                    }}>
                      Нажмите для загрузки фото
                    </p>
                  </label>
                </>
              ) : (
                <>
                  <p style={{ 
                    color: currentTheme?.textSecondary || "#666",
                    textAlign: "center",
                    marginBottom: "16px"
                  }}>
                    У вас уже загружено фото
                  </p>
                  <div style={{ display: "flex", gap: "12px" }}>
                    <button
                      onClick={() => {
                        document.getElementById("avatar-photo-input")?.click();
                        setShowAvatarSettingsModal(false);
                      }}
                      style={{
                        flex: 1,
                        padding: "16px",
                        border: "none",
                        borderRadius: "8px",
                        cursor: "pointer",
                        fontSize: "14px",
                        fontWeight: "600",
                        background: currentTheme?.primary || "#667eea",
                        color: "#fff",
                      }}
                    >
                      📷 Заменить фото
                    </button>
                    <button
                      onClick={() => {
                        handleRemoveAvatarPhoto();
                        setShowAvatarSettingsModal(false);
                      }}
                      style={{
                        flex: 1,
                        padding: "16px",
                        border: "2px solid #e74c3c",
                        borderRadius: "8px",
                        cursor: "pointer",
                        fontSize: "14px",
                        fontWeight: "600",
                        background: "transparent",
                        color: "#e74c3c",
                      }}
                    >
                      🗑️ Удалить фото
                    </button>
                  </div>
                </>
              )}

              {/* Выбор эмодзи */}
              <div style={{ borderTop: `1px solid ${currentTheme?.border || "#e0e0e0"}`, paddingTop: "20px" }}>
                <p style={{ 
                  color: currentTheme?.textSecondary || "#666",
                  textAlign: "center",
                  marginBottom: "16px",
                  fontSize: "14px"
                }}>
                  Или выберите эмодзи и цвет фона
                </p>
                
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(8, 1fr)",
                  gap: "8px",
                  marginBottom: "16px"
                }}>
                  {["😀", "😎", "🤖", "👻", "🦊", "🐱", "🌟", "🔥", "💡", "🎯", "⚡", "🚀", "🎨", "🎮", "📚", "💼"].map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => setFormData({ ...formData, avatar_emoji: emoji, avatar_type: "emoji" })}
                      style={{
                        aspectRatio: "1",
                        border: formData.avatar_emoji === emoji 
                          ? `3px solid ${currentTheme?.primary || "#667eea"}`
                          : `2px solid ${currentTheme?.border || "#e0e0e0"}`,
                        borderRadius: "8px",
                        cursor: "pointer",
                        fontSize: "24px",
                        background: formData.avatar_emoji === emoji 
                          ? (currentTheme?.backgroundSecondary || "#f0f0ff")
                          : (currentTheme?.background || "#fff"),
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                
                {/* Цвета */}
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(5, 1fr)",
                  gap: "8px"
                }}>
                  {["#667eea", "#f093fb", "#4facfe", "#43e97b", "#fa709a", "#fee140", "#30cfd0", "#a8edea", "#ff9a9e", "#ffecd2", "#ff6b6b", "#4ecdc4", "#45b7d1", "#96ceb4", "#ffeaa7"].map((color) => (
                    <button
                      key={color}
                      onClick={() => setFormData({ ...formData, avatar_color: color })}
                      style={{
                        aspectRatio: "1",
                        border: formData.avatar_color === color 
                          ? `3px solid ${currentTheme?.text || "#333"}`
                          : "2px solid transparent",
                        borderRadius: "8px",
                        cursor: "pointer",
                        background: color,
                        boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Кнопка закрытия */}
            <div style={{
              marginTop: "24px",
              textAlign: "center"
            }}>
              <button 
                onClick={() => setShowAvatarSettingsModal(false)} 
                style={{
                  padding: "14px 32px",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "14px",
                  fontWeight: "600",
                  background: currentTheme?.primary || "#667eea",
                  color: "#fff",
                }}
              >
                ✓ Готово
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Модальное окно выбора эмодзи */}
      {showEmojiModal && (
        <EmojiModal
          currentEmoji={formData.avatar_emoji}
          onClose={() => setShowEmojiModal(false)}
          onSelect={(emoji) => {
            // Меняем только эмодзи, цвет остается прежним
            setFormData({ 
              ...formData, 
              avatar_emoji: emoji,
              avatar_type: "emoji",  // Автоматически переключаем на emoji
            });
            setShowEmojiModal(false);
          }}
          currentTheme={currentTheme}
          modalStyles={modalStyles}
        />
      )}

      {/* Модальное окно выбора цвета */}
      {showColorModal && (
        <ColorModal
          currentColor={formData.avatar_color}
          onClose={() => setShowColorModal(false)}
          onSelect={(color) => {
            // Меняем только цвет, тип аватара остается letter
            setFormData({ 
              ...formData, 
              avatar_color: color,
              avatar_type: "letter",  // Цвет применяется к букве
            });
            setShowColorModal(false);
          }}
          currentTheme={currentTheme}
          modalStyles={modalStyles}
        />
      )}

      {/* Модальное окно смены имени */}
      {showNameModal && (
        <NameModal
          nameForm={nameForm}
          setNameForm={setNameForm}
          onClose={() => {
            setShowNameModal(false);
            setNameForm({ new_name: "", current_password: "" });
          }}
          onSubmit={handleChangeName}
          currentTheme={currentTheme}
          modalStyles={modalStyles}
        />
      )}

      {/* Модальное окно удаления аккаунта */}
      {showDeleteModal && (
        <DeleteModal
          deletePassword={deletePassword}
          setDeletePassword={setDeletePassword}
          onClose={() => {
            setShowDeleteModal(false);
            setDeletePassword("");
          }}
          onSubmit={handleDeleteAccount}
          currentTheme={currentTheme}
          loading={deleteLoading}
          modalStyles={modalStyles}
        />
      )}
    </PageShell>
  );
}

// Модальное окно выбора эмодзи
function EmojiModal({ onClose, onSelect, currentEmoji, currentTheme, modalStyles }) {
  const overlayRef = React.useRef(null);

  // Блокируем прокрутку при открытой модалке
  React.useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  const handleOverlayClick = (e) => {
    if (overlayRef.current === e.target) {
      onClose();
    }
  };

  return (
    <div
      style={modalStyles.overlay}
      ref={overlayRef}
      onClick={handleOverlayClick}
    >
      <div
        style={{
          ...modalStyles.modal,
          ...modalStyles.modalContent,
          background: currentTheme?.surface || "#fff",
          maxWidth: "550px",
        }}
      >
        <button onClick={onClose} style={modalStyles.closeButton}>
          ✕
        </button>
        <h2 style={{ color: currentTheme?.text || "#333" }}>
          <span style={{ marginRight: "8px" }}>😊</span>
          Выберите эмодзи
        </h2>

        <div style={modalStyles.emojiGridModal}>
          {EMOJI_OPTIONS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => {
                onSelect(emoji);
                onClose();
              }}
              style={{
                ...modalStyles.emojiButtonModal,
                border:
                  currentEmoji === emoji
                    ? `3px solid ${currentTheme?.primary || "#667eea"}`
                    : "3px solid transparent",
                background:
                  currentEmoji === emoji
                    ? currentTheme?.backgroundSecondary || "#f0f0ff"
                    : "transparent",
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// Модальное окно выбора цвета
function ColorModal({ onClose, onSelect, currentColor, currentTheme, modalStyles }) {
  const overlayRef = React.useRef(null);
  const [customColor, setCustomColor] = useState(currentColor);
  const [useCustom, setUseCustom] = useState(false);

  // Блокируем прокрутку при открытой модалке
  React.useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  const handleOverlayClick = (e) => {
    if (overlayRef.current === e.target) {
      onClose();
    }
  };

  const handleSelect = (color) => {
    onSelect(color);
    onClose();
  };

  const handleCustomSelect = () => {
    handleSelect(customColor);
  };

  return (
    <div
      style={modalStyles.overlay}
      ref={overlayRef}
      onClick={handleOverlayClick}
    >
      <div
        style={{
          ...modalStyles.modal,
          ...modalStyles.modalContent,
          background: currentTheme?.surface || "#fff",
          maxWidth: "500px",
        }}
      >
        <button onClick={onClose} style={modalStyles.closeButton}>
          ✕
        </button>
        <h2 style={{ color: currentTheme?.text || "#333" }}>
          <span style={{ marginRight: "8px" }}>🎨</span>
          Выберите цвет
        </h2>

        <div style={modalStyles.colorGridModal}>
          {COLOR_OPTIONS.map((color) => (
            <button
              key={color}
              onClick={() => handleSelect(color)}
              style={{
                ...modalStyles.colorButtonModal,
                background: color,
                border:
                  currentColor === color && !useCustom
                    ? `3px solid ${currentTheme?.text || "#333"}`
                    : "3px solid transparent",
                transform:
                  currentColor === color && !useCustom
                    ? "scale(1.1)"
                    : "scale(1)",
              }}
            />
          ))}
        </div>

        <div style={modalStyles.customColorSection}>
          <label
            style={{
              color: currentTheme?.textSecondary || "#666",
              marginBottom: "8px",
            }}
          >
            Или выберите свой цвет:
          </label>
          <div style={modalStyles.customColorInput}>
            <input
              type="color"
              value={customColor}
              onChange={(e) => {
                setCustomColor(e.target.value);
                setUseCustom(true);
              }}
              style={modalStyles.colorPicker}
            />
            <input
              type="text"
              value={customColor}
              onChange={(e) => {
                setCustomColor(e.target.value);
                setUseCustom(true);
              }}
              style={modalStyles.colorText}
              placeholder="#667eea"
            />
            <button
              onClick={handleCustomSelect}
              style={modalStyles.applyColorButton}
            >
              Применить
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Модальное окно смены имени
function NameModal({ nameForm, setNameForm, onClose, onSubmit, currentTheme, modalStyles }) {
  const overlayRef = React.useRef(null);

  // Блокируем прокрутку при открытой модалке
  React.useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  const handleOverlayClick = (e) => {
    if (overlayRef.current === e.target) {
      onClose();
    }
  };

  return (
    <div
      style={modalStyles.overlay}
      ref={overlayRef}
      onClick={handleOverlayClick}
    >
      <div
        style={{
          ...modalStyles.modal,
          ...modalStyles.modalContent,
          background: currentTheme?.surface || "#fff",
          maxWidth: "450px",
        }}
      >
        <button onClick={onClose} style={modalStyles.closeButton}>
          ✕
        </button>
        <h2 style={{ color: currentTheme?.text || "#333" }}>
          <FontAwesomeIcon icon={faSignature} style={{ marginRight: "8px" }} />
          Сменить имя
        </h2>

        <div style={modalStyles.formGroup}>
          <label style={{ color: currentTheme?.textSecondary || "#666" }}>
            Новое имя:
          </label>
          <input
            type="text"
            value={nameForm.new_name}
            onChange={(e) =>
              setNameForm({ ...nameForm, new_name: e.target.value })
            }
            style={modalStyles.input}
            placeholder="Ваше имя"
            autoFocus
          />
        </div>

        <div style={modalStyles.formGroup}>
          <label style={{ color: currentTheme?.textSecondary || "#666" }}>
            Текущий пароль:
          </label>
          <input
            type="password"
            value={nameForm.current_password}
            onChange={(e) =>
              setNameForm({ ...nameForm, current_password: e.target.value })
            }
            style={modalStyles.input}
            placeholder="••••••••"
          />
        </div>

        <div style={modalStyles.actions}>
          <button onClick={onClose} style={modalStyles.cancelButton}>
            Отмена
          </button>
          <button onClick={onSubmit} style={modalStyles.submitButton}>
            Сохранить
          </button>
        </div>
      </div>
    </div>
  );
}

// Модальное окно смены email
function EmailModal({
  emailForm,
  setEmailForm,
  onClose,
  onSubmit,
  currentTheme,
  modalStyles,
}) {
  // Блокируем прокрутку при открытой модалке
  React.useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  return (
    <div style={modalStyles.overlay}>
      <div
        style={{
          ...modalStyles.modal,
          background: currentTheme?.surface || "#fff",
        }}
      >
        <h2 style={{ color: currentTheme?.text || "#333" }}>
          <FontAwesomeIcon icon={faEnvelope} style={{ marginRight: "8px" }} />
          Сменить email
        </h2>

        <div style={modalStyles.formGroup}>
          <label style={{ color: currentTheme?.textSecondary || "#666" }}>
            Новый email:
          </label>
          <input
            type="email"
            value={emailForm.new_email}
            onChange={(e) =>
              setEmailForm({ ...emailForm, new_email: e.target.value })
            }
            style={modalStyles.input}
            placeholder="new@example.com"
          />
        </div>

        <div style={modalStyles.formGroup}>
          <label style={{ color: currentTheme?.textSecondary || "#666" }}>
            Текущий пароль:
          </label>
          <input
            type="password"
            value={emailForm.current_password}
            onChange={(e) =>
              setEmailForm({ ...emailForm, current_password: e.target.value })
            }
            style={modalStyles.input}
            placeholder="••••••••"
          />
        </div>

        <div style={modalStyles.actions}>
          <button onClick={onClose} style={modalStyles.cancelButton}>
            Отмена
          </button>
          <button onClick={onSubmit} style={modalStyles.submitButton}>
            Изменить email
          </button>
        </div>
      </div>
    </div>
  );
}

// Модальное окно смены пароля
function PasswordModal({
  passwordForm,
  setPasswordForm,
  passwordStrength,
  onClose,
  onSubmit,
  currentTheme,
  modalStyles,
}) {
  const strengthLevel = PASSWORD_STRENGTH_LEVELS[passwordStrength];

  // Блокируем прокрутку при открытой модалке
  React.useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  return (
    <div style={modalStyles.overlay}>
      <div
        style={{
          ...modalStyles.modal,
          background: currentTheme?.surface || "#fff",
        }}
      >
        <h2 style={{ color: currentTheme?.text || "#333" }}>
          <FontAwesomeIcon icon={faKey} style={{ marginRight: "8px" }} />
          Сменить пароль
        </h2>

        <div style={modalStyles.formGroup}>
          <label style={{ color: currentTheme?.textSecondary || "#666" }}>
            Текущий пароль:
          </label>
          <input
            type="password"
            value={passwordForm.current_password}
            onChange={(e) =>
              setPasswordForm({
                ...passwordForm,
                current_password: e.target.value,
              })
            }
            style={modalStyles.input}
            placeholder="••••••••"
          />
        </div>

        <div style={modalStyles.formGroup}>
          <label style={{ color: currentTheme?.textSecondary || "#666" }}>
            Новый пароль (мин. 6 символов):
          </label>
          <input
            type="password"
            value={passwordForm.new_password}
            onChange={(e) =>
              setPasswordForm({ ...passwordForm, new_password: e.target.value })
            }
            style={modalStyles.input}
            placeholder="Новый пароль"
          />

          {/* Индикатор сложности */}
          {passwordForm.new_password && (
            <div style={modalStyles.strengthContainer}>
              <div style={modalStyles.strengthBar}>
                <div
                  style={{
                    ...modalStyles.strengthFill,
                    width: `${(passwordStrength / 5) * 100}%`,
                    background: strengthLevel.color,
                  }}
                />
              </div>
              <span
                style={{
                  ...modalStyles.strengthLabel,
                  color: strengthLevel.color,
                }}
              >
                {strengthLevel.label}
              </span>
            </div>
          )}
        </div>

        <div style={modalStyles.formGroup}>
          <label style={{ color: currentTheme?.textSecondary || "#666" }}>
            Подтвердите пароль:
          </label>
          <input
            type="password"
            value={passwordForm.confirm_password}
            onChange={(e) =>
              setPasswordForm({
                ...passwordForm,
                confirm_password: e.target.value,
              })
            }
            style={modalStyles.input}
            placeholder="Повторите пароль"
          />
          {passwordForm.confirm_password &&
            passwordForm.confirm_password !== passwordForm.new_password && (
              <span
                style={{ color: "#e74c3c", fontSize: "13px", marginTop: "4px" }}
              >
                ⚠️ Пароли не совпадают
              </span>
            )}
        </div>

        <div style={modalStyles.actions}>
          <button onClick={onClose} style={modalStyles.cancelButton}>
            Отмена
          </button>
          <button onClick={onSubmit} style={modalStyles.submitButton}>
            Изменить пароль
          </button>
        </div>
      </div>
    </div>
  );
}

// Модальное окно загрузки фото (упрощенное - сервер делает обрезку)
function ImageModal({
  imagePreview,
  onImageSelect,
  onClose,
  onSubmit,
  currentTheme,
  modalStyles,
}) {
  const fileInputRef = React.useRef(null);

  // Блокируем прокрутку при открытой модалке
  React.useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  return (
    <div style={modalStyles.overlay}>
      <div
        style={{
          ...modalStyles.modal,
          background: currentTheme?.surface || "#fff",
          maxWidth: "500px",
        }}
      >
        <button onClick={onClose} style={modalStyles.closeButton}>
          ✕
        </button>
        <h2 style={{ color: currentTheme?.text || "#333" }}>
          <FontAwesomeIcon icon={faImage} style={{ marginRight: "8px" }} />
          Загрузить фото на аватар
        </h2>
        
        <p style={{ 
          color: currentTheme?.textSecondary || "#666", 
          fontSize: "14px",
          marginBottom: "20px",
          lineHeight: "1.6"
        }}>
          💡 Фото будет автоматически обрезано в квадрат и оптимизировано. 
          Поддерживаются форматы: JPG, PNG, WebP
        </p>

        {!imagePreview ? (
          <>
            <div style={modalStyles.imagePreviewContainer}>
              <div style={modalStyles.imagePlaceholder}>
                <FontAwesomeIcon
                  icon={faImage}
                  style={{ fontSize: "48px", color: "#ccc" }}
                />
                <p style={{ color: "#999", marginTop: "12px" }}>
                  Выберите изображение для аватара
                </p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={onImageSelect}
              style={{ display: "none" }}
            />

            <div style={modalStyles.actions}>
              <button onClick={onClose} style={modalStyles.cancelButton}>
                Отмена
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                style={modalStyles.submitButton}
              >
                <FontAwesomeIcon
                  icon={faImage}
                  style={{ marginRight: "8px" }}
                />
                Выбрать файл
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={modalStyles.imagePreviewContainer}>
              <img 
                src={imagePreview} 
                alt="Preview" 
                style={modalStyles.imagePreview} 
              />
            </div>

            <div style={modalStyles.actions}>
              <button 
                onClick={() => {
                  onClose();
                }} 
                style={modalStyles.cancelButton}
              >
                Отмена
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                style={modalStyles.selectButton}
              >
                Другое фото
              </button>
              <button
                onClick={onSubmit}
                style={modalStyles.submitButton}
              >
                <FontAwesomeIcon
                  icon={faCheck}
                  style={{ marginRight: "8px" }}
                />
                Загрузить
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={onImageSelect}
              style={{ display: "none" }}
            />
          </>
        )}
      </div>
    </div>
  );
}

// Модальное окно удаления аккаунта
function DeleteModal({ 
  deletePassword, 
  setDeletePassword, 
  onClose, 
  onSubmit, 
  currentTheme, 
  loading,
  modalStyles,
}) {
  const overlayRef = React.useRef(null);

  React.useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  const handleOverlayClick = (e) => {
    if (overlayRef.current === e.target && !loading) {
      onClose();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!loading) {
      onSubmit();
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0, 0, 0, 0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
      }}
      ref={overlayRef}
      onClick={handleOverlayClick}
    >
      <div
        style={{
          background: currentTheme?.surface || "#fff",
          borderRadius: "16px",
          padding: "32px",
          maxWidth: "450px",
          width: "90%",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          style={{
            margin: "0 0 16px",
            color: currentTheme?.text || "#333",
            fontSize: "24px",
            fontWeight: "700",
          }}
        >
          Удалить аккаунт?
        </h2>

        <p
          style={{
            margin: "0 0 24px",
            color: currentTheme?.textMuted || "#666",
            fontSize: "14px",
            lineHeight: "1.6",
          }}
        >
          Это действие необратимо! Все ваши данные будут безвозвратно удалены:
        </p>

        <ul
          style={{
            margin: "0 0 24px",
            paddingLeft: "20px",
            color: currentTheme?.text || "#333",
            fontSize: "14px",
          }}
        >
          <li style={{ marginBottom: "8px" }}>Все наборы карточек</li>
          <li style={{ marginBottom: "8px" }}>Прогресс обучения</li>
          <li style={{ marginBottom: "8px" }}>Статистика тренировок</li>
          <li style={{ marginBottom: "8px" }}>Сообщения в чатах</li>
          <li style={{ marginBottom: "8px" }}>Список друзей</li>
          <li>Все остальные данные</li>
        </ul>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "20px" }}>
            <label
              style={{
                display: "block",
                marginBottom: "8px",
                color: currentTheme?.text || "#333",
                fontSize: "14px",
                fontWeight: "600",
              }}
            >
              Введите ваш пароль для подтверждения:
            </label>
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Ваш пароль"
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px",
                border: `2px solid ${currentTheme?.border || "#ddd"}`,
                borderRadius: "8px",
                fontSize: "14px",
                background: currentTheme?.backgroundSecondary || "#f5f5f5",
                color: currentTheme?.text || "#333",
                outline: "none",
                transition: "border-color 0.2s",
              }}
              onFocus={(e) => {
                e.target.style.borderColor = "#e74c3c";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = currentTheme?.border || "#ddd";
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              gap: "12px",
              justifyContent: "flex-end",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              style={{
                padding: "12px 24px",
                background: currentTheme?.backgroundSecondary || "#f5f5f5",
                color: currentTheme?.text || "#333",
                border: "none",
                borderRadius: "8px",
                fontSize: "14px",
                cursor: loading ? "not-allowed" : "pointer",
                fontWeight: "600",
                opacity: loading ? 0.6 : 1,
              }}
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading || !deletePassword}
              style={{
                padding: "12px 24px",
                background:
                  loading || !deletePassword
                    ? "#95a5a6"
                    : "linear-gradient(135deg, #e74c3c, #c0392b)",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                fontSize: "14px",
                cursor: loading || !deletePassword ? "not-allowed" : "pointer",
                fontWeight: "600",
                opacity: loading || !deletePassword ? 0.6 : 1,
              }}
            >
              {loading ? "Удаление..." : "Удалить аккаунт"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
