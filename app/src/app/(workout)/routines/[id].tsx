// Edit routine. The routine is read once when the screen opens, not every time it comes back into
// view, so returning from the Exercise picker keeps the unsaved changes.
// Design: features/routines/02_design.md, "Routine editor".
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { DelayedSpinner } from '@/components/DelayedSpinner';
import { EmptyState } from '@/components/EmptyState';
import { RoutineEditor } from '@/components/RoutineEditor';
import { StackScreen } from '@/components/StackScreen';
import { getRoutine, type Routine } from '@/db/routineRepo';
import type { Load } from '@/db/useExercises';

export default function EditRoutineScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [state, setState] = useState<Load<Routine | null>>({ status: 'loading' });

  const load = useCallback(() => {
    let active = true;
    getRoutine(Number(id))
      .then((routine) => active && setState({ status: 'ready', data: routine }))
      .catch(() => active && setState({ status: 'error' }));
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(load, [load]);

  if (state.status === 'ready' && state.data) return <RoutineEditor existing={state.data} />;

  return (
    <StackScreen backIcon="close" onBack={() => router.back()}>
      {state.status === 'loading' ? <DelayedSpinner /> : null}
      {state.status === 'error' ? (
        <EmptyState
          title={t('routines.loadOneFailed')}
          action={{
            label: t('common.tryAgain'),
            onPress: () => {
              setState({ status: 'loading' });
              load();
            },
          }}
        />
      ) : null}
      {state.status === 'ready' && !state.data ? <EmptyState title={t('routines.notFound')} /> : null}
    </StackScreen>
  );
}
