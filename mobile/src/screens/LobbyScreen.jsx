import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { PageTopBar } from '../components/PageTopBar.jsx';
import { BodyText, Heading, InputField, Kicker, NoticeBanner, PremiumButton, PremiumCard, ScreenShell, StatPill } from '../components/PremiumUI.jsx';
import { colors, radii, spacing } from '../constants/theme.js';
import { useAuth } from '../context/AuthContext.js';
import { useI18n } from '../context/I18nContext.js';
import { useUiSound } from '../hooks/useUiSound.js';

function localizeLobbyErrorMessage(message, t) {
  if (message === 'You do not have enough coins to create this table.') {
    return t('dashboard.insufficientCoins');
  }

  if (message === 'Finish or leave your current active table before joining another one.') {
    return t('dashboard.activeTableConflict');
  }

  if (message === 'Finish or leave your current active table before creating another one.') {
    return t('dashboard.createActiveTableConflict');
  }

  if (message === 'You cannot join your own table.') {
    return t('dashboard.cannotJoinOwnTable');
  }

  if (message === 'This table is no longer available.') {
    return t('dashboard.tableUnavailable');
  }

  if (message === 'Invalid table password.') {
    return t('dashboard.invalidTablePassword');
  }

  if (message === 'The host no longer has enough coins for this table.') {
    return t('dashboard.hostInsufficientCoins');
  }

  if (message === 'You do not have enough coins to join this table.') {
    return t('dashboard.joinInsufficientCoins');
  }

  if (message === 'Table not found.') {
    return t('game.tableNotFound');
  }

  return message;
}

function getStatusLabel(status, t) {
  if (status === 'waiting') {
    return t('lobby.waiting');
  }

  if (status === 'ready') {
    return t('lobby.ready');
  }

  if (status === 'in_progress') {
    return t('lobby.inProgress');
  }

  if (status === 'finished') {
    return t('lobby.finished');
  }

  return status;
}

export function LobbyScreen({ navigation }) {
  const { createTable, joinTable, listTables, logout, user } = useAuth();
  const { t, content } = useI18n();
  const { playAlert, playClick, playSuccess } = useUiSound();
  const [tables, setTables] = useState([]);
  const [filters, setFilters] = useState({ tableId: '', minPrice: '50', status: 'all' });
  const statusOptions = [
    { value: 'all', label: t('lobby.allStatuses') },
    { value: 'waiting', label: t('lobby.waiting') },
    { value: 'ready', label: t('lobby.ready') },
    { value: 'in_progress', label: t('lobby.inProgress') },
    { value: 'finished', label: t('lobby.finished') },
  ];
  const [createForm, setCreateForm] = useState({ price: '50', usePassword: false, password: '', hostColor: 'w' });
  const [joinForm, setJoinForm] = useState({ tableId: '', password: '' });
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const listTablesRef = useRef(listTables);

  useEffect(() => {
    listTablesRef.current = listTables;
  }, [listTables]);

  async function loadTables(silent = false) {
    if (!silent) {
      setRefreshing(true);
    }

    try {
      const data = await listTablesRef.current({
        tableId: filters.tableId.trim() || undefined,
        minPrice: filters.minPrice || undefined,
        status: filters.status,
      });
      setTables(data.tables || []);
    } catch (error) {
      setNotice({ tone: 'error', message: localizeLobbyErrorMessage(error.message, t) });
      playAlert();
    } finally {
      setLoading(false);
      if (!silent) {
        setRefreshing(false);
      }
    }
  }

  useEffect(() => {
    let cancelled = false;

    loadTables();

    const intervalId = setInterval(() => {
      if (!cancelled) {
        loadTables(true);
      }
    }, 4000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [filters.status, filters.minPrice, filters.tableId]);

  async function handleCreateTable() {
    const price = Number(createForm.price);

    if (!Number.isInteger(price) || price < 50) {
      setNotice({ tone: 'error', message: t('dashboard.minimumPriceError') });
      return;
    }

    if ((user?.coins || 0) < price) {
      setNotice({ tone: 'error', message: t('dashboard.insufficientCoins') });
      return;
    }

    if (createForm.usePassword && createForm.password.trim().length < 4) {
      setNotice({ tone: 'error', message: t('dashboard.passwordMinFour') });
      return;
    }

    setCreating(true);

    try {
      const data = await createTable({
        price,
        visibility: createForm.usePassword ? 'password' : 'public',
        password: createForm.usePassword ? createForm.password : undefined,
        hostColor: createForm.hostColor,
      });
      playSuccess();
      navigation.navigate('Game', { tableId: data.table.id });
    } catch (error) {
      setNotice({ tone: 'error', message: localizeLobbyErrorMessage(error.message, t) });
      playAlert();
    } finally {
      setCreating(false);
    }
  }

  async function submitJoin(tableId, password) {
    setJoining(true);

    try {
      const data = await joinTable({ tableId, password: password || undefined });
      playSuccess();
      navigation.navigate('Game', { tableId: data.table.id });
    } catch (error) {
      setNotice({ tone: 'error', message: localizeLobbyErrorMessage(error.message, t) });
      playAlert();
    } finally {
      setJoining(false);
    }
  }

  async function handleJoinTable(table) {
    if (table.visibility === 'password') {
      Alert.prompt?.(
        t('dashboard.tablePassword'),
        t('dashboard.optionalUnlessLocked'),
        [
          { text: t('common.close'), style: 'cancel' },
          { text: t('dashboard.joinTable'), onPress: (password) => submitJoin(table.id, password) },
        ],
        'secure-text'
      );

      if (!Alert.prompt) {
        setJoinForm({ tableId: table.id, password: '' });
        setNotice({ tone: 'info', message: t('dashboard.invalidTablePassword') + ' ' + t('dashboard.optionalUnlessLocked') });
      }
      return;
    }

    submitJoin(table.id);
  }

  return (
    <ScreenShell>
      <PageTopBar
        actions={[
          { key: 'profile', label: t('common.profile'), onPress: () => navigation.navigate('ProfileTab') },
          { key: 'academy', label: content('Chess Academy'), onPress: () => navigation.navigate('AcademyTab') },
          { key: 'logout', label: t('common.logout'), onPress: logout },
        ]}
      />
      <PremiumCard>
        <Kicker>{t('lobby.title')}</Kicker>
        <Heading>{t('lobby.heading')}</Heading>
        <BodyText>{t('lobby.subtitle')}</BodyText>
        <View style={styles.heroStats}>
          <StatPill label={t('common.coins')} value={user?.coins || 0} />
          <StatPill label={t('common.rating')} value={user?.rating || 0} />
          <StatPill label={t('common.level')} value={user?.level || 1} />
        </View>
      </PremiumCard>

      <NoticeBanner message={notice?.message} tone={notice?.tone || 'info'} />

      <PremiumCard soft>
        <Text style={styles.sectionTitle}>{t('dashboard.createTable')}</Text>
        <BodyText>{t('dashboard.createTableText')}</BodyText>
        <InputField keyboardType="numeric" label={t('common.price')} onChangeText={(price) => setCreateForm((current) => ({ ...current, price }))} value={createForm.price} />
        <Text style={styles.fieldLabel}>{t('dashboard.accessMode')}</Text>
        <View style={styles.choiceGrid}>
          <Pressable
            onPress={() => setCreateForm((current) => ({ ...current, usePassword: false, password: '' }))}
            style={[styles.choiceCard, !createForm.usePassword && styles.choiceCardActive]}
          >
            <Text style={styles.choiceLabel}>{t('dashboard.openTable')}</Text>
          </Pressable>
          <Pressable
            onPress={() => setCreateForm((current) => ({ ...current, usePassword: true }))}
            style={[styles.choiceCard, createForm.usePassword && styles.choiceCardActive]}
          >
            <Text style={styles.choiceLabel}>{t('dashboard.privateTable')}</Text>
            <Text style={styles.choiceHint}>{t('dashboard.addPassword')}</Text>
          </Pressable>
        </View>
        <Text style={styles.fieldLabel}>{t('dashboard.chooseColor')}</Text>
        <View style={styles.choiceGrid}>
          <Pressable
            onPress={() => setCreateForm((current) => ({ ...current, hostColor: 'w' }))}
            style={[styles.choiceCard, createForm.hostColor === 'w' && styles.choiceCardActive]}
          >
            <Text style={styles.choiceLabel}>{t('game.white')}</Text>
          </Pressable>
          <Pressable
            onPress={() => setCreateForm((current) => ({ ...current, hostColor: 'b' }))}
            style={[styles.choiceCard, createForm.hostColor === 'b' && styles.choiceCardActive]}
          >
            <Text style={styles.choiceLabel}>{t('game.black')}</Text>
          </Pressable>
        </View>
        {createForm.usePassword ? (
          <InputField label={t('dashboard.tablePassword')} onChangeText={(password) => setCreateForm((current) => ({ ...current, password }))} secureTextEntry value={createForm.password} />
        ) : null}
        <PremiumButton onPress={handleCreateTable} title={creating ? t('dashboard.creatingTable') : t('dashboard.createTable')} />
      </PremiumCard>

      <PremiumCard soft>
        <Text style={styles.sectionTitle}>{t('dashboard.joinTable')}</Text>
        <InputField label={t('dashboard.tableId')} onChangeText={(tableId) => setJoinForm((current) => ({ ...current, tableId }))} value={joinForm.tableId} />
        <InputField label={t('dashboard.optionalPassword')} onChangeText={(password) => setJoinForm((current) => ({ ...current, password }))} value={joinForm.password} />
        <PremiumButton
          onPress={() => submitJoin(joinForm.tableId.trim(), joinForm.password)}
          title={joining ? t('dashboard.joiningTable') : t('dashboard.joinTable')}
        />
      </PremiumCard>

      <PremiumCard>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>{t('lobby.liveSnapshot')}</Text>
          <PremiumButton onPress={() => loadTables()} secondary style={styles.smallButton} textStyle={styles.smallButtonLabel} title={refreshing ? t('lobby.refreshing') : t('common.refresh')} />
        </View>
        <View style={styles.filterRow}>
          <InputField label={t('lobby.searchTableId')} onChangeText={(tableId) => setFilters((current) => ({ ...current, tableId }))} value={filters.tableId} />
          <InputField keyboardType="numeric" label={t('lobby.minimumPrice')} onChangeText={(minPrice) => setFilters((current) => ({ ...current, minPrice }))} value={filters.minPrice} />
        </View>
        <Text style={styles.fieldLabel}>{t('common.status')}</Text>
        <View style={styles.statusGrid}>
          {statusOptions.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => setFilters((current) => ({ ...current, status: option.value }))}
              style={[styles.statusButton, filters.status === option.value && styles.statusButtonActive]}
            >
              <Text style={[styles.statusLabel, filters.status === option.value && styles.statusLabelActive]}>{option.label}</Text>
            </Pressable>
          ))}
        </View>
        {loading ? <BodyText>{t('lobby.loadingTables')}</BodyText> : null}
        {!loading && !tables.length ? <BodyText>{t('lobby.noTables')}</BodyText> : null}
        <View style={styles.tableList}>
          {tables.map((table) => (
            <Pressable key={table.id} onPress={() => handleJoinTable(table)} style={({ pressed }) => [styles.tableCard, pressed ? styles.pressed : null]}>
              <View style={styles.rowBetween}>
                <Text style={styles.tableCode}>#{table.id}</Text>
                <Text style={styles.tableStatus}>{getStatusLabel(table.status, t)}</Text>
              </View>
              <View style={styles.tableMetaRow}>
                <Text style={styles.tableMeta}>{t('common.price')}: {table.price}</Text>
                <Text style={styles.tableMeta}>{t('common.players')}: {table.playersCount}/2</Text>
                <Text style={styles.tableMeta}>{table.visibility}</Text>
              </View>
              <Text style={styles.tableHost}>{t('common.host')}: {table.host?.username || '-'}</Text>
            </Pressable>
          ))}
        </View>
      </PremiumCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  heroStats: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  row: {
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  filterRow: {
    gap: spacing.sm,
  },
  tableList: {
    gap: spacing.sm,
  },
  tableCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(255,255,255,0.04)',
    padding: spacing.md,
    gap: spacing.xs,
  },
  tableCode: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  tableStatus: {
    color: colors.gold,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  tableMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  tableMeta: {
    color: colors.textSoft,
  },
  tableHost: {
    color: colors.textMuted,
  },
  smallButton: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
  },
  smallButtonLabel: {
    fontSize: 13,
  },
  pressed: {
    opacity: 0.85,
  },
  choiceGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  choiceCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  choiceCardActive: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(242,211,152,0.12)',
  },
  choiceLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  choiceHint: {
    marginTop: spacing.xs,
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  statusButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  statusButtonActive: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(242,211,152,0.12)',
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  statusLabelActive: {
    color: colors.gold,
  },
});
