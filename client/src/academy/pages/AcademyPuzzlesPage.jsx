import AcademyShell from '../components/AcademyShell.jsx';
import TrainingArena from '../components/TrainingArena.jsx';
import { puzzleChallenges } from '../data/challenges.js';
import { useI18n } from '../../context/I18nContext.jsx';

export default function AcademyPuzzlesPage() {
  const { content } = useI18n();

  return (
    <AcademyShell
      kicker={content('Puzzle Room')}
      meta={['Forks', 'Pins', 'Skewers', 'Discovered attacks'].map(content)}
      subtitle={content('Tactical puzzles that teach you how to spot forcing ideas before they appear in full games. Use the coach hints when needed, but aim for clean first-try solves.')}
      title={content('Tactical Puzzles')}
    >
      <TrainingArena
        items={puzzleChallenges}
        subtitle={content('These puzzles focus on one tactical pattern at a time so your eyes learn to recognize the shape of a tactic, not just the move itself.')}
        title={content('Pattern Recognition')}
      />
    </AcademyShell>
  );
}