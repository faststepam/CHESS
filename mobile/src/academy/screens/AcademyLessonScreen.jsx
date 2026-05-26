import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ChessBoard from '../../components/ChessBoard.jsx';
import { PageTopBar } from '../../components/PageTopBar.jsx';
import { BodyText, Heading, Kicker, NoticeBanner, PremiumButton, PremiumCard, ScreenShell, StatPill } from '../../components/PremiumUI.jsx';
import { colors, radii, spacing } from '../../constants/theme.js';
import { useAcademy } from '../../context/AcademyContext.js';
import { useI18n } from '../../context/I18nContext.js';
import { useUiSound } from '../../hooks/useUiSound.js';
import { applyDemoMoves } from '../../utils/chessHelpers.js';
import { BoardChallengeCard } from '../components/BoardChallengeCard.jsx';

function QuizStep({ step, content, onSolved }) {
  const [selectedOption, setSelectedOption] = useState(null);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    setSelectedOption(null);
    setFeedback('');
  }, [step.id]);

  return (
    <PremiumCard soft>
      <Text style={styles.stepTitle}>{content(step.title)}</Text>
      <BodyText>{content(step.question)}</BodyText>
      <View style={styles.optionList}>
        {step.options.map((option) => (
          <Pressable
            key={option.id}
            onPress={() => {
              setSelectedOption(option.id);
              if (option.id === step.correctOption) {
                setFeedback(content(step.explanation));
                onSolved({ correct: true });
              } else {
                setFeedback(content('Not quite. Try again before moving on.'));
              }
            }}
            style={({ pressed }) => [styles.optionCard, option.id === selectedOption ? styles.optionSelected : null, pressed ? styles.optionPressed : null]}
          >
            <Text style={styles.optionLabel}>{content(option.label)}</Text>
          </Pressable>
        ))}
      </View>
      <NoticeBanner message={feedback} tone={selectedOption === step.correctOption ? 'success' : 'info'} />
    </PremiumCard>
  );
}

export function AcademyLessonScreen({ navigation, route }) {
  const { lessonId } = route.params;
  const academy = useAcademy();
  const { content, t } = useI18n();
  const { playSuccess } = useUiSound();
  const lesson = academy.getLessonById(lessonId);
  const [stepIndex, setStepIndex] = useState(0);
  const [stepResults, setStepResults] = useState({});
  const [lessonNotice, setLessonNotice] = useState(null);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [lessonCompleted, setLessonCompleted] = useState(false);
  const [completionSummary, setCompletionSummary] = useState(null);

  useEffect(() => {
    if (lesson) {
      academy.markLessonStarted(lesson.id);
      setStartedAt(Date.now());
      setStepIndex(0);
      setStepResults({});
      setLessonNotice(null);
      setLessonCompleted(false);
      setCompletionSummary(null);
    }
  }, [lesson?.id]);

  const currentStep = lesson?.steps?.[stepIndex] || null;
  const totalInteractiveSteps = useMemo(() => (lesson?.steps || []).filter((step) => step.type !== 'info').length, [lesson?.steps]);
  const completedInteractiveSteps = useMemo(() => Object.keys(stepResults).length, [stepResults]);

  if (!lesson) {
    return (
      <ScreenShell>
        <PremiumCard>
          <Heading>{content('Lesson not found')}</Heading>
          <PremiumButton onPress={() => navigation.goBack()} title={content('Back')} />
        </PremiumCard>
      </ScreenShell>
    );
  }

  function markStepSolved(stepId, result = {}) {
    setStepResults((current) => ({ ...current, [stepId]: { solved: true, ...result } }));
  }

  async function finishLesson() {
    if (lessonCompleted) {
      return;
    }

    const hintsUsed = Object.values(stepResults).reduce((sum, result) => sum + (result.hintsUsed || 0), 0);
    const correctActions = totalInteractiveSteps;
    const totalActions = Math.max(totalInteractiveSteps, totalInteractiveSteps + hintsUsed);
    const timeSpentSeconds = Math.round((Date.now() - startedAt) / 1000);
    const accuracy = totalActions > 0 ? Math.round((correctActions / totalActions) * 100) : 100;
    const score = lesson.xpReward + accuracy;
    const outcome = academy.recordLessonCompletion({
      lessonId: lesson.id,
      xpReward: lesson.xpReward,
      accuracy,
      score,
      timeSpentSeconds,
      hintsUsed,
      correctActions,
      totalActions,
    });

    academy.recordStudyTime(timeSpentSeconds);
    setLessonCompleted(true);
    setCompletionSummary({
      accuracy,
      score,
      timeSpentSeconds,
      xpAwarded: outcome.xpAwarded,
      firstCompletion: !academy.progress.completedLessons.includes(lesson.id),
    });
   
    setLessonNotice({ tone: 'success', message: `${content('XP')} +${outcome.xpAwarded}` });
    playSuccess();
  }

  const canAdvance = currentStep?.type === 'info' || stepResults[currentStep?.id]?.solved;
  const boardFen = currentStep?.demoMoves?.length ? applyDemoMoves(currentStep.fen, currentStep.demoMoves) : currentStep?.fen;
  const orderedLessons = useMemo(() => [...academy.lessons].sort((a, b) => a.order - b.order), [academy.lessons]);
  const lessonIndex = orderedLessons.findIndex((entry) => entry.id === lesson.id);
  const nextLesson = lessonIndex >= 0 ? orderedLessons[lessonIndex + 1] || null : null;

  return (
    <ScreenShell>
      <PageTopBar
        actions={[
          { key: 'tables', label: t('common.tables'), onPress: () => navigation.navigate('MainTabs', { screen: 'LobbyTab' }) },
          { key: 'academy', label: content('Academy Home'), onPress: () => navigation.navigate('MainTabs', { screen: 'AcademyTab' }) },
        ]}
      />
      <PremiumCard>
        <Kicker>{content(lesson.chapterTitle || 'Lesson')}</Kicker>
        <Heading>{content(lesson.title)}</Heading>
        <BodyText>{content(lesson.summary)}</BodyText>
        <View style={styles.metaRow}>
          <StatPill label={content('Step')} value={`${stepIndex + 1}/${lesson.steps.length}`} />
          <StatPill label={content('XP')} value={lesson.xpReward} />
          <StatPill label={content('Minutes')} value={lesson.estimatedMinutes || 5} />
        </View>
      </PremiumCard>

      {lessonNotice ? <NoticeBanner message={lessonNotice.message} tone={lessonNotice.tone} /> : null}

      {completionSummary ? (
        <PremiumCard>
          <Kicker>{content('Lesson complete')}</Kicker>
          <Heading>{content(completionSummary.firstCompletion ? 'Fresh reward unlocked' : 'Review complete')}</Heading>
          <BodyText>
            {content('Accuracy')} {completionSummary.accuracy}% • {content('Score')} {completionSummary.score} • {content('Time spent')} {Math.max(1, Math.round(completionSummary.timeSpentSeconds / 60))} {content('min')}
          </BodyText>
          <View style={styles.rewardCard}>
            <Text style={styles.rewardLabel}>{content('Points gained')}</Text>
            <Text style={styles.rewardValue}>+{completionSummary.xpAwarded}</Text>
          </View>
          <View style={styles.completionActions}>
            {nextLesson ? (
              <PremiumButton onPress={() => navigation.replace('AcademyLesson', { lessonId: nextLesson.id })} title={content('Next lesson')} />
            ) : (
              <PremiumButton onPress={() => navigation.navigate('MainTabs', { screen: 'AcademyTab' })} title={content('Back to academy')} />
            )}
          </View>
        </PremiumCard>
      ) : null}

      <PremiumCard soft style={currentStep.type === 'info' ? styles.boardCard : null}>
        <Text style={styles.stepTitle}>{content(currentStep.title)}</Text>
        {currentStep.coach ? <NoticeBanner message={content(currentStep.coach)} tone="info" /> : null}
        {currentStep.body ? <BodyText>{content(currentStep.body)}</BodyText> : null}
        {currentStep.type === 'info' ? (
          <View style={styles.boardContainer}>
            <ChessBoard
              canInteract={false}
              content={content}
              fen={boardFen}
              highlightSquares={currentStep.highlightedSquares || []}
              orientation={currentStep.orientation || 'w'}
              squareDescriptions={currentStep.squareDescriptions || {}}
            />
          </View>
        ) : null}
        {currentStep.type === 'board-task' ? (
          <BoardChallengeCard
            challenge={currentStep}
            content={content}
            onSolved={(result) => markStepSolved(currentStep.id, result)}
            solved={Boolean(stepResults[currentStep.id]?.solved)}
          />
        ) : null}
        {currentStep.type === 'quiz' ? <QuizStep content={content} onSolved={(result) => markStepSolved(currentStep.id, result)} step={currentStep} /> : null}
      </PremiumCard>

      <PremiumCard>
        <View style={styles.navRow}>
          <PremiumButton
            onPress={() => setStepIndex((current) => Math.max(0, current - 1))}
            secondary
            title={content('Previous')}
          />
          {stepIndex < lesson.steps.length - 1 ? (
            <PremiumButton
              disabled={!canAdvance}
              onPress={() => setStepIndex((current) => Math.min(lesson.steps.length - 1, current + 1))}
              title={content('Next')}
            />
          ) : (
            <PremiumButton disabled={!canAdvance || lessonCompleted} onPress={finishLesson} title={lessonCompleted ? content('Lesson completed') : content('Finish lesson')} />
          )}
        </View>
      </PremiumCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  boardCard: {
    alignItems: 'center',
  },
  boardContainer: {
    width: '100%',
    maxWidth: 500,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  stepTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  optionList: {
    gap: spacing.sm,
  },
  optionCard: {
    borderRadius: radii.md,
    borderWidth: 1,
  rewardCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.25)',
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    padding: spacing.lg,
    alignItems: 'center',
  },
  rewardLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(167, 243, 208, 1)',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  rewardValue: {
    marginTop: spacing.xs,
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  completionActions: {
    gap: spacing.sm,
  },
    borderColor: colors.line,
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: spacing.md,
  },
  optionSelected: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(242,211,152,0.12)',
  },
  optionPressed: {
    opacity: 0.84,
  },
  optionLabel: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  navRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
});
