// Exercise picker: the Exercises list in pick mode, for Add exercise, Add superset and
// Add to superset. Design: features/routines/02_design.md, "Exercise picker".
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { ExerciseBrowser } from '@/components/ExerciseBrowser';
import { StackScreen } from '@/components/StackScreen';
import { useExerciseList } from '@/db/useExercises';
import { PICK_MINIMUM, pickSession, pickStatus, togglePick } from '@/lib/pickSession';
import { useSettings } from '@/settings/SettingsProvider';

export default function ExercisePickerScreen() {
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
  const title =
    request.purpose === 'workout'
      ? t('workout.pickerTitle')
      : request.mode === 'exercises'
      ? t('picker.exercisesTitle')
      : request.mode === 'superset'
        ? t('picker.supersetTitle')
        : t('picker.addToSupersetTitle');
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

  const createExercise = (name?: string) =>
    router.push({ pathname: '/exercises/new', params: name ? { name, pick: '1' } : { pick: '1' } });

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
          pick={{ picked, statusOf: (id) => pickStatus(request, id) }}
          onPressExercise={(ex) => {
            if (pickStatus(request, ex.id) === 'added') return;
            setTried(false);
            setPicked((current) => togglePick(current, ex.id));
          }}
          onCreate={(name) => createExercise(name)}
          listFooter={
            <Button
              kind="secondary"
              icon="plus"
              label={t('exerciseLibrary.newExercise')}
              onPress={() => createExercise()}
            />
          }
        />
      ) : null}
    </StackScreen>
  );
}
