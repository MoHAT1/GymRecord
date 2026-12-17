// Edit exercise: custom exercises only (built-in ones stay as they are, apart from their photo).
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { ExerciseForm } from '@/components/ExerciseForm';
import { StackScreen } from '@/components/StackScreen';
import { useExercise } from '@/db/useExercises';

export default function EditExerciseScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, retry } = useExercise(Number(id));

  if (state.status === 'ready' && state.data?.isCustom) {
    return <ExerciseForm existing={state.data} />;
  }
  return (
    <StackScreen title={t('exerciseForm.editTitle')} backIcon="close" onBack={() => router.back()}>
      {state.status === 'loading' ? <DelayedSpinner /> : null}
      {state.status === 'error' ? (
        <EmptyState
          title={t('exerciseLibrary.loadFailed')}
          action={{ label: t('common.tryAgain'), onPress: retry }}
        />
      ) : null}
      {state.status === 'ready' ? <EmptyState title={t('exerciseLibrary.notFound')} /> : null}
    </StackScreen>
  );
}
