import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { LANGUAGE_STORAGE_KEY, TOKEN_STORAGE_KEY } from '../constants/env.js';

function canUseSecureStore() {
  return (
    Platform.OS !== 'web' &&
    typeof SecureStore.getItemAsync === 'function' &&
    typeof SecureStore.setItemAsync === 'function' &&
    typeof SecureStore.deleteItemAsync === 'function'
  );
}

export async function getToken() {
  if (canUseSecureStore()) {
    return SecureStore.getItemAsync(TOKEN_STORAGE_KEY);
  }

  return AsyncStorage.getItem(TOKEN_STORAGE_KEY);
}

export async function setToken(token) {
  if (!token) {
    if (canUseSecureStore()) {
      await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
      return;
    }

    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    return;
  }

  if (canUseSecureStore()) {
    await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
    return;
  }

  await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export async function removeToken() {
  if (canUseSecureStore()) {
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
    return;
  }

  await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
}

export async function getLanguagePreference() {
  return AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
}

export async function setLanguagePreference(language) {
  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, language);
}

export async function getJsonItem(key, fallback = null) {
  const raw = await AsyncStorage.getItem(key);

  if (!raw) {
    return fallback;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function setJsonItem(key, value) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}
