import { getOnlineUserIds, getOnlineUsersCount, isUserOnline } from '../realtime/presence.js';

export async function getOnlineUsers(req, res) {
  return res.status(200).json({
    onlineUsers: getOnlineUserIds(),
    count: getOnlineUsersCount(),
    selfOnline: isUserOnline(req.user.id)
  });
}