import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LanguageSwitcher } from '../components/LanguageSwitcher.jsx';
import { BodyText, Heading, InputField, Kicker, NoticeBanner, PremiumButton, PremiumCard, ScreenShell } from '../components/PremiumUI.jsx';
import { spacing } from '../constants/theme.js';
import { useAuth } from '../context/AuthContext.js';
import { useI18n } from '../context/I18nContext.js';
import { useUiSound } from '../hooks/useUiSound.js';
import { localizeAuthError } from '../utils/authError.js';

export function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const { t } = useI18n();
  const { playAlert, playClick, playSuccess } = useUiSound();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validateForm() {
    const nextErrors = {};

    if (!form.email.trim()) {
      nextErrors.email = t('auth.emailRequired');
    }

    if (!form.password) {
      nextErrors.password = t('auth.passwordRequired');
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
      await login({ email: form.email.trim(), password: form.password });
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
        <Kicker>{t('auth.loginTitle')}</Kicker>
        <Heading>{t('auth.loginTitle')}</Heading>
        <BodyText>{t('auth.loginSubtitle')}</BodyText>
        <NoticeBanner message={notice} tone="error" />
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
        <PremiumButton onPress={handleSubmit} title={submitting ? t('auth.signingIn') : t('auth.login')} />
        <View style={styles.footerRow}>
          <Text style={styles.footerText}>{t('auth.needAccount')}</Text>
          <PremiumButton
            onPress={() => {
              playClick();
              navigation.navigate('Register');
            }}
            secondary
            style={styles.inlineButton}
            textStyle={styles.inlineButtonLabel}
            title={t('auth.register')}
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
