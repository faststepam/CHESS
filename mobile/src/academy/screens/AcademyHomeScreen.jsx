import React from 'react';
import { StyleSheet, View } from 'react-native';
import { PageTopBar } from '../../components/PageTopBar.jsx';
import { BodyText, Kicker, PremiumButton, PremiumCard, ScreenShell } from '../../components/PremiumUI.jsx';
import { spacing } from '../../constants/theme.js';
import { useAcademy } from '../../context/AcademyContext.js';
import { useI18n } from '../../context/I18nContext.js';

export function AcademyHomeScreen({ navigation }) {
  const academy = useAcademy();
  const { content, t } = useI18n();
  const continueLesson = academy.lessons.find((lesson) => lesson.id === academy.continueLessonId) || academy.lessons[0] || null;
  const hasStartedAcademy = academy.progress.completedLessons.length > 0 || Boolean(academy.progress.lastLessonId);

  return (
    <ScreenShell>
      <PageTopBar
        actions={[
          { key: 'tables', label: t('common.tables'), onPress: () => navigation.navigate('LobbyTab') },
          { key: 'profile', label: t('common.profile'), onPress: () => navigation.navigate('ProfileTab') },
        ]}
      />
      <PremiumCard>
        <Kicker>{content('Learning Room')}</Kicker>
        <BodyText>
          {`${academy.completedLessonCount}/${academy.lessons.length} ${content('lessons complete')} • ${content('Level')} ${academy.levelDetails.level} • ${academy.academyProgressPercent}% ${content('complete')}`}
        </BodyText>
        <BodyText>{content('One lesson at a time. Finish the current lesson to unlock the next one.')}</BodyText>
        <View style={styles.actionRow}>
          <PremiumButton
            onPress={() => continueLesson && navigation.navigate('AcademyLesson', { lessonId: continueLesson.id })}
            title={content(hasStartedAcademy ? 'Continue learning' : 'Start learning')}
          />
        </View>
      </PremiumCard>

      <PremiumCard soft>
        <Kicker>{content('Extra practice')}</Kicker>
        <BodyText>{content('Play a full game against the bot any time you want extra repetition.')}</BodyText>
        <View style={styles.actionRow}>
          <PremiumButton onPress={() => navigation.navigate('AcademyPractice')} secondary title={content('Play the bot')} />
        </View>
      </PremiumCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  actionRow: {
    gap: spacing.sm,
  },
});
