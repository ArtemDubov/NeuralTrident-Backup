import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8081';

const friendsApi = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Добавляем токен авторизации к запросам
friendsApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Отправить запрос в друзья
 */
export const sendFriendRequest = (addresseeId) => {
  return friendsApi.post('/api/friends/request', { addressee_id: addresseeId });
};

/**
 * Принять запрос в друзья
 */
export const acceptFriendRequest = (friendshipId) => {
  return friendsApi.post(`/api/friends/request/${friendshipId}/accept`);
};

/**
 * Отклонить запрос в друзья
 */
export const rejectFriendRequest = (friendshipId) => {
  return friendsApi.post(`/api/friends/request/${friendshipId}/reject`);
};

/**
 * Отменить отправленный запрос
 */
export const cancelFriendRequest = (friendshipId) => {
  return friendsApi.post(`/api/friends/request/${friendshipId}/cancel`);
};

/**
 * Удалить друга
 */
export const removeFriend = (friendId) => {
  return friendsApi.delete(`/api/friends/${friendId}`);
};

/**
 * Заблокировать пользователя
 */
export const blockFriend = (friendId) => {
  return friendsApi.post(`/api/friends/${friendId}/block`);
};

/**
 * Разблокировать пользователя
 */
export const unblockFriend = (friendId) => {
  return friendsApi.post(`/api/friends/${friendId}/unblock`);
};

/**
 * Получить список заблокированных пользователей
 */
export const getBlockedUsers = () => {
  return friendsApi.get('/api/friends/blocked');
};

/**
 * Получить список друзей
 */
export const getFriends = () => {
  return friendsApi.get('/api/friends');
};

/**
 * Получить входящие запросы в друзья
 */
export const getFriendRequests = () => {
  return friendsApi.get('/api/friends/requests');
};

/**
 * Получить отправленные запросы в друзья
 */
export const getSentRequests = () => {
  return friendsApi.get('/api/friends/requests/sent');
};

/**
 * Поиск пользователей
 */
export const searchUsers = (query, limit = 20) => {
  return friendsApi.get('/api/friends/search', {
    params: { q: query, limit },
  });
};

/**
 * Проверить, являются ли пользователя друзьями
 */
export const checkFriendship = (userId) => {
  return friendsApi.get(`/api/friends/check/${userId}`);
};

export default friendsApi;
