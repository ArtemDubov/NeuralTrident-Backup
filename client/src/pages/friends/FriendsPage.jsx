import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../../contexts/ThemeContext";
import { useToast } from "../../contexts/ToastContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import PageShell from "../../components/layout/PageShell";
import {
  getFriends,
  getFriendRequests,
  getSentRequests,
  searchUsers,
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  cancelFriendRequest,
  removeFriend,
  blockFriend,
} from "../../features/friends/api/friendsApi";
import {
  faUsers,
  faInbox,
  faPaperPlane,
  faSearch,
  faCheck,
  faTimes,
  faUserPlus,
  faComment,
  faEye,
  faBan,
} from "../../utils/icons";

export default function FriendsPage() {
  const { currentTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("friends"); // friends, requests, sent, search
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeTab === "friends") loadFriends();
    if (activeTab === "requests") loadRequests();
    if (activeTab === "sent") loadSentRequests();
  }, [activeTab]);

  // Автоматический поиск при вводе текста
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (searchQuery.trim()) {
        console.log("[FRIENDS SEARCH] Auto-searching for:", searchQuery);
        setLoading(true);
        try {
          const response = await searchUsers(searchQuery);
          console.log("[FRIENDS SEARCH] Found:", response.data.length, "users");
          setSearchResults(response.data);
        } catch (err) {
          console.error("Ошибка поиска:", err);
          setSearchResults([]);
        } finally {
          setLoading(false);
        }
      } else {
        setSearchResults([]);
      }
    }, 300); // Задержка 300ms для debounce

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const loadFriends = async () => {
    try {
      const response = await getFriends();
      setFriends(response.data);
    } catch (err) {
      console.error("Ошибка загрузки друзей:", err);
    }
  };

  const loadRequests = async () => {
    try {
      const response = await getFriendRequests();
      setRequests(response.data);
    } catch (err) {
      console.error("Ошибка загрузки запросов:", err);
    }
  };

  const loadSentRequests = async () => {
    try {
      const response = await getSentRequests();
      setSentRequests(response.data);
    } catch (err) {
      console.error("Ошибка загрузки отправленных запросов:", err);
    }
  };

  const handleSendRequest = async (userId) => {
    // Optimistic: mark user as "requested" in search results
    setSearchResults((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, _requested: true } : u)),
    );
    try {
      await sendFriendRequest(userId);
      toast.success("Запрос отправлен");
    } catch (err) {
      // Revert
      setSearchResults((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, _requested: false } : u)),
      );
      toast.error(
        "Ошибка: " +
          (err.response?.data?.detail || "Не удалось отправить запрос"),
      );
    }
  };

  const handleAcceptRequest = async (friendshipId, requesterData) => {
    // Optimistic: remove from incoming, add to friends
    const req = requests.find((r) => r.id === friendshipId);
    setRequests((prev) => prev.filter((r) => r.id !== friendshipId));
    if (req && req.requester) {
      setFriends((prev) => [
        ...prev,
        {
          id: req.requester.id,
          name: req.requester.name,
          email: req.requester.email,
        },
      ]);
    }
    try {
      await acceptFriendRequest(friendshipId);
      toast.success("Запрос принят");
    } catch (err) {
      // Revert
      setRequests((prev) => [...prev, req]);
      if (req && req.requester) {
        setFriends((prev) => prev.filter((f) => f.id !== req.requester.id));
      }
      toast.error(
        "Ошибка: " +
          (err.response?.data?.detail || "Не удалось принять запрос"),
      );
    }
  };

  const handleRejectRequest = async (friendshipId) => {
    // Optimistic: remove from incoming
    const req = requests.find((r) => r.id === friendshipId);
    setRequests((prev) => prev.filter((r) => r.id !== friendshipId));
    try {
      await rejectFriendRequest(friendshipId);
      toast.success("Запрос отклонён");
    } catch (err) {
      // Revert
      setRequests((prev) => [...prev, req]);
      toast.error(
        "Ошибка: " +
          (err.response?.data?.detail || "Не удалось отклонить запрос"),
      );
    }
  };

  const handleCancelRequest = async (friendshipId) => {
    // Optimistic: remove from sent
    const req = sentRequests.find((r) => r.id === friendshipId);
    setSentRequests((prev) => prev.filter((r) => r.id !== friendshipId));
    try {
      await cancelFriendRequest(friendshipId);
      toast.success("Запрос отменён");
    } catch (err) {
      // Revert
      setSentRequests((prev) => [...prev, req]);
      toast.error(
        "Ошибка: " +
          (err.response?.data?.detail || "Не удалось отменить запрос"),
      );
    }
  };

  const handleRemoveFriend = async (friendId) => {
    if (!window.confirm("Вы уверены, что хотите удалить этого друга?")) return;

    // Optimistic: remove from friends
    const friend = friends.find((f) => f.id === friendId);
    setFriends((prev) => prev.filter((f) => f.id !== friendId));
    try {
      await removeFriend(friendId);
      toast.success("Друг удалён");
    } catch (err) {
      // Revert
      if (friend) setFriends((prev) => [...prev, friend]);
      toast.error(
        "Ошибка: " + (err.response?.data?.detail || "Не удалось удалить друга"),
      );
    }
  };

  const handleBlockUser = async (userId) => {
    if (
      !window.confirm(
        "Вы уверены, что хотите заблокировать этого пользователя?",
      )
    )
      return;

    // Optimistic: remove from all lists
    const friend = friends.find((f) => f.id === userId);
    setFriends((prev) => prev.filter((f) => f.id !== userId));
    setRequests((prev) => prev.filter((r) => r.requester?.id !== userId));
    setSentRequests((prev) => prev.filter((r) => r.addressee?.id !== userId));
    try {
      await blockFriend(userId);
      toast.success("Пользователь заблокирован");
    } catch (err) {
      // Revert
      if (friend) setFriends((prev) => [...prev, friend]);
      toast.error(
        "Ошибка: " +
          (err.response?.data?.detail ||
            "Не удалось заблокировать пользователя"),
      );
    }
  };

  const tabs = [
    {
      key: "friends",
      label: (
        <>
          <FontAwesomeIcon icon={faUsers} style={{ marginRight: "6px" }} />
          Друзья
        </>
      ),
      count: friends.length,
    },
    {
      key: "requests",
      label: (
        <>
          <FontAwesomeIcon icon={faInbox} style={{ marginRight: "6px" }} />
          Входящие
        </>
      ),
      count: requests.length,
    },
    {
      key: "sent",
      label: (
        <>
          <FontAwesomeIcon icon={faPaperPlane} style={{ marginRight: "6px" }} />
          Отправленные
        </>
      ),
      count: sentRequests.length,
    },
    {
      key: "search",
      label: (
        <>
          <FontAwesomeIcon icon={faSearch} style={{ marginRight: "6px" }} />
          Поиск
        </>
      ),
    },
  ];

  return (
    <PageShell currentTheme={currentTheme}>
      {/* Табы */}
      <div style={{ ...styles.tabs, background: currentTheme.surface }}>
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              ...styles.tab,
              background:
                activeTab === tab.key ? currentTheme.primary : "transparent",
              color: activeTab === tab.key ? "#fff" : currentTheme.text,
            }}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span style={styles.tabCount}>{tab.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* Контент */}
      <div style={{ ...styles.content, background: currentTheme.surface }}>
        {activeTab === "friends" && (
          <div>
            <h2 style={{ color: currentTheme.text }}>Мои друзья</h2>
            {friends.length === 0 ? (
              <p style={{ color: currentTheme.textSecondary }}>
                У вас пока нет друзей. Добавьте кого-нибудь!
              </p>
            ) : (
              <div style={styles.friendsGrid}>
                {friends.map((friend) => (
                  <div
                    key={friend.id}
                    style={{
                      ...styles.friendCard,
                      background: currentTheme.backgroundSecondary,
                    }}
                  >
                    <div
                      style={{
                        ...styles.friendAvatar,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                      onClick={() => navigate(`/chat/${friend.id}`)}
                      title="Написать сообщение"
                    >
                      {friend.name.charAt(0).toUpperCase()}
                    </div>
                    <div
                      style={{ ...styles.friendInfo, cursor: "pointer" }}
                      onClick={() => navigate(`/chat/${friend.id}`)}
                      title="Написать сообщение"
                    >
                      <h3 style={{ color: currentTheme.text }}>
                        {friend.name}
                      </h3>
                    </div>
                    <div style={styles.friendActions}>
                      <button
                        onClick={() => navigate(`/chat/${friend.id}`)}
                        style={{
                          ...styles.friendActionBtn,
                          background: currentTheme.primary,
                        }}
                        title="Написать сообщение"
                      >
                        <FontAwesomeIcon icon={faComment} />
                      </button>
                      <button
                        onClick={() => navigate(`/profile/${friend.id}`)}
                        style={{
                          ...styles.friendActionBtn,
                          background: currentTheme.info,
                        }}
                        title="Посмотреть профиль"
                      >
                        <FontAwesomeIcon icon={faEye} />
                      </button>
                      <button
                        onClick={() => handleRemoveFriend(friend.id)}
                        style={{
                          ...styles.friendActionBtn,
                          background: currentTheme.error,
                        }}
                        title="Удалить друга"
                      >
                        <FontAwesomeIcon icon={faTimes} />
                      </button>
                      <button
                        onClick={() => handleBlockUser(friend.id)}
                        style={{
                          ...styles.friendActionBtn,
                          background: "#555",
                        }}
                        title="Заблокировать"
                      >
                        <FontAwesomeIcon icon={faBan} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "requests" && (
          <div>
            <h2 style={{ color: currentTheme.text }}>Входящие запросы</h2>
            {requests.length === 0 ? (
              <p style={{ color: currentTheme.textSecondary }}>
                Нет входящих запросов
              </p>
            ) : (
              <div style={styles.requestsList}>
                {requests.map((req) => (
                  <div
                    key={req.id}
                    style={{
                      ...styles.requestCard,
                      background: currentTheme.backgroundSecondary,
                    }}
                  >
                    <div
                      style={{ ...styles.requestAvatar, cursor: "pointer" }}
                      onClick={() =>
                        req.requester?.id &&
                        navigate(`/profile/${req.requester.id}`)
                      }
                      title="Посмотреть профиль"
                    >
                      {req.requester?.name?.charAt(0) || "?"}
                    </div>
                    <div
                      style={{ ...styles.requestInfo, cursor: "pointer" }}
                      onClick={() =>
                        req.requester?.id &&
                        navigate(`/profile/${req.requester.id}`)
                      }
                      title="Посмотреть профиль"
                    >
                      <h3 style={{ color: currentTheme.text }}>
                        {req.requester?.name || "Неизвестно"}
                      </h3>
                      <p style={{ color: currentTheme.textSecondary }}>
                        {req.requester?.email || ""}
                      </p>
                    </div>
                    <div style={styles.requestActions}>
                      <button
                        onClick={() =>
                          navigate(`/profile/${req.requester?.id}`)
                        }
                        style={{
                          ...styles.actionIconBtn,
                          background: currentTheme.info,
                        }}
                        title="Посмотреть профиль"
                      >
                        <FontAwesomeIcon icon={faEye} />
                      </button>
                      <button
                        onClick={() => handleAcceptRequest(req.id)}
                        style={{
                          ...styles.actionIconBtn,
                          background: currentTheme.success,
                        }}
                        title="Принять"
                      >
                        <FontAwesomeIcon icon={faCheck} />
                      </button>
                      <button
                        onClick={() => handleRejectRequest(req.id)}
                        style={{
                          ...styles.actionIconBtn,
                          background: currentTheme.error,
                        }}
                        title="Отклонить"
                      >
                        <FontAwesomeIcon icon={faTimes} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "sent" && (
          <div>
            <h2 style={{ color: currentTheme.text }}>Отправленные запросы</h2>
            {sentRequests.length === 0 ? (
              <p style={{ color: currentTheme.textSecondary }}>
                Нет отправленных запросов
              </p>
            ) : (
              <div style={styles.requestsList}>
                {sentRequests.map((req) => (
                  <div
                    key={req.id}
                    style={{
                      ...styles.requestCard,
                      background: currentTheme.backgroundSecondary,
                    }}
                  >
                    <div
                      style={{ ...styles.requestAvatar, cursor: "pointer" }}
                      onClick={() =>
                        req.addressee?.id &&
                        navigate(`/profile/${req.addressee.id}`)
                      }
                      title="Посмотреть профиль"
                    >
                      {req.addressee?.name?.charAt(0) || "?"}
                    </div>
                    <div
                      style={{ ...styles.requestInfo, cursor: "pointer" }}
                      onClick={() =>
                        req.addressee?.id &&
                        navigate(`/profile/${req.addressee.id}`)
                      }
                      title="Посмотреть профиль"
                    >
                      <h3 style={{ color: currentTheme.text }}>
                        {req.addressee?.name || "Неизвестно"}
                      </h3>
                      <p style={{ color: currentTheme.textSecondary }}>
                        {req.addressee?.email || ""}
                      </p>
                    </div>
                    <div style={styles.requestActions}>
                      <button
                        onClick={() =>
                          navigate(`/profile/${req.addressee?.id}`)
                        }
                        style={{
                          ...styles.actionIconBtn,
                          background: currentTheme.info,
                        }}
                        title="Посмотреть профиль"
                      >
                        <FontAwesomeIcon icon={faEye} />
                      </button>
                      <button
                        onClick={() => handleCancelRequest(req.id)}
                        style={{
                          ...styles.actionIconBtn,
                          background: currentTheme.warning,
                        }}
                        title="Отменить запрос"
                      >
                        <FontAwesomeIcon icon={faTimes} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "search" && (
          <div>
            <h2 style={{ color: currentTheme.text }}>Поиск пользователей</h2>
            <div style={styles.searchBar}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Введите имя или email"
                style={{
                  ...styles.searchInput,
                  background: currentTheme.background,
                  border: `1px solid ${currentTheme.border}`,
                  color: currentTheme.text,
                }}
              />
              {loading && (
                <div style={{ padding: "0 10px", color: currentTheme.primary }}>
                  <FontAwesomeIcon icon={faSearch} spin />
                </div>
              )}
            </div>

            {searchResults.length > 0 && (
              <div style={styles.searchResults}>
                {searchResults.map((userResult) => (
                  <div
                    key={userResult.id}
                    style={{
                      ...styles.searchResultCard,
                      background: currentTheme.backgroundSecondary,
                    }}
                  >
                    <div
                      style={{
                        ...styles.searchResultAvatar,
                        cursor: "pointer",
                      }}
                      onClick={() => navigate(`/profile/${userResult.id}`)}
                      title="Посмотреть профиль"
                    >
                      {userResult.name.charAt(0).toUpperCase()}
                    </div>
                    <div
                      style={{ ...styles.searchResultInfo, cursor: "pointer" }}
                      onClick={() => navigate(`/profile/${userResult.id}`)}
                      title="Посмотреть профиль"
                    >
                      <h3 style={{ color: currentTheme.text }}>
                        {userResult.name}
                      </h3>
                      <p style={{ color: currentTheme.textSecondary }}>
                        {userResult.email}
                      </p>
                    </div>
                    <div style={styles.requestActions}>
                      <button
                        onClick={() => navigate(`/profile/${userResult.id}`)}
                        style={{
                          ...styles.actionIconBtn,
                          background: currentTheme.info,
                        }}
                        title="Посмотреть профиль"
                      >
                        <FontAwesomeIcon icon={faEye} />
                      </button>
                      {!userResult._requested && (
                        <button
                          onClick={() => handleSendRequest(userResult.id)}
                          style={{
                            ...styles.actionIconBtn,
                            background: currentTheme.primary,
                          }}
                          title="Добавить в друзья"
                        >
                          <FontAwesomeIcon icon={faUserPlus} />
                        </button>
                      )}
                      {userResult._requested && (
                        <span style={styles.sentBadge}>
                          <FontAwesomeIcon
                            icon={faPaperPlane}
                            style={{ marginRight: "4px" }}
                          />
                          Отправлен
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </PageShell>
  );
}

const styles = {
  tabs: {
    display: "flex",
    gap: "8px",
    padding: "12px",
    borderRadius: "12px",
    marginBottom: "24px",
  },
  tab: {
    flex: 1,
    padding: "12px 20px",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "15px",
    fontWeight: "500",
    transition: "all 0.2s",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
  },
  tabCount: {
    background: "rgba(255,255,255,0.3)",
    padding: "2px 8px",
    borderRadius: "12px",
    fontSize: "12px",
  },
  content: {
    padding: "24px",
    borderRadius: "12px",
    minHeight: "400px",
  },
  friendsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
    gap: "16px",
    marginTop: "20px",
  },
  friendCard: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "16px",
    borderRadius: "12px",
  },
  friendAvatar: {
    width: "50px",
    height: "50px",
    borderRadius: "50%",
    background: "#667eea",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "20px",
    fontWeight: "bold",
    flexShrink: 0,
  },
  friendInfo: {
    flex: 1,
  },
  friendActions: {
    display: "flex",
    gap: "6px",
  },
  friendActionBtn: {
    width: "36px",
    height: "36px",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "opacity 0.2s",
  },
  requestsList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    marginTop: "20px",
  },
  requestCard: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "16px",
    borderRadius: "12px",
  },
  requestAvatar: {
    width: "50px",
    height: "50px",
    borderRadius: "50%",
    background: "#667eea",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "20px",
    fontWeight: "bold",
  },
  requestInfo: {
    flex: 1,
  },
  requestActions: {
    display: "flex",
    gap: "6px",
  },
  actionIconBtn: {
    width: "40px",
    height: "40px",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transition: "opacity 0.2s",
  },
  sentBadge: {
    padding: "8px 14px",
    borderRadius: "8px",
    background: "rgba(102,126,234,0.15)",
    color: "#667eea",
    fontSize: "13px",
    fontWeight: "500",
    display: "flex",
    alignItems: "center",
  },
  searchBar: {
    display: "flex",
    gap: "12px",
    marginTop: "20px",
  },
  searchInput: {
    flex: 1,
    padding: "12px 16px",
    borderRadius: "8px",
    fontSize: "15px",
    border: "1px solid",
  },
  searchButton: {
    padding: "12px 24px",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "18px",
  },
  searchResults: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    marginTop: "20px",
  },
  searchResultCard: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "16px",
    borderRadius: "12px",
  },
  searchResultAvatar: {
    width: "50px",
    height: "50px",
    borderRadius: "50%",
    background: "#667eea",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "20px",
    fontWeight: "bold",
  },
  searchResultInfo: {
    flex: 1,
  },
};
