import { motion } from 'framer-motion';
import { Link, NavLink } from 'react-router-dom';
import LanguageSwitcher from '../../components/LanguageSwitcher.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useUiSound } from '../../lib/uiSound.js';

const NAV_ITEMS = [
  { to: '/lobby', label: 'Tables' },
  { to: '/academy', label: 'Academy Home' }
];

function getNavClassName(isActive) {
  if (isActive) {
    return 'pill-button pill-button-active';
  }

  return 'pill-button';
}

export default function AcademyShell({
  kicker = 'Chess Academy',
  title,
  subtitle,
  meta = [],
  actions = null,
  heroActions = null,
  compactHero = false,
  hideHero = false,
  compactShell = false,
  subtitleClassName = '',
  shellClassName = '',
  children
}) {
  const { playClick, playHover } = useUiSound();
  const { content } = useI18n();
  const heroSectionClassName = compactHero ? 'premium-panel relative overflow-hidden p-4 sm:p-5' : 'premium-panel relative overflow-hidden p-6 sm:p-8';
  const heroTitleClassName = compactHero
    ? 'premium-heading mt-2 text-2xl font-bold sm:text-3xl'
    : 'premium-heading mt-3 text-4xl font-bold sm:text-5xl';
  const heroSubtitleBaseClassName = compactHero
    ? `${title ? 'mt-3' : 'mt-2'} w-full max-w-none text-sm leading-7 text-slate-300 sm:text-base`
    : `${title ? 'mt-4' : 'mt-3'} w-full max-w-none text-base leading-8 text-slate-300 sm:text-lg`;
  const heroMetaClassName = compactHero ? 'mt-4 flex flex-wrap gap-2 text-sm text-slate-200' : 'mt-5 flex flex-wrap gap-2 text-sm text-slate-200';
  const heroActionsClassName = compactHero ? 'mt-4 flex flex-wrap justify-center gap-3 sm:justify-start' : 'mt-6 flex flex-wrap justify-center gap-3 sm:justify-start';
  const contentWrapperClassName = hideHero ? 'mt-4' : compactHero ? 'mt-5' : 'mt-8';

  const rootShellClassName = compactShell
    ? `page-shell px-4 py-4 sm:px-5 sm:py-5 ${shellClassName}`
    : `page-shell px-6 py-10 ${shellClassName}`;

  return (
    <div className={rootShellClassName.trim()}>
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="relative mx-auto max-w-7xl"
        initial={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      >
        <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="pill-row">
              {NAV_ITEMS.map((item) => {
                const isLobbyLink = item.to === '/lobby';

                if (isLobbyLink) {
                  return (
                    <Link
                      key={item.to}
                      className="pill-button"
                      onClick={playClick}
                      onMouseEnter={playHover}
                      to={item.to}
                    >
                        {content(item.label)}
                    </Link>
                  );
                }

                return (
                  <NavLink
                    key={item.to}
                    className={({ isActive }) => getNavClassName(isActive)}
                    onClick={playClick}
                    onMouseEnter={playHover}
                    to={item.to}
                  >
                    {content(item.label)}
                  </NavLink>
                );
              })}
            </div>

            {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
          </div>

          <LanguageSwitcher />
        </div>

        {hideHero ? null : (
          <section className={heroSectionClassName}>
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(222,180,106,0.12),transparent_32%),linear-gradient(135deg,rgba(255,255,255,0.04),transparent_42%)]" />
            <div className="relative">
              <div className="w-full max-w-none">
                <p className="premium-kicker">{content(kicker)}</p>
                {title ? <h1 className={heroTitleClassName}>{content(title)}</h1> : null}
                <p className={`${heroSubtitleBaseClassName} ${subtitleClassName}`.trim()}>
                  {content(subtitle)}
                </p>

                {meta.length ? (
                  <div className={heroMetaClassName}>
                    {meta.map((entry) => (
                      <span
                        key={entry}
                        className="rounded-full border border-white/10 bg-white/5 px-3 py-2"
                      >
                        {content(entry)}
                      </span>
                    ))}
                  </div>
                ) : null}

                {heroActions ? <div className={heroActionsClassName}>{heroActions}</div> : null}
              </div>
            </div>
          </section>
        )}

        <div className={contentWrapperClassName}>{children}</div>
      </motion.div>
    </div>
  );
}