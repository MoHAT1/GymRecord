// Exercises: browse, filter and search every exercise, and create your own.
// Design: features/exercise-library/02_design.md, "Exercises".
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { ExerciseBrowser } from '@/components/ExerciseBrowser';
import { StackScreen } from '@/components/StackScreen';
import { useExerciseList } from '@/db/useExercises';

export default function ExercisesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { state, retry } = useExerciseList();

  return (
    <StackScreen
      title={t('exerciseLibrary.title')}
      onBack={() => router.back()}
      footer={
        state.status === 'ready' ? (
          <Button
            icon="plus"
            label={t('exerciseLibrary.newExercise')}
            onPress={() => router.push('/exercises/new')}
          />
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
          onPressExercise={(ex) => router.push(`/exercises/${ex.id}`)}
          onCreate={(name) => router.push({ pathname: '/exercises/new', params: { name } })}
        />
      ) : null}
    </StackScreen>
  );
}
