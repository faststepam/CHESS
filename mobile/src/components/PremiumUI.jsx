import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, createPanelBackground, radii, shadows, spacing } from '../constants/theme.js';

export function ScreenShell({ children, scroll = true, contentContainerStyle, rightAccessory = null }) {
  const Container = scroll ? ScrollView : View;

  return (
    <LinearGradient colors={[colors.midnight, colors.void]} style={styles.screen}>
      <View style={styles.backgroundGlowTop} />
      <View style={styles.backgroundGlowBottom} />
      {rightAccessory ? <View style={styles.topAccessory}>{rightAccessory}</View> : null}
      <Container
        contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
        showsVerticalScrollIndicator={false}
        style={styles.flex}
      >
        {children}
      </Container>
    </LinearGradient>
  );
}

export function PremiumCard({ children, soft = false, style }) {
  return (
    <LinearGradient colors={createPanelBackground(soft)} style={[styles.card, soft ? styles.cardSoft : null, style]}>
      {children}
    </LinearGradient>
  );
}

export function Kicker({ children, style }) {
  return <Text style={[styles.kicker, style]}>{children}</Text>;
}

export function Heading({ children, style }) {
  return <Text style={[styles.heading, style]}>{children}</Text>;
}

export function BodyText({ children, style }) {
  return <Text style={[styles.bodyText, style]}>{children}</Text>;
}

export function PremiumButton({ title, onPress, secondary = false, disabled = false, style, textStyle }) {
  const buttonStyle = secondary ? styles.secondaryButton : styles.primaryButton;
  const labelStyle = secondary ? styles.secondaryButtonLabel : styles.primaryButtonLabel;

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [buttonStyle, disabled ? styles.buttonDisabled : null, pressed ? styles.buttonPressed : null, style]}
    >
      <Text style={[labelStyle, textStyle]}>{title}</Text>
    </Pressable>
  );
}

export function InputField({ label, error, hint, ...props }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={[styles.input, error ? styles.inputError : null]}
        {...props}
      />
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function StatPill({ label, value, style }) {
  return (
    <View style={[styles.statPill, style]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

export function NoticeBanner({ tone = 'info', message }) {
  if (!message) {
    return null;
  }

  return (
    <View style={[styles.notice, tone === 'error' ? styles.noticeError : tone === 'success' ? styles.noticeSuccess : styles.noticeInfo]}>
      <Text style={styles.noticeText}>{message}</Text>
    </View>
  );
}

export function LoadingState({ label }) {
  return (
    <View style={styles.loadingState}>
      <ActivityIndicator color={colors.gold} size="large" />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  );
}

export function CenterModal({ visible, title, children, onClose }) {
  return (
    <Modal animationType="fade" onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.modalBackdrop}>
        <PremiumCard style={styles.modalCard}>
          {title ? <Text style={styles.modalTitle}>{title}</Text> : null}
          {children}
        </PremiumCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1 },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: 72,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  topAccessory: {
    position: 'absolute',
    top: 18,
    right: 18,
    zIndex: 5,
  },
  backgroundGlowTop: {
    position: 'absolute',
    top: -40,
    left: -40,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: 'rgba(242,211,152,0.08)',
  },
  backgroundGlowBottom: {
    position: 'absolute',
    right: -40,
    bottom: -20,
    width: 240,
    height: 240,
    borderRadius: 999,
    backgroundColor: 'rgba(130,164,214,0.08)',
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lg,
    ...shadows.soft,
    gap: spacing.sm,
  },
  cardSoft: {
    borderColor: 'rgba(255,255,255,0.08)',
  },
  kicker: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  heading: {
    color: colors.text,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '800',
  },
  bodyText: {
    color: colors.textSoft,
    fontSize: 15,
    lineHeight: 24,
  },
  primaryButton: {
    minHeight: 54,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ember,
  },
  primaryButtonLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 54,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  secondaryButtonLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonPressed: {
    transform: [{ scale: 0.98 }],
  },
  fieldWrap: {
    gap: spacing.xs,
  },
  fieldLabel: {
    color: colors.textSoft,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(2,6,23,0.55)',
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 16,
  },
  inputError: {
    borderColor: 'rgba(255,122,122,0.55)',
  },
  fieldHint: {
    color: colors.textMuted,
    fontSize: 12,
  },
  fieldError: {
    color: colors.rose,
    fontSize: 12,
  },
  statPill: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 4,
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  statValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  notice: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  noticeInfo: {
    borderColor: 'rgba(130,164,214,0.35)',
    backgroundColor: 'rgba(130,164,214,0.12)',
  },
  noticeError: {
    borderColor: 'rgba(255,122,122,0.35)',
    backgroundColor: 'rgba(255,122,122,0.12)',
  },
  noticeSuccess: {
    borderColor: 'rgba(57,195,138,0.35)',
    backgroundColor: 'rgba(57,195,138,0.12)',
  },
  noticeText: {
    color: colors.text,
    lineHeight: 22,
  },
  loadingState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: spacing.md,
  },
  loadingText: {
    color: colors.textSoft,
    fontSize: 15,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: spacing.sm,
  },
});
