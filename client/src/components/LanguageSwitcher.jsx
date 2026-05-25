import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../context/I18nContext.jsx';

export default function LanguageSwitcher({ compact = false }) {
  const { language, languages, setLanguage, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const activeLanguage = languages.find((item) => item.code === language) ?? languages[0];

  useEffect(() => {
    function handlePointerDown(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  function handleSelect(code) {
    setLanguage(code);
    setOpen(false);
  }

  return (
    <div className={`flex items-center gap-2 ${compact ? '' : 'rounded-full border border-white/10 bg-white/5 px-3 py-2'}`}>
      {!compact ? <span className="text-xs uppercase tracking-[0.22em] text-slate-400">{t('common.language')}</span> : null}
      <div className="relative" ref={rootRef}>
        <button
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={t('common.language')}
          className={`inline-flex items-center gap-3 rounded-full border px-4 py-2 text-xs font-semibold text-white outline-none transition duration-200 ${open ? 'border-[rgba(222,180,106,0.42)] bg-[linear-gradient(135deg,rgba(222,180,106,0.2),rgba(255,255,255,0.08))] shadow-[0_12px_28px_rgba(0,0,0,0.28)]' : 'border-white/10 bg-black/20 hover:border-white/20 hover:bg-black/30'} ${compact ? 'min-w-[4.75rem]' : 'min-w-[6.75rem]'}`}
          onClick={() => setOpen((current) => !current)}
          type="button"
        >
          <span className="text-left tracking-[0.18em]">{activeLanguage?.label}</span>
          <span className={`text-[0.65rem] text-slate-300 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
            ▾
          </span>
        </button>

        {open ? (
          <div className="absolute right-0 top-[calc(100%+0.65rem)] z-30 min-w-full overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(180deg,rgba(23,29,44,0.96),rgba(10,14,24,0.96))] p-2 shadow-[0_22px_50px_rgba(0,0,0,0.4)] backdrop-blur-xl">
            <div aria-label={t('common.language')} className="space-y-1" role="listbox">
              {languages.map((item) => {
                const selected = item.code === language;

                return (
                  <button
                    aria-selected={selected}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${selected ? 'bg-[linear-gradient(135deg,rgba(222,180,106,0.24),rgba(246,173,85,0.12))] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]' : 'text-slate-300 hover:bg-white/6 hover:text-white'}`}
                    key={item.code}
                    onClick={() => handleSelect(item.code)}
                    role="option"
                    type="button"
                  >
                    <span className="tracking-[0.18em]">{item.label}</span>
                    <span className={`text-[0.7rem] text-amber-200 transition-opacity ${selected ? 'opacity-100' : 'opacity-0'}`}>
                      ●
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}