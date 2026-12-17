// Workout tab. Until `routines` is built it shows "coming soon" plus the way into the exercise
// library. Design: features/exercise-library/02_design.md, "Workout tab".
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/Button';
import { ComingSoon } from '@/components/ComingSoon';

export default function WorkoutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <ComingSoon
      tab="workout"
      headerAction={
        <Button
          kind="secondary"
          compact
          icon="format-list-bulleted"
          label={t('exerciseLibrary.title')}
          onPress={() => router.push('/exercises')}
        />
      }
    />
  );
}
