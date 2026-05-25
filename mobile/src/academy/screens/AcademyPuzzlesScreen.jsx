import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BoardChallengeCard } from '../components/BoardChallengeCard.jsx';
import { PageTopBar } from '../../components/PageTopBar.jsx';
import { BodyText, Heading, Kicker, NoticeBanner, PremiumButton, PremiumCard, ScreenShell } from '../../components/PremiumUI.jsx';
import { colors, spacing } from '../../constants/theme.js';
import { useAcademy } from '../../context/AcademyContext.js';
import { useI18n } from '../../context/I18nContext.js';

export function AcademyPuzzlesScreen({ navigation }) {
  const academy = useAcademy();
  const { content, t } = useI18n();
  const [selectedId, setSelectedId] = useState(academy.dailyPuzzle?.id || academy.challenges.find((item) => item.surface === 'puzzles')?.id || null);
  const [notice, setNotice] = useState(null);

  const puzzles = useMemo(() => academy.challenges.filter((challenge) => challenge.surface === 'puzzles'), [academy.challenges]);
  const selectedChallenge = puzzles.find((challenge) => challenge.id === selectedId) || puzzles[0] || null;

  function handleSolved(result) {
    const response = academy.recordChallengeResult({
      challengeId: result.challenge.id,
      solved: true,
      xpReward: result.challenge.xpReward,
      attempts: result.attempts,
      hintsUsed: result.hintsUsed,
      score: Math.max(50, result.challenge.xpReward || 0),
      timeSpentSeconds: 20,
    });

    setNotice({ tone: 'success', message: `${content('XP')} +${response.xpAwarded}` });
  }

  return (
    <ScreenShell>
      <PageTopBar
        actions={[
          { key: 'tables', label: t('common.tables'), onPress: () => navigation.navigate('MainTabs', { screen: 'LobbyTab' }) },
          { key: 'academy', label: content('Academy Home'), onPress: () => navigation.navigate('MainTabs', { screen: 'AcademyTab' }) },
        ]}
      />
      <PremiumCard>
        <Kicker>{content('Puzzles')}</Kicker>
        <Heading>{content('Tactical puzzles')}</Heading>
        <BodyText>{content('Solve server-free tactical positions locally while keeping academy XP and attempt tracking in sync with the rest of the app.')}</BodyText>
        {academy.dailyPuzzle ? <NoticeBanner message={`${content('Daily puzzle')}: ${content(academy.dailyPuzzle.title)}`} tone="info" /> : null}
      </PremiumCard>

      {notice ? <NoticeBanner message={notice.message} tone={notice.tone} /> : null}

      {selectedChallenge ? <BoardChallengeCard challenge={selectedChallenge} content={content} onSolved={handleSolved} /> : null}

      <PremiumCard soft>
        <Text style={styles.title}>{content('More puzzles')}</Text>
        <View style={styles.list}>
          {puzzles.slice(0, 24).map((challenge) => (
            <PremiumButton key={challenge.id} onPress={() => setSelectedId(challenge.id)} secondary title={content(challenge.title)} />
          ))}
        </View>
      </PremiumCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  list: {
    gap: spacing.sm,
  },
});
