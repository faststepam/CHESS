const onlineUsers = new Map();

export function markUserOnline(userId) {
  onlineUsers.set(userId, (onlineUsers.get(userId) || 0) + 1);
}

export function markUserOffline(userId) {
  const count = onlineUsers.get(userId) || 0;

  if (count <= 1) {
    onlineUsers.delete(userId);
    return;
  }

  onlineUsers.set(userId, count - 1);
}

export function getOnlineUserIds() {
  return [...onlineUsers.keys()];
}

export function getOnlineUsersCount() {
  return onlineUsers.size;
}

export function isUserOnline(userId) {
  return onlineUsers.has(userId);
}