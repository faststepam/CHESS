import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/theme.js';
import { useI18n } from '../context/I18nContext.js';

export function LanguageSwitcher() {
  const { language, languages, setLanguage } = useI18n();

  return (
    <View style={styles.wrap}>
      {languages.map((item) => {
        const active = item.code === language;
        return (
          <Pressable
            key={item.code}
            onPress={() => setLanguage(item.code)}
            style={({ pressed }) => [styles.item, active ? styles.itemActive : null, pressed ? styles.itemPressed : null]}
          >
            <Text style={[styles.label, active ? styles.labelActive : null]}>{item.code.toUpperCase()}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(8,12,18,0.82)',
    overflow: 'hidden',
  },
  item: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
  },
  itemActive: {
    backgroundColor: 'rgba(242,211,152,0.18)',
  },
  itemPressed: {
    opacity: 0.86,
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  labelActive: {
    color: colors.gold,
  },
});
