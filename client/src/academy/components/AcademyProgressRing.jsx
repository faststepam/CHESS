import { useI18n } from '../../context/I18nContext.jsx';

export default function AcademyProgressRing({ value, label, subLabel, size = 128 }) {
  const { content } = useI18n();
  const safeValue = Math.max(0, Math.min(100, Math.round(value)));
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (safeValue / 100) * circumference;

  return (
    <div className="flex items-center gap-4">
      <div className="relative shrink-0" style={{ height: size, width: size }}>
        <svg className="-rotate-90" height={size} width={size}>
          <circle
            cx={size / 2}
            cy={size / 2}
            fill="none"
            opacity="0.22"
            r={radius}
            stroke="rgba(255,255,255,0.16)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            fill="none"
            r={radius}
            stroke="url(#academy-progress)"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            strokeWidth={strokeWidth}
          />
          <defs>
            <linearGradient id="academy-progress" x1="0%" x2="100%" y1="0%" y2="100%">
              <stop offset="0%" stopColor="#f2d398" />
              <stop offset="50%" stopColor="#deb46a" />
              <stop offset="100%" stopColor="#c96b2c" />
            </linearGradient>
          </defs>
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-bold text-white">{safeValue}%</span>
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
            {content('Ready')}
          </span>
        </div>
      </div>

      <div>
        <p className="text-sm uppercase tracking-[0.28em] text-slate-400">{content(label)}</p>
        <p className="mt-2 text-lg font-semibold text-white">{content(subLabel)}</p>
      </div>
    </div>
  );
}