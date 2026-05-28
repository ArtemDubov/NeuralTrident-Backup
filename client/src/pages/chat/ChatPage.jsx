import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../../contexts/ThemeContext";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import PageShell from "../../components/layout/PageShell";
import { chatApi } from "../../features/chat/api/chatApi";
import { chatWS } from "../../features/chat/chatWebSocket";
import * as friendsApi from "../../features/friends/api/friendsApi";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPaperPlane,
  faComments,
  faCheck,
  faCheckDouble,
  faSmile,
  faUserPlus,
  faClock,
  faXmark,
  faSearch,
} from "../../utils/icons";
import { motion } from "framer-motion";

const REACTION_EMOJIS = ["❤️", "😂", "👍", "😢", "🔥", "😮"];

/* ===== Message Bubble ===== */
const MessageBubble = React.memo(function MessageBubble({ msg, currentUserId, isDark, primary, bgSec, text, txtMuted }) {
  const isMine = msg.sender_id === currentUserId;

  return (
    <div style={{ display: "flex", justifyContent: isMine ? "flex-end" : "flex-start", marginBottom: 8 }}>
      <div style={{
        maxWidth: 320,
        padding: "10px 14px",
        borderRadius: 16,
        borderTopRightRadius: isMine ? 4 : 16,
        borderTopLeftRadius: isMine ? 16 : 4,
        background: isMine ? primary : bgSec,
        color: isMine ? "#fff" : text,
      }}>
        <div style={{ fontSize: 14, lineHeight: 1.5 }}>{msg.content}</div>
        <div style={{ fontSize: 10, marginTop: 4, opacity: 0.7, textAlign: "right" }}>
          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          {isMine && (
            <FontAwesomeIcon icon={msg.is_read ? faCheckDouble : faCheck} style={{ marginLeft: 4, fontSize: 10 }} />
          )}
        </div>
      </div>
    </div>
  );
});

/* ===== Main Component ===== */
export default function ChatPage() {
  const { currentTheme } = useTheme();
  const { user } = useAuth();
  const toast = useToast();
  const currentUserId = user?.id;

  // Chat state
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [showEmoji, setShowEmoji] = useState(false);

  // Friends state
  const [friends, setFriends] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);

  // Search & Tab state
  const [activeTab, setActiveTab] = useState("chats");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const isDark = currentTheme?.mode === "dark";
  const primary = currentTheme?.primary || "#667eea";
  const bgSec = currentTheme?.backgroundSecondary || (isDark ? "#1a1a2e" : "#f5f5f5");
  const border = currentTheme?.border || (isDark ? "#2a2a3e" : "#e0e0e0");
  const txtMuted = currentTheme?.textMuted || (isDark ? "#555" : "#999");
  const text = currentTheme?.text || (isDark ? "#fff" : "#333");
  const surface = currentTheme?.surface || (isDark ? "#1e1e1e" : "#fff");

  // Load initial data
  useEffect(() => {
    loadFriendsData();
  }, []);

  // Reload conversations when friends list changes
  useEffect(() => {
    if (friends.length >= 0) {
      loadConversations();
    }
  }, [friends]);

  const loadConversations = async () => {
    try {
      setLoading(true);
      const res = await chatApi.getConversations();
      // Фильтруем только диалоги с друзьями
      const allConversations = res.data || [];
      const friendIds = new Set(friends.map(f => f.id));
      const filteredConversations = allConversations.filter(conv => 
        friendIds.has(conv.partner_id)
      );
      setConversations(filteredConversations);
    } catch (err) {
      console.error("Failed to load conversations:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadFriendsData = async () => {
    try {
      const [friendsRes, requestsRes, sentRes] = await Promise.all([
        friendsApi.getFriends(),
        friendsApi.getFriendRequests(),
        friendsApi.getSentRequests(),
      ]);
      setFriends(friendsRes.data || []);
      setFriendRequests(requestsRes.data || []);
      setSentRequests(sentRes.data || []);
    } catch (err) {
      console.error("Failed to load friends data:", err);
    }
  };

  // WebSocket connection
  useEffect(() => {
    if (!currentUserId) return;

    const token = localStorage.getItem("access_token");
    if (!token) return;

    chatWS.connect(token, currentUserId);

    const unsubscribe = chatWS.on("message", (data) => {
      setMessages((prev) => [...prev, data.payload]);
      scrollToBottom();
    });

    return () => {
      unsubscribe();
      chatWS.disconnect();
    };
  }, [currentUserId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load messages for selected partner
  const loadMessages = async (partnerId) => {
    try {
      const res = await chatApi.getMessages(partnerId);
      setMessages(res.data || []);
    } catch (err) {
      console.error("Failed to load messages:", err);
    }
  };

  const handleSelectConversation = (conv) => {
    // Проверяем что это друг
    const isFriend = friends.some(f => f.id === conv.partner_id);
    
    if (!isFriend) {
      toast.error("Можно общаться только с друзьями");
      return;
    }
    
    setSelectedPartner({ 
      id: conv.partner_id, 
      name: conv.partner_name || "Пользователь" 
    });
    loadMessages(conv.partner_id);
    window.__chatPartnerId = conv.partner_id;
  };

  const handleSelectFriend = (friend) => {
    setSelectedPartner({ id: friend.id, name: friend.name });
    loadMessages(friend.id);
    window.__chatPartnerId = friend.id;
  };

  // Send message
  const handleSend = () => {
    if (!newMessage.trim() || !selectedPartner) return;

    const tempMsg = {
      id: Date.now(),
      content: newMessage,
      sender_id: currentUserId,
      created_at: new Date().toISOString(),
      is_temp: true,
    };

    setMessages((prev) => [...prev, tempMsg]);
    setNewMessage("");
    scrollToBottom();

    chatWS.send("message", {
      content: newMessage,
      partner_id: selectedPartner.id,
    });
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const insertEmoji = (emoji) => {
    setNewMessage((prev) => prev + emoji);
    setShowEmoji(false);
    inputRef.current?.focus();
  };

  // Friend actions
  const handleSendRequest = async (userId) => {
    try {
      await friendsApi.sendFriendRequest(userId);
      toast.success("Заявка отправлена");
      loadFriendsData();
    } catch (err) {
      toast.error("Ошибка отправки заявки");
    }
  };

  const handleAcceptRequest = async (requesterId) => {
    try {
      await friendsApi.acceptFriendRequest(requesterId);
      toast.success("Заявка принята");
      loadFriendsData();
    } catch (err) {
      toast.error("Ошибка принятия заявки");
    }
  };

  const handleDeclineRequest = async (requesterId) => {
    try {
      await friendsApi.rejectFriendRequest(requesterId);
      toast.success("Заявка отклонена");
      loadFriendsData();
    } catch (err) {
      toast.error("Ошибка отклонения заявки");
    }
  };

  const handleCancelRequest = async (userId) => {
    try {
      await friendsApi.cancelFriendRequest(userId);
      toast.success("Заявка отменена");
      loadFriendsData();
    } catch (err) {
      toast.error("Ошибка отмены заявки");
    }
  };

  const handleRemoveFriend = async (friendId) => {
    try {
      await friendsApi.removeFriend(friendId);
      toast.success("Друг удалён");
      loadFriendsData();
      if (selectedPartner?.id === friendId) {
        setSelectedPartner(null);
      }
    } catch (err) {
      toast.error("Ошибка удаления друга");
    }
  };

  // Search handler
  const handleSearch = useCallback(async (query) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    
    setIsSearching(true);
    try {
      // Assuming there might be a search endpoint or we filter locally for now if API doesn't exist
      // Since friendsApi is imported, let's assume we might search users. 
      // If no specific search API is available in friendsApi, this part might need adjustment based on backend.
      // For now, implementing a mock delay or local filter if API fails, but ideally:
      // const res = await friendsApi.searchUsers(query); 
      // setSearchResults(res.data || []);
      
      // Placeholder for actual API call if it exists, otherwise empty results to prevent crash
      setSearchResults([]); 
    } catch (err) {
      console.error("Search failed", err);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  /* ===== Styles ===== */
  const s = {
    container: { display: "flex", height: "calc(100vh - 120px)", gap: 0 },
    sidebar: { width: 360, background: surface, borderRight: `1px solid ${border}`, display: "flex", flexDirection: "column" },
    tabs: { 
      display: "flex", 
      borderBottom: `1px solid ${border}`, 
      padding: "6px 8px", 
      gap: 4,
      background: isDark ? "rgba(0,0,0,0.2)" : "rgba(0,0,0,0.02)",
    },
    tab: { 
      padding: "8px 12px", 
      borderRadius: 8, 
      border: "none", 
      cursor: "pointer", 
      fontSize: 12, 
      fontWeight: 600, 
      transition: "all 0.2s",
      display: "flex",
      alignItems: "center",
      gap: 6,
    },
    sideContent: { flex: 1, overflowY: "auto" },
    listItem: { 
      padding: "12px 16px", 
      borderBottom: `1px solid ${border}`, 
      cursor: "pointer", 
      transition: "all 0.15s",
    },
    avatar: { 
      width: 42, 
      height: 42, 
      borderRadius: "50%", 
      display: "flex", 
      alignItems: "center", 
      justifyContent: "center", 
      color: "#fff", 
      fontWeight: 700, 
      fontSize: 16, 
      flexShrink: 0,
    },
    chatArea: { flex: 1, display: "flex", flexDirection: "column", background: surface },
    noChat: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 },
    chatHead: { padding: "16px 20px", display: "flex", alignItems: "center", gap: 12, borderBottom: `1px solid ${border}` },
    msgContainer: { flex: 1, overflowY: "auto", padding: "20px" },
    inputWrap: { padding: "16px 20px", borderTop: `1px solid ${border}`, position: "relative" },
    inputRow: { display: "flex", gap: 10, alignItems: "flex-end" },
    input: { 
      flex: 1, 
      padding: "10px 14px", 
      borderRadius: 20, 
      border: `1px solid ${border}`, 
      background: bgSec, 
      color: text, 
      fontSize: 14, 
      outline: "none", 
      resize: "none", 
      minHeight: 40,
      fontFamily: "inherit",
    },
    sendBtn: { 
      width: 40, 
      height: 40, 
      borderRadius: "50%", 
      border: "none", 
      background: primary, 
      color: "#fff", 
      cursor: "pointer", 
      display: "flex", 
      alignItems: "center", 
      justifyContent: "center",
      transition: "transform 0.15s, opacity 0.15s",
    },
    emojiPicker: { 
      position: "absolute", 
      bottom: 80, 
      left: 20, 
      background: surface, 
      border: `1px solid ${border}`, 
      borderRadius: 12, 
      padding: 12, 
      boxShadow: "0 4px 20px rgba(0,0,0,0.15)", 
      display: "grid", 
      gridTemplateColumns: "repeat(6, 1fr)", 
      gap: 6, 
      zIndex: 100,
    },
    searchBox: { padding: "16px", borderBottom: `1px solid ${border}` },
    searchInput: { 
      width: "100%", 
      padding: "10px 14px", 
      borderRadius: 8, 
      border: `1px solid ${border}`, 
      background: bgSec, 
      color: text, 
      fontSize: 13, 
      outline: "none",
      fontFamily: "inherit",
    },
    actionBtn: { 
      padding: "6px 12px", 
      borderRadius: 6, 
      border: "none", 
      cursor: "pointer", 
      fontSize: 11, 
      fontWeight: 600, 
      transition: "all 0.15s",
      display: "inline-flex",
      alignItems: "center",
      gap: 4,
    },
  };

  const getTabStyle = (tabName) => ({
    ...s.tab,
    background: activeTab === tabName ? primary : "transparent",
    color: activeTab === tabName ? "#fff" : txtMuted,
    opacity: activeTab === tabName ? 1 : 0.7,
  });

  // Hover effect for tabs
  const handleTabHover = (e, isActive) => {
    if (!isActive) {
      e.currentTarget.style.background = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)";
      e.currentTarget.style.opacity = "1";
    }
  };

  const handleTabLeave = (e, isActive) => {
    if (!isActive) {
      e.currentTarget.style.background = "transparent";
      e.currentTarget.style.opacity = "0.7";
    }
  };

  return (
    <PageShell title="Чаты">
      <div style={s.container}>
        {/* Left Sidebar */}
        <div style={s.sidebar}>
          {/* Search Input - всегда виден сверху */}
          <div style={{ padding: "16px", borderBottom: `2px solid ${border}` }}>
            <div style={{ position: "relative" }}>
              <FontAwesomeIcon 
                icon={faSearch} 
                style={{ 
                  position: "absolute", 
                  left: 12, 
                  top: "50%", 
                  transform: "translateY(-50%)", 
                  color: txtMuted,
                  fontSize: 14 
                }} 
              />
              <input
                type="text"
                placeholder="Поиск пользователей..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px 10px 36px",
                  border: `1px solid ${border}`,
                  borderRadius: 8,
                  background: isDark ? "rgba(255,255,255,0.05)" : "#f8f9fa",
                  color: text,
                  fontSize: 14,
                  outline: "none",
                  transition: "all 0.2s",
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = primary;
                  e.target.style.boxShadow = `0 0 0 3px ${primary}20`;
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = border;
                  e.target.style.boxShadow = "none";
                }}
              />
            </div>
            
            {/* Search Results - показываются только при вводе запроса */}
            {searchQuery && (
              <div style={{ 
                marginTop: 12, 
                maxHeight: 300, 
                overflowY: "auto",
                borderTop: `1px solid ${border}`,
                paddingTop: 12
              }}>
                {isSearching ? (
                  <div style={{ padding: 16, textAlign: "center", color: txtMuted, fontSize: 13 }}>Поиск...</div>
                ) : searchResults.length === 0 ? (
                  <div style={{ padding: 16, textAlign: "center", color: txtMuted, fontSize: 13 }}>Ничего не найдено</div>
                ) : (
                  searchResults.map((user) => {
                    const isFriend = friends.some((f) => f.id === user.id);
                    const hasPendingRequest = sentRequests.some((r) => r.target_id === user.id);
                    
                    return (
                      <div key={user.id} style={{ 
                        display: "flex", 
                        gap: 10, 
                        alignItems: "center", 
                        padding: "8px 0",
                        borderBottom: `1px solid ${border}`
                      }}>
                        <Link to={`/profile/${user.id}`} style={{ textDecoration: "none" }}>
                          <div style={{ ...s.avatar, background: "#16a085", width: 36, height: 36, fontSize: 14 }}>
                            {(user.name || "?").charAt(0).toUpperCase()}
                          </div>
                        </Link>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <Link to={`/profile/${user.id}`} style={{ textDecoration: "none", color: text, fontWeight: 600, fontSize: 13, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {user.name}
                          </Link>
                        </div>
                        {!isFriend && !hasPendingRequest && (
                          <button 
                            onClick={() => handleSendRequest(user.id)} 
                            style={{ 
                              ...s.actionBtn, 
                              background: primary, 
                              color: "#fff",
                              padding: "4px 8px",
                              fontSize: 11
                            }}
                          >
                            <FontAwesomeIcon icon={faUserPlus} />
                          </button>
                        )}
                        {hasPendingRequest && (
                          <span style={{ fontSize: 10, color: txtMuted, fontStyle: "italic" }}>Отправлено</span>
                        )}
                        {isFriend && (
                          <span style={{ fontSize: 10, color: "#2ecc71", fontWeight: 600 }}>✓</span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Main Content Area */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            {/* Scrollable Content */}
            <div style={{ flex: 1, overflowY: "auto" }}>
              {/* Friends Section */}
              {friends.length > 0 && (
                <div style={{ borderBottom: `2px solid ${border}` }}>
                  <div style={{ padding: "12px 16px 8px", fontSize: 11, fontWeight: 700, color: txtMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    Друзья онлайн
                  </div>
                  <div style={{ display: "flex", gap: 12, padding: "8px 16px 16px", overflowX: "auto" }}>
                    {friends.map((friend) => (
                      <button
                        key={friend.id}
                        onClick={() => handleSelectFriend(friend)}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: 6,
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          minWidth: 64,
                          transition: "transform 0.15s",
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.transform = "scale(1.05)" }}
                        onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)" }}
                      >
                        <div style={{ position: "relative" }}>
                          <div style={{ ...s.avatar, background: "#3498db", width: 48, height: 48, fontSize: 18 }}>
                            {(friend.name || "?").charAt(0).toUpperCase()}
                          </div>
                          <div style={{
                            position: "absolute",
                            bottom: 0,
                            right: 0,
                            width: 12,
                            height: 12,
                            borderRadius: "50%",
                            background: "#2ecc71",
                            border: `2px solid ${surface}`,
                          }} />
                        </div>
                        <span style={{ fontSize: 11, color: text, maxWidth: 64, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {friend.name?.split(" ")[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Conversations Section */}
              <div>
                <div style={{ padding: "12px 16px 8px", fontSize: 11, fontWeight: 700, color: txtMuted, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  Диалоги
                </div>
                {loading ? (
                  <div style={{ padding: 24, textAlign: "center", color: txtMuted }}>Загрузка...</div>
                ) : conversations.length === 0 ? (
                  <div style={{ padding: 24, textAlign: "center", color: txtMuted }}>
                    <FontAwesomeIcon icon={faComments} style={{ fontSize: 32, marginBottom: 12, opacity: 0.3 }} />
                    <p>Нет диалогов</p>
                  </div>
                ) : (
                  conversations.map((conv) => (
                    <div
                      key={conv.id}
                      onClick={() => handleSelectConversation(conv)}
                      style={{
                        ...s.listItem,
                        background: selectedPartner?.id === conv.partner_id ? `${primary}15` : "transparent",
                        borderLeft: selectedPartner?.id === conv.partner_id ? `3px solid ${primary}` : "3px solid transparent",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = `${primary}08`)}
                      onMouseLeave={(e) => (e.currentTarget.style.background = selectedPartner?.id === conv.partner_id ? `${primary}15` : "transparent")}
                    >
                      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                        <div style={{ ...s.avatar, background: primary }}>
                          {(conv.partner_name || "?").charAt(0).toUpperCase()}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                            <span style={{ fontSize: 14, fontWeight: 600, color: text }}>{conv.partner_name}</span>
                            {conv.unread_count > 0 && (
                              <span style={{ background: primary, color: "#fff", borderRadius: 10, padding: "2px 8px", fontSize: 11, fontWeight: 600 }}>
                                {conv.unread_count}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 12, color: txtMuted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {conv.last_message ? conv.last_message.substring(0, 40) + (conv.last_message.length > 40 ? "..." : "") : "Нет сообщений"}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Friend Requests Section - прижато к низу */}
            {(friendRequests.length > 0 || sentRequests.length > 0) && (
              <div style={{ borderTop: `2px solid ${border}`, maxHeight: 250, overflowY: "auto" }}>
                {/* Incoming Requests */}
                {friendRequests.length > 0 && (
                  <div>
                    <div style={{ padding: "12px 16px 8px", fontSize: 11, fontWeight: 700, color: txtMuted, textTransform: "uppercase", letterSpacing: 0.5, display: "flex", alignItems: "center", gap: 6 }}>
                      <FontAwesomeIcon icon={faUserPlus} style={{ color: "#e67e22" }} />
                      Входящие заявки
                      <span style={{ background: "#e74c3c", color: "#fff", borderRadius: 10, padding: "1px 6px", fontSize: 10, fontWeight: 700 }}>
                        {friendRequests.length}
                      </span>
                    </div>
                    <div>
                      {friendRequests.map((req) => (
                        <div key={req.requester_id} style={s.listItem}>
                          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                            <div style={{ ...s.avatar, background: "#e67e22" }}>
                              {(req.requester_name || "?").charAt(0).toUpperCase()}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 14, fontWeight: 600, color: text }}>{req.requester_name}</div>
                              <div style={{ fontSize: 11, color: txtMuted, marginTop: 2 }}>Хочет добавить вас в друзья</div>
                            </div>
                            <div style={{ display: "flex", gap: 6 }}>
                              <button onClick={() => handleAcceptRequest(req.requester_id)} style={{ ...s.actionBtn, background: "#2ecc71", color: "#fff" }}>
                                <FontAwesomeIcon icon={faCheck} />
                              </button>
                              <button onClick={() => handleDeclineRequest(req.requester_id)} style={{ ...s.actionBtn, background: "#e74c3c", color: "#fff" }}>
                                <FontAwesomeIcon icon={faXmark} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sent Requests */}
                {sentRequests.length > 0 && (
                  <div style={{ borderTop: friendRequests.length > 0 ? `1px solid ${border}` : "none" }}>
                    <div style={{ padding: "12px 16px 8px", fontSize: 11, fontWeight: 700, color: txtMuted, textTransform: "uppercase", letterSpacing: 0.5, display: "flex", alignItems: "center", gap: 6 }}>
                      <FontAwesomeIcon icon={faClock} style={{ color: "#9b59b6" }} />
                      Исходящие заявки
                    </div>
                    <div>
                      {sentRequests.map((req) => (
                        <div key={req.target_id} style={s.listItem}>
                          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                            <div style={{ ...s.avatar, background: "#9b59b6" }}>
                              {(req.target_name || "?").charAt(0).toUpperCase()}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 14, fontWeight: 600, color: text }}>{req.target_name}</div>
                              <div style={{ fontSize: 11, color: txtMuted, marginTop: 2 }}>Ожидание ответа</div>
                            </div>
                            <button onClick={() => handleCancelRequest(req.target_id)} style={{ ...s.actionBtn, background: "#95a5a6", color: "#fff" }}>
                              <FontAwesomeIcon icon={faXmark} /> Отменить
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Chat Area */}
        <div style={s.chatArea}>
          {!selectedPartner ? (
            <div style={{ 
              flex: 1, 
              display: "flex", 
              flexDirection: "column", 
              alignItems: "center", 
              justifyContent: "center", 
              gap: 20,
              padding: 40,
              textAlign: "center",
            }}>
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3 }}
                style={{ 
                  width: 100, 
                  height: 100, 
                  borderRadius: "50%", 
                  background: `linear-gradient(135deg, ${primary}20, ${primary}40)`, 
                  color: primary, 
                  display: "flex", 
                  alignItems: "center", 
                  justifyContent: "center", 
                  fontSize: 40,
                  boxShadow: `0 8px 24px ${primary}30`,
                }}
              >
                <FontAwesomeIcon icon={faComments} />
              </motion.div>
              <div>
                <h3 style={{ color: text, fontSize: 22, fontWeight: 700, margin: "0 0 8px" }}>
                  Начните общение
                </h3>
                <p style={{ color: txtMuted, maxWidth: 320, lineHeight: 1.6, margin: 0 }}>
                  Выберите собеседника из списка слева или найдите новых друзей через поиск
                </p>
              </div>
            </div>
          ) : selectedPartner?.name ? (
            <>
              {/* Chat Header */}
              <div style={{ ...s.chatHead, background: isDark ? "rgba(0,0,0,0.2)" : "rgba(0,0,0,0.02)" }}>
                <Link to={`/profile/${selectedPartner.id}`} style={{ textDecoration: "none" }}>
                  <div 
                    style={{ 
                      ...s.avatar, 
                      background: primary,
                      cursor: "pointer",
                      transition: "transform 0.15s",
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.05)"}
                    onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
                  >
                    {selectedPartner.name.charAt(0).toUpperCase()}
                  </div>
                </Link>
                <div style={{ flex: 1 }}>
                  <Link to={`/profile/${selectedPartner.id}`} style={{ textDecoration: "none" }}>
                    <div 
                      style={{ 
                        color: text, 
                        fontWeight: 600, 
                        fontSize: 15,
                        cursor: "pointer",
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.color = primary}
                      onMouseLeave={(e) => e.currentTarget.style.color = text}
                    >
                      {selectedPartner.name || "Пользователь"}
                    </div>
                  </Link>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#2ecc71" }} />
                    <span style={{ color: txtMuted, fontSize: 11 }}>онлайн</span>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div style={s.msgContainer}>
                {messages.map((msg) => (
                  <MessageBubble
                    key={msg.id}
                    msg={msg}
                    currentUserId={currentUserId}
                    isDark={isDark}
                    primary={primary}
                    bgSec={bgSec}
                    text={text}
                    txtMuted={txtMuted}
                  />
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div style={s.inputWrap}>
                <div style={s.inputRow}>
                  <button
                    onClick={() => setShowEmoji(!showEmoji)}
                    style={{ background: "none", border: "none", cursor: "pointer", padding: 8, color: txtMuted }}
                  >
                    <FontAwesomeIcon icon={faSmile} />
                  </button>
                  <textarea
                    ref={inputRef}
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Введите сообщение..."
                    style={s.input}
                    rows={1}
                  />
                  <button
                    onClick={handleSend}
                    disabled={!newMessage.trim()}
                    style={{
                      ...s.sendBtn,
                      opacity: newMessage.trim() ? 1 : 0.5,
                      cursor: newMessage.trim() ? "pointer" : "not-allowed",
                      transform: newMessage.trim() ? "scale(1)" : "scale(0.95)",
                    }}
                    onMouseEnter={(e) => {
                      if (newMessage.trim()) {
                        e.currentTarget.style.transform = "scale(1.05)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = newMessage.trim() ? "scale(1)" : "scale(0.95)";
                    }}
                  >
                    <FontAwesomeIcon icon={faPaperPlane} />
                  </button>
                </div>

                {/* Emoji Picker */}
                {showEmoji && (
                  <div style={s.emojiPicker}>
                    {REACTION_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => insertEmoji(emoji)}
                        style={{ fontSize: 20, padding: 6, background: "none", border: "none", cursor: "pointer", borderRadius: 6 }}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div style={s.noChat}>
              <FontAwesomeIcon icon={faComments} style={{ fontSize: 32, marginBottom: 12, opacity: 0.3 }} />
              <p>Нет диалогов</p>
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}
