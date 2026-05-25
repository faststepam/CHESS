import axios from 'axios';
import { API_URL, SOCKET_URL } from '../constants/env.js';
import { getToken } from '../utils/storage.js';

export { API_URL, SOCKET_URL };

const client = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

client.interceptors.request.use(async (config) => {
  const token = await getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

function normalizeError(error) {
  const data = error.response?.data || {};
  const nextError = new Error(data.message || error.message || 'Request failed.');

  nextError.status = error.response?.status;
  nextError.fields = data.errors || [];

  return nextError;
}

export async function apiRequest(path, options = {}) {
  try {
    const response = await client.request({
      url: path,
      method: options.method || 'GET',
      data: options.body,
      headers: options.headers,
      params: options.params
    });

    return response.data;
  } catch (error) {
    throw normalizeError(error);
  }
}