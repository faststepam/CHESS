export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5000/api';
export const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || API_URL.replace(/\/api$/, '');
export const LANGUAGE_STORAGE_KEY = 'chess-language';
export const TOKEN_STORAGE_KEY = 'chess-token';
