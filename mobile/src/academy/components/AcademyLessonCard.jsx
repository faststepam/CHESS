import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../../constants/theme.js';
import { PremiumCard } from '../../components/PremiumUI.jsx';

export function AcademyLessonCard({ lesson, progress, locked = false, onPress, content }) {
  return (
    <Pressable disabled={locked} onPress={onPress} style={({ pressed }) => [pressed && !locked ? styles.pressed : null]}>
      <PremiumCard soft style={[styles.card, locked ? styles.lockedCard : null]}>
        <View style={styles.topRow}>
          <Text style={styles.chapter}>{content(lesson.chapterLabel || lesson.chapterTitle || 'Lesson')}</Text>
          <Text style={[styles.badge, locked ? styles.badgeLocked : styles.badgeOpen]}>
            {locked ? content('Locked') : progress?.completed ? content('Completed') : content('Open')}
          </Text>
        </View>
        <Text style={styles.title}>{content(lesson.title)}</Text>
        <Text numberOfLines={3} style={styles.summary}>{content(lesson.summary)}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>{content('XP')} {lesson.xpReward || 0}</Text>
          <Text style={styles.meta}>{content('Steps')} {lesson.steps?.length || 0}</Text>
        </View>
      </PremiumCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
  },
  lockedCard: {
    opacity: 0.66,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  chapter: {
    color: colors.gold,
    fontSize: 12,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    flex: 1,
  },
  badge: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    fontSize: 11,
    overflow: 'hidden',
  },
  badgeOpen: {
    color: colors.emerald,
    backgroundColor: 'rgba(57,195,138,0.14)',
  },
  badgeLocked: {
    color: colors.textMuted,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  summary: {
    color: colors.textSoft,
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  meta: {
    color: colors.textMuted,
    fontSize: 12,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.88,
  },
});
