// Exercise picker: the Exercises list in pick mode, for Add exercise, Add superset and
// Add to superset. Opened from the Workout tab's stack (routines, a workout) and from the
// History tab's stack (editing a past workout), so each stack has its own route for it.
// Design: features/routines/02_design.md, "Exercise picker".
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useExerciseList } from '@/db/useExercises';
import { PICK_MINIMUM, pickSession, pickStatus, togglePick, type PickRequest } from '@/lib/pickSession';
import { useSettings } from '@/settings/SettingsProvider';

import { AppText } from './AppText';
import { Button } from './Button';
import { DelayedSpinner } from './DelayedSpinner';
import { EmptyState } from './EmptyState';
import { ExerciseBrowser } from './ExerciseBrowser';
import { StackScreen } from './StackScreen';

function pickerTitle(request: PickRequest, t: (key: string) => string): string {
  // Adding to a workout (today's or a past one) says so.
  if (request.purpose && request.purpose !== 'routine' && request.mode === 'exercises') {
    return t('workout.pickerTitle');
  }
  if (request.mode === 'exercises') return t('picker.exercisesTitle');
  if (request.mode === 'superset') return t('picker.supersetTitle');
  return t('picker.addToSupersetTitle');
}

export function ExercisePickerScreen({ onNewExercise }: { onNewExercise: (name?: string) => void }) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const router = useRouter();
  const [request] = useState(() => pickSession.request());
  const [picked, setPicked] = useState<number[]>([]);
  const [tried, setTried] = useState(false);
  const { state, retry } = useExerciseList();

  // Opened without a request (e.g. after the app reloaded on this screen): nothing to pick for.
  useEffect(() => {
    if (!request) router.back();
  }, [request, router]);

  // Back from New exercise: the new exercise comes back selected.
  useFocusEffect(
    useCallback(() => {
      const created = pickSession.takeCreated();
      if (created === null || !request || pickStatus(request, created) === 'added') return;
      setPicked((current) => (current.includes(created) ? current : [...current, created]));
    }, [request]),
  );

  if (!request) return null;

  const minimum = PICK_MINIMUM[request.mode];
  const enough = picked.length >= minimum;
  const title = pickerTitle(request, t);
  const label =
    request.mode === 'exercises'
      ? t('picker.addExercises', { count: Math.max(1, picked.length) })
      : request.mode === 'superset'
        ? t('picker.addSuperset', { count: picked.length })
        : t('picker.addToSuperset', { count: picked.length });
  const hint = minimum >= 2 ? t('picker.selectTwo') : t('picker.selectOne');
  // Add superset always shows what it needs; the others explain only after a tap.
  const showHint = !enough && (tried || minimum >= 2);

  const add = () => {
    if (!enough) {
      setTried(true);
      return;
    }
    pickSession.finish(picked);
    router.back();
  };

  return (
    <StackScreen
      title={title}
      backIcon="close"
      onBack={() => router.back()}
      footer={
        state.status === 'ready' ? (
          <>
            {showHint ? (
              <AppText
                variant="label"
                accessibilityLiveRegion="polite"
                style={{ color: tried ? colors.danger : colors.textMuted }}>
                {hint}
              </AppText>
            ) : null}
            <Button label={label} dimmed={!enough} onPress={add} />
          </>
        ) : undefined
      }>
      {state.status === 'loading' ? <DelayedSpinner /> : null}
      {state.status === 'error' ? (
        <EmptyState
          title={t('exerciseLibrary.loadFailed')}
          action={{ label: t('common.tryAgain'), onPress: retry }}
        />
      ) : null}
      {state.status === 'ready' ? (
        <ExerciseBrowser
          exercises={state.data}
          pick={{
            picked,
            statusOf: (id) => pickStatus(request, id),
            inListLabel:
              request.purpose && request.purpose !== 'routine' ? t('picker.inWorkout') : undefined,
          }}
          onPressExercise={(ex) => {
            if (pickStatus(request, ex.id) === 'added') return;
            setTried(false);
            setPicked((current) => togglePick(current, ex.id));
          }}
          onCreate={(name) => onNewExercise(name)}
          listFooter={
            <Button
              kind="secondary"
              icon="plus"
              label={t('exerciseLibrary.newExercise')}
              onPress={() => onNewExercise()}
            />
          }
        />
      ) : null}
    </StackScreen>
  );
}
