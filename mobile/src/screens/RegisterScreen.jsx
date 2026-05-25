import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LanguageSwitcher } from '../components/LanguageSwitcher.jsx';
import { BodyText, Heading, InputField, Kicker, NoticeBanner, PremiumButton, PremiumCard, ScreenShell } from '../components/PremiumUI.jsx';
import { spacing } from '../constants/theme.js';
import { useAuth } from '../context/AuthContext.js';
import { useI18n } from '../context/I18nContext.js';
import { useUiSound } from '../hooks/useUiSound.js';
import { localizeAuthError } from '../utils/authError.js';

export function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const { t } = useI18n();
  const { playAlert, playClick, playSuccess } = useUiSound();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validateForm() {
    const nextErrors = {};

    if (form.username.trim().length < 3) {
      nextErrors.username = t('auth.usernameMin');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = t('auth.validEmail');
    }

    if (form.password.length < 6) {
      nextErrors.password = t('auth.passwordMin');
    }

    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = t('auth.passwordMatch');
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit() {
    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    setErrors({});
    setNotice('');

    try {
      await register({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      playSuccess();
    } catch (error) {
      const localized = localizeAuthError(t, error);
      setErrors(localized.fieldErrors);
      setNotice(localized.formMessage || error.message);
      playAlert();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScreenShell rightAccessory={<LanguageSwitcher />}>
      <PremiumCard>
        <Kicker>{t('auth.registerTitle')}</Kicker>
        <Heading>{t('auth.registerTitle')}</Heading>
        <BodyText>{t('auth.registerSubtitle')}</BodyText>
        <NoticeBanner message={notice} tone="error" />
        <InputField
          error={errors.username}
          label={t('common.username')}
          onChangeText={(username) => setForm((current) => ({ ...current, username }))}
          value={form.username}
        />
        <InputField
          autoCapitalize="none"
          error={errors.email}
          keyboardType="email-address"
          label={t('common.email')}
          onChangeText={(email) => setForm((current) => ({ ...current, email }))}
          value={form.email}
        />
        <InputField
          error={errors.password}
          label={t('common.password')}
          onChangeText={(password) => setForm((current) => ({ ...current, password }))}
          secureTextEntry
          value={form.password}
        />
        <InputField
          error={errors.confirmPassword}
          label={t('common.confirmPassword')}
          onChangeText={(confirmPassword) => setForm((current) => ({ ...current, confirmPassword }))}
          secureTextEntry
          value={form.confirmPassword}
        />
        <PremiumButton onPress={handleSubmit} title={submitting ? t('auth.creatingAccount') : t('auth.register')} />
        <View style={styles.footerRow}>
          <Text style={styles.footerText}>{t('auth.alreadyHaveAccount')}</Text>
          <PremiumButton
            onPress={() => {
              playClick();
              navigation.navigate('Login');
            }}
            secondary
            style={styles.inlineButton}
            textStyle={styles.inlineButtonLabel}
            title={t('auth.login')}
          />
        </View>
      </PremiumCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  footerRow: {
    gap: spacing.sm,
  },
  footerText: {
    color: '#cbd5e1',
  },
  inlineButton: {
    minHeight: 48,
  },
  inlineButtonLabel: {
    fontSize: 14,
  },
});
