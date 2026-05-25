import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LanguageSwitcher } from '../components/LanguageSwitcher.jsx';
import { BodyText, Heading, Kicker, PremiumButton, PremiumCard, ScreenShell } from '../components/PremiumUI.jsx';
import { spacing } from '../constants/theme.js';
import { useI18n } from '../context/I18nContext.js';

export function HomeScreen({ navigation }) {
  const { t } = useI18n();

  return (
    <ScreenShell rightAccessory={<LanguageSwitcher />}>
      <PremiumCard style={styles.hero}>
        <Kicker>{t('home.kicker')}</Kicker>
        <Heading>{t('home.title')}</Heading>
        <BodyText>{t('home.subtitle')}</BodyText>
        <View style={styles.ctaRow}>
          <PremiumButton onPress={() => navigation.navigate('Register')} title={t('common.createAccount')} />
          <PremiumButton onPress={() => navigation.navigate('Login')} secondary title={t('common.signIn')} />
        </View>
      </PremiumCard>

      <View style={styles.infoGrid}>
        <PremiumCard soft style={styles.infoCard}>
          <Kicker>{t('home.liveTables')}</Kicker>
          <Text style={styles.blockValue}>{t('home.liveTablesText')}</Text>
        </PremiumCard>

        <PremiumCard soft style={styles.infoCard}>
          <Kicker>{t('home.realtimePlay')}</Kicker>
          <Text style={styles.blockValue}>{t('home.realtimePlayText')}</Text>
        </PremiumCard>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.md,
  },
  ctaRow: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  infoGrid: {
    gap: spacing.md,
  },
  infoCard: {
    flex: 1,
  },
  blockValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    lineHeight: 36,
  },
});
