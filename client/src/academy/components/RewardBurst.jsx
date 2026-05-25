import { AnimatePresence, motion } from 'framer-motion';
import { useI18n } from '../../context/I18nContext.jsx';

const PARTICLES = [
  { x: '-32%', y: '-26%', color: '#f2d398', delay: 0 },
  { x: '-12%', y: '-38%', color: '#82a4d6', delay: 0.03 },
  { x: '12%', y: '-36%', color: '#39c38a', delay: 0.06 },
  { x: '32%', y: '-22%', color: '#ff7a7a', delay: 0.09 },
  { x: '38%', y: '0%', color: '#deb46a', delay: 0.12 },
  { x: '30%', y: '28%', color: '#82a4d6', delay: 0.15 },
  { x: '8%', y: '38%', color: '#39c38a', delay: 0.18 },
  { x: '-18%', y: '34%', color: '#f2d398', delay: 0.21 },
  { x: '-36%', y: '10%', color: '#ff7a7a', delay: 0.24 }
];

export default function RewardBurst({ show, label = 'Lesson complete' }) {
  const { content } = useI18n();

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          animate={{ opacity: 1, scale: 1 }}
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0, scale: 0.96 }}
        >
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="rounded-full border border-[#deb46a]/30 bg-slate-950/80 px-5 py-3 text-sm font-semibold uppercase tracking-[0.24em] text-[#fff5de] shadow-[0_18px_40px_rgba(0,0,0,0.32)]"
            initial={{ opacity: 0, y: 14 }}
            transition={{ duration: 0.32 }}
          >
            {content(label)}
          </motion.div>

          {PARTICLES.map((particle, index) => (
            <motion.span
              key={`${particle.x}-${particle.y}-${index}`}
              animate={{ opacity: [0, 1, 0], x: particle.x, y: particle.y, scale: [0.6, 1, 0.8] }}
              className="absolute h-3 w-3 rounded-full"
              initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
              style={{ backgroundColor: particle.color }}
              transition={{ delay: particle.delay, duration: 0.9, ease: 'easeOut' }}
            />
          ))}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}