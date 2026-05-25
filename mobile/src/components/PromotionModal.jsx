import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/theme.js';
import { CenterModal } from './PremiumUI.jsx';

const OPTIONS = [
  { key: 'q', label: 'Queen', symbol: '♛' },
  { key: 'r', label: 'Rook', symbol: '♜' },
  { key: 'b', label: 'Bishop', symbol: '♝' },
  { key: 'n', label: 'Knight', symbol: '♞' },
];

export function PromotionModal({ visible, onSelect, onClose, t }) {
  return (
    <CenterModal onClose={onClose} title={t('game.promotePawn')} visible={visible}>
      <View style={styles.options}>
        {OPTIONS.map((option) => (
          <Pressable key={option.key} onPress={() => onSelect(option.key)} style={({ pressed }) => [styles.option, pressed ? styles.optionPressed : null]}>
            <Text style={styles.symbol}>{option.symbol}</Text>
            <Text style={styles.label}>{t(`game.${option.label.toLowerCase()}`)}</Text>
          </Pressable>
        ))}
      </View>
    </CenterModal>
  );
}

const styles = StyleSheet.create({
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  option: {
    flex: 1,
    minWidth: '47%',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: spacing.md,
  },
  optionPressed: {
    opacity: 0.82,
  },
  symbol: {
    color: colors.text,
    fontSize: 34,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
});
