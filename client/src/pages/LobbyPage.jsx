import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useUiSound } from '../lib/uiSound.js';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import NoticeDialog from '../components/NoticeDialog.jsx';
import { useI18n } from '../context/I18nContext.jsx';

const cardVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: (index) => ({
    opacity: 1,
    y: 0,
    transition: { delay: index * 0.06, duration: 0.28, ease: 'easeOut' }
  })
};

const PRICE_OPTIONS = ['50', '100', '250', '500', '1000'];
const PRICE_SELECT_OPTIONS = PRICE_OPTIONS.map((price) => ({ value: price, label: price }));

export default function LobbyPage() {
  const navigate = useNavigate();
  const { createTable, listTables, joinTable, logout, user } = useAuth();
  const { playAlert, playClick, playHover, playSuccess } = useUiSound();
  const { t, content } = useI18n();
  const statusSelectOptions = [
    { value: 'all', label: t('lobby.allStatuses') },
    { value: 'waiting', label: t('lobby.waiting') },
    { value: 'ready', label: t('lobby.ready') },
    { value: 'in_progress', label: t('lobby.inProgress') },
    { value: 'finished', label: t('lobby.finished') }
  ];
  const [filters, setFilters] = useState({ tableId: '', minPrice: '50', status: 'all' });
  const [createForm, setCreateForm] = useState({ price: '50', usePassword: false, password: '', hostColor: 'w' });
  const [joinState, setJoinState] = useState({ tableId: '', password: '' });
  const [passwordPromptOpen, setPasswordPromptOpen] = useState(false);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [createErrors, setCreateErrors] = useState({});
  const [joinErrors, setJoinErrors] = useState({});
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [notice, setNotice] = useState(null);
  const createTableRef = useRef(createTable);
  const listTablesRef = useRef(listTables);
  const joinTableRef = useRef(joinTable);

  useEffect(() => {
    createTableRef.current = createTable;
    listTablesRef.current = listTables;
    joinTableRef.current = joinTable;
  }, [createTable, joinTable, listTables]);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  function localizeLobbyErrorMessage(message) {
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

  function getStatusLabel(status) {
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

  function getVisibilityLabel(visibility) {
    if (visibility === 'password') {
      return t('dashboard.privateTable');
    }

    if (visibility === 'public') {
      return t('dashboard.openTable');
    }

    return visibility;
  }

  function validateCreateForm() {
    const nextErrors = {};
    const price = Number(createForm.price);

    if (!Number.isInteger(price) || price < 50) {
      nextErrors.price = t('dashboard.minimumPriceError');
    }

    if ((user?.coins ?? 0) < price) {
      nextErrors.price = t('dashboard.insufficientCoins');
    }

    if (createForm.usePassword && createForm.password.trim().length < 4) {
      nextErrors.password = t('dashboard.passwordMinFour');
    }

    setCreateErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleCreateSubmit(event) {
    event.preventDefault();

    if (!validateCreateForm()) {
      return;
    }

    setCreating(true);
    setCreateErrors({});
    setJoinErrors({});
    setNotice(null);

    try {
      const data = await createTableRef.current({
        price: Number(createForm.price),
        visibility: createForm.usePassword ? 'password' : 'public',
        password: createForm.usePassword ? createForm.password : undefined,
        hostColor: createForm.hostColor
      });

      setCreateForm({ price: '50', usePassword: false, password: '', hostColor: 'w' });
      playSuccess();
      navigate(`/game/${data.table.id}`);
    } catch (requestError) {
      const fieldErrors = Object.fromEntries(
        (requestError.fields || []).map((item) => [item.field, item.message])
      );

      setCreateErrors({ ...fieldErrors });
      setNotice({ tone: 'error', message: localizeLobbyErrorMessage(requestError.message) });
      playAlert();
    } finally {
      setCreating(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadTables({ silent = false } = {}) {
      setError('');

      if (!silent) {
        setRefreshing(true);
      }

      try {
        const data = await listTablesRef.current({
          tableId: filters.tableId.trim() || undefined,
          minPrice: filters.minPrice || undefined,
          status: filters.status
        });

        if (!cancelled) {
          setTables(data.tables);
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(localizeLobbyErrorMessage(requestError.message));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);

          if (!silent) {
            setRefreshing(false);
          }
        }
      }
    }

    loadTables();
    const intervalId = window.setInterval(() => {
      loadTables({ silent: true });
    }, 4000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [filters]);

  async function joinSelectedTable() {
    if (!joinState.tableId.trim()) {
      setJoinErrors({ tableId: t('dashboard.tableIdRequired') });
      return;
    }

    if (!/^\d{6}$/.test(joinState.tableId.trim())) {
      setJoinErrors({ tableId: t('dashboard.tableIdFormat') });
      return;
    }

    setJoining(true);
    setCreateErrors({});
    setJoinErrors({});
    setNotice(null);

    try {
      const data = await joinTableRef.current({
        tableId: joinState.tableId.trim(),
        password: joinState.password || undefined
      });

      setPasswordPromptOpen(false);
      setJoinState({ tableId: '', password: '' });
      playSuccess();
      const refreshed = await listTablesRef.current({
        tableId: filters.tableId.trim() || undefined,
        minPrice: filters.minPrice || undefined,
        status: filters.status
      });
      setTables(refreshed.tables);
      navigate(`/game/${data.table.id}`);
    } catch (requestError) {
      const fieldErrors = Object.fromEntries(
        (requestError.fields || []).map((item) => [item.field, item.message])
      );

      setJoinErrors({ ...fieldErrors });
      setNotice({ tone: 'error', message: localizeLobbyErrorMessage(requestError.message) });
      playAlert();
    } finally {
      setJoining(false);
    }
  }

  async function handleTableJoin(table) {
    if (table.visibility === 'password') {
      setJoinState({ tableId: table.id, password: '' });
      setJoinErrors({});
      setPasswordPromptOpen(true);
      playClick();
      return;
    }

    setJoining(true);
    setCreateErrors({});
    setJoinErrors({});
    setNotice(null);

    try {
      const data = await joinTableRef.current({ tableId: table.id });
      playSuccess();
      navigate(`/game/${data.table.id}`);
    } catch (requestError) {
      const fieldErrors = Object.fromEntries(
        (requestError.fields || []).map((item) => [item.field, item.message])
      );

      setJoinState({ tableId: table.id, password: '' });
      setJoinErrors({ ...fieldErrors });
      setNotice({ tone: 'error', message: localizeLobbyErrorMessage(requestError.message) });
      playAlert();
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="page-shell px-4 py-10 sm:px-6">
      <NoticeDialog
        message={notice?.message || error}
        onClose={() => {
          setNotice(null);
          setError('');
        }}
        open={Boolean(notice?.message || error)}
        tone={notice?.tone || 'error'}
      />
      {passwordPromptOpen ? (
        <div className="fixed inset-0 z-[55] flex items-center justify-center px-4">
          <button
            aria-label={t('common.close')}
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => {
              setPasswordPromptOpen(false);
              setJoinErrors({});
              setJoinState({ tableId: '', password: '' });
            }}
            type="button"
          />
          <motion.div
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="premium-panel relative z-10 w-full max-w-md p-6"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
          >
            <p className="premium-kicker">{t('dashboard.privateTable')}</p>
            <h2 className="premium-heading mt-2 text-2xl font-bold">{t('dashboard.joinTable')}</h2>
            <p className="mt-3 text-sm text-slate-300">{t('dashboard.joinTableText')}</p>

            <div className="mt-5 space-y-4">
              <FilterField error={joinErrors.tableId} label={t('dashboard.tableId')}>
                <input className="premium-input" disabled value={joinState.tableId} />
              </FilterField>

              <FilterField error={joinErrors.password} label={t('common.password')}>
                <input
                  autoFocus
                  className="premium-input"
                  onChange={(event) =>
                    setJoinState((current) => ({ ...current, password: event.target.value }))
                  }
                  type="password"
                  value={joinState.password}
                />
              </FilterField>

              <div className="flex gap-3">
                <button
                  className="premium-button-secondary flex-1"
                  onClick={() => {
                    setPasswordPromptOpen(false);
                    setJoinErrors({});
                    setJoinState({ tableId: '', password: '' });
                  }}
                  type="button"
                >
                  {t('common.close')}
                </button>
                <button
                  className="premium-button flex-1 disabled:cursor-not-allowed disabled:opacity-70"
                  disabled={joining}
                  onClick={joinSelectedTable}
                  type="button"
                >
                  {joining ? t('dashboard.joiningTable') : t('dashboard.joinTable')}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative mx-auto max-w-7xl"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <p className="premium-kicker">{t('dashboard.salon')}</p>
            <p className="mt-2 text-sm text-slate-300">{user?.username} • {user?.email}</p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <Link
              className="premium-button-secondary"
              onClick={playClick}
              onMouseEnter={playHover}
              to="/profile"
            >
              {t('common.profile')}
            </Link>
            <Link
              className="premium-button-secondary"
              onClick={playClick}
              onMouseEnter={playHover}
              to="/academy"
            >
              {content('Chess Academy')}
            </Link>
            <button
              className="premium-button-secondary"
              onClick={handleLogout}
              onMouseEnter={playHover}
              type="button"
            >
              {t('common.logout')}
            </button>
            <LanguageSwitcher />
          </div>
        </div>
        <div className="space-y-6">
          <section className="premium-panel p-6">
            <p className="premium-kicker">{t('dashboard.createTable')}</p>
            <h2 className="premium-heading mt-2 text-2xl font-bold">{t('dashboard.hostPaidTable')}</h2>
            <p className="mt-3 text-sm text-slate-300">{t('dashboard.createTableText')}</p>

            <form className="mt-6 space-y-4" onSubmit={handleCreateSubmit}>
              <FilterField error={createErrors.price} label={t('common.price')}>
                <CustomSelect
                  onChange={(value) => setCreateForm((current) => ({ ...current, price: value }))}
                  options={PRICE_SELECT_OPTIONS}
                  value={createForm.price}
                />
              </FilterField>

              <FilterField error={createErrors.visibility} label={t('dashboard.accessMode')}>
                <div className="choice-grid">
                  <button
                    className={`choice-card ${!createForm.usePassword ? 'choice-card-active' : ''}`}
                    onClick={() =>
                      setCreateForm((current) => ({ ...current, usePassword: false, password: '' }))
                    }
                    type="button"
                  >
                    <p className="text-sm font-semibold text-white">{t('dashboard.openTable')}</p>
                  </button>
                  <button
                    className={`choice-card ${createForm.usePassword ? 'choice-card-active' : ''}`}
                    onClick={() => setCreateForm((current) => ({ ...current, usePassword: true }))}
                    type="button"
                  >
                    <p className="text-sm font-semibold text-white">{t('dashboard.privateTable')}</p>
                    <p className="mt-2 text-xs leading-6 text-slate-400">{t('dashboard.addPassword')}</p>
                  </button>
                </div>
              </FilterField>

              <FilterField label={t('dashboard.chooseColor')}>
                <div className="choice-grid">
                  {[
                    ['w', t('game.white')],
                    ['b', t('game.black')]
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      className={`choice-card ${createForm.hostColor === value ? 'choice-card-active' : ''}`}
                      onClick={() => setCreateForm((current) => ({ ...current, hostColor: value }))}
                      type="button"
                    >
                      <p className="text-sm font-semibold text-white">{label}</p>
                    </button>
                  ))}
                </div>
              </FilterField>

              {createForm.usePassword ? (
                <FilterField error={createErrors.password} label={t('dashboard.tablePassword')}>
                  <input
                    className="premium-input"
                    onChange={(event) =>
                      setCreateForm((current) => ({ ...current, password: event.target.value }))
                    }
                    type="password"
                    value={createForm.password}
                  />
                </FilterField>
              ) : null}

              <button
                className="premium-button w-full rounded-2xl disabled:cursor-not-allowed disabled:opacity-70"
                disabled={creating}
                onMouseEnter={playHover}
                type="submit"
              >
                {creating ? t('dashboard.creatingTable') : t('dashboard.createTable')}
              </button>
            </form>
          </section>

          <section className="premium-panel p-6">
            <p className="premium-kicker">{t('common.tables')}</p>
            <h2 className="premium-heading mt-2 text-2xl font-bold">{t('lobby.title')}</h2>

            <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_15rem]">
              <FilterField label={t('lobby.searchTableId')}>
                <input
                  className="premium-input"
                  onChange={(event) =>
                    setFilters((current) => ({ ...current, tableId: event.target.value.replace(/\D/g, '').slice(0, 6) }))
                  }
                  inputMode="numeric"
                  maxLength={6}
                  placeholder={t('lobby.searchTableCode')}
                  value={filters.tableId}
                />
              </FilterField>

              <FilterField label={t('lobby.minimumPrice')}>
                <CustomSelect
                  onChange={(value) => setFilters((current) => ({ ...current, minPrice: value }))}
                  options={PRICE_SELECT_OPTIONS}
                  value={filters.minPrice}
                />
              </FilterField>

              <div className="lg:col-span-2">
                <FilterField label={t('common.status')}>
                  <CustomSelect
                    onChange={(value) => setFilters((current) => ({ ...current, status: value }))}
                    options={statusSelectOptions}
                    value={filters.status}
                  />
                </FilterField>
              </div>
            </div>

            {error ? <p className="mt-4 text-sm text-rose-300">{error}</p> : null}

            {refreshing && !loading ? (
              <p className="mt-4 text-sm text-slate-400">{t('lobby.refreshing')}</p>
            ) : null}

            <div className="mt-6 grid gap-4">
              {loading ? (
                <div className="premium-panel-soft p-8 text-center text-slate-300">
                  <p className="text-sm uppercase tracking-[0.24em] text-slate-500">{t('common.tables')}</p>
                  <p className="mt-3 text-base text-slate-200">{t('lobby.loadingTables')}</p>
                </div>
              ) : tables.length === 0 ? (
                <div className="premium-panel-soft border-dashed p-8 text-center text-slate-400">
                  <p className="text-sm uppercase tracking-[0.24em] text-slate-500">{t('common.tables')}</p>
                  <p className="mt-3 text-base text-slate-200">{t('lobby.noTables')}</p>
                </div>
              ) : (
                tables.map((table, index) => (
                  <motion.article
                    key={table.id}
                    animate="visible"
                    className="premium-panel-soft hover-lift p-5"
                    custom={index}
                    initial="hidden"
                    onMouseEnter={playHover}
                    variants={cardVariants}
                  >
                    <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="rounded-full bg-amber-400/12 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-amber-200">
                            {getStatusLabel(table.status)}
                          </span>
                          <span className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.25em] text-slate-300">
                            {getVisibilityLabel(table.visibility)}
                          </span>
                        </div>
                        <h2 className="mt-4 text-xl font-semibold text-white">{table.id}</h2>
                        <p className="mt-2 text-sm text-slate-400">
                          {t('common.creator')}: <span className="font-medium text-slate-200">{table.host.username}</span>
                        </p>
                      </div>

                      <div className="grid gap-3 text-sm text-slate-300 sm:grid-cols-3 md:min-w-[320px]">
                        <Metric label={t('common.price')} value={`${table.price} ${t('common.coins').toLowerCase()}`} />
                        <Metric label={t('common.players')} value={table.guest ? '2 / 2' : '1 / 2'} />
                        <Metric label={t('common.creator')} value={table.host.username} />
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4">
                      <button
                        className="premium-button rounded-2xl disabled:cursor-not-allowed disabled:opacity-70"
                        disabled={joining || table.status !== 'waiting' || Boolean(table.guest)}
                        onClick={() => handleTableJoin(table)}
                        type="button"
                      >
                        {joining && joinState.tableId === table.id ? t('dashboard.joiningTable') : t('dashboard.joinTable')}
                      </button>
                    </div>
                  </motion.article>
                ))
              )}
            </div>
          </section>
        </div>
      </motion.div>
    </div>
  );
}

function FilterField({ label, error, children }) {
  return (
    <label className="block space-y-2 text-sm text-slate-200">
      <span>{label}</span>
      {children}
      {error ? <span className="text-xs text-rose-300">{error}</span> : null}
    </label>
  );
}

function CustomSelect({ value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const selectedOption = options.find((option) => option.value === value) || options[0];

  useEffect(() => {
    function handlePointerDown(event) {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    window.addEventListener('pointerdown', handlePointerDown);
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        aria-expanded={open}
        className="premium-input flex w-full items-center justify-between gap-3 text-left"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span className="font-medium text-white">{selectedOption?.label}</span>
        <span className={`text-sm text-amber-200 transition ${open ? 'rotate-180' : ''}`}>▾</span>
      </button>

      {open ? (
        <div className="premium-panel-soft absolute left-0 right-0 z-20 mt-2 overflow-hidden border border-[rgba(222,180,106,0.18)] p-2 shadow-[0_22px_44px_rgba(0,0,0,0.36)]">
          <div className="space-y-1">
            {options.map((option) => {
              const isActive = option.value === value;

              return (
                <button
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm transition ${
                    isActive
                      ? 'bg-[linear-gradient(135deg,rgba(211,154,82,0.24),rgba(186,98,42,0.18))] text-white'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                  key={option.value}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  type="button"
                >
                  <span>{option.label}</span>
                  {isActive ? <span className="text-amber-200">•</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric-card px-4 py-3">
      <p className="text-[11px] uppercase tracking-[0.25em] text-slate-500">{label}</p>
      <p className="mt-2 font-semibold text-white">{value}</p>
    </div>
  );
}