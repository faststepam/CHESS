import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '../constants/theme.js';
import { PieceGlyph } from './ChessBoard.jsx';

export function CapturedPiecesRow({ label, pieces }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {pieces.length ? (
          pieces.map((piece, index) => <PieceGlyph key={`${piece.color}-${piece.type}-${index}`} piece={piece} size={20} />)
        ) : (
          <Text style={styles.empty}>-</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  label: {
    color: colors.textMuted,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.4,
  },
  row: {
    minHeight: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  empty: {
    color: colors.textMuted,
    fontSize: 14,
  },
});
