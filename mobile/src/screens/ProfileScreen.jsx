import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { PageTopBar } from '../components/PageTopBar.jsx';
import { BodyText, Heading, InputField, Kicker, LoadingState, NoticeBanner, PremiumButton, PremiumCard, ScreenShell, StatPill } from '../components/PremiumUI.jsx';
import { spacing } from '../constants/theme.js';
import { useAuth } from '../context/AuthContext.js';
import { useI18n } from '../context/I18nContext.js';
import { useUiSound } from '../hooks/useUiSound.js';
import { localizeAuthError } from '../utils/authError.js';

export function ProfileScreen() {
  const { getProfile, logout, updateProfile } = useAuth();
  const { t, content } = useI18n();
  const navigation = useNavigation();
  const { playAlert, playSuccess } = useUiSound();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  async function loadProfile() {
    setLoading(true);

    try {
      const data = await getProfile();
      setProfile(data.profile);
      setForm({
        username: data.profile.user.username,
        email: data.profile.user.email,
        password: '',
        confirmPassword: '',
      });
    } catch (error) {
      setNotice({ tone: 'error', message: error.message });
      playAlert();
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, []);

  function validateForm() {
    const nextErrors = {};
    const normalizedUsername = form.username.trim();
    const normalizedEmail = form.email.trim();

    if (normalizedUsername.length < 3 || normalizedUsername.length > 30) {
      nextErrors.username = t('auth.usernameRange');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      nextErrors.email = t('auth.validEmail');
    }

    if (form.password && form.password.length < 6) {
      nextErrors.password = t('auth.passwordMin');
    }

    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = t('auth.passwordMatch');
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSave() {
    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    setErrors({});
    setNotice(null);

    try {
      const data = await updateProfile({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password || undefined,
      });
      setProfile((current) => ({ ...current, user: data.user }));
      setForm((current) => ({ ...current, password: '', confirmPassword: '' }));
      setNotice({ tone: 'success', message: t('profile.profileUpdated') });
      playSuccess();
    } catch (error) {
      const localized = localizeAuthError(t, error);
      setErrors(localized.fieldErrors);
      setNotice({ tone: 'error', message: localized.formMessage || error.message });
      playAlert();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <ScreenShell>
        <LoadingState label={t('common.loading')} />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <PageTopBar
        actions={[
          { key: 'tables', label: t('common.tables'), onPress: () => navigation.navigate('LobbyTab') },
          { key: 'academy', label: content('Chess Academy'), onPress: () => navigation.navigate('AcademyTab') },
        ]}
      />
      <PremiumCard>
        <Kicker>{t('profile.title')}</Kicker>
        <Heading>{profile?.user?.username || t('profile.title')}</Heading>
        <BodyText>{t('profile.subtitle')}</BodyText>
        <View style={styles.statsGrid}>
          <StatPill label={t('common.coins')} value={profile?.user?.coins || 0} />
          <StatPill label={t('common.level')} value={profile?.user?.level || 0} />
          <StatPill label={t('common.points')} value={profile?.user?.points || 0} />
          <StatPill label={t('common.rating')} value={profile?.user?.rating || 0} />
        </View>
      </PremiumCard>

      <PremiumCard soft>
        <Text style={styles.sectionTitle}>{t('profile.gameStats')}</Text>
        <View style={styles.statsGrid}>
          <StatPill label={t('profile.games')} value={profile?.stats?.totalGames || 0} />
          <StatPill label={t('profile.wins')} value={profile?.stats?.wins || 0} />
          <StatPill label={t('profile.draws')} value={profile?.stats?.draws || 0} />
          <StatPill label={t('profile.losses')} value={profile?.stats?.losses || 0} />
          <StatPill label={t('profile.winRate')} value={`${profile?.stats?.winRate || 0}%`} />
          <StatPill label={t('profile.averageMoves')} value={profile?.stats?.averageMoves || 0} />
        </View>
      </PremiumCard>

      <PremiumCard>
        <Text style={styles.sectionTitle}>{t('profile.accountSettings')}</Text>
        <NoticeBanner message={notice?.message} tone={notice?.tone || 'info'} />
        <InputField error={errors.username} label={t('common.username')} onChangeText={(username) => setForm((current) => ({ ...current, username }))} value={form.username} />
        <InputField autoCapitalize="none" error={errors.email} keyboardType="email-address" label={t('common.email')} onChangeText={(email) => setForm((current) => ({ ...current, email }))} value={form.email} />
        <InputField error={errors.password} hint={t('profile.newPasswordHint')} label={t('profile.newPassword')} onChangeText={(password) => setForm((current) => ({ ...current, password }))} secureTextEntry value={form.password} />
        <InputField error={errors.confirmPassword} label={t('profile.confirmNewPassword')} onChangeText={(confirmPassword) => setForm((current) => ({ ...current, confirmPassword }))} secureTextEntry value={form.confirmPassword} />
        <PremiumButton onPress={handleSave} title={submitting ? t('profile.savingChanges') : t('profile.saveChanges')} />
        <PremiumButton onPress={logout} secondary title={t('common.logout')} />
      </PremiumCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
  },
});
