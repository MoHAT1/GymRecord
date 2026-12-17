// Placeholder for a tab whose feature isn't built yet.
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { useSettings } from '@/settings/SettingsProvider';

import { EmptyState } from './EmptyState';
import { Screen } from './Screen';

type Tab = 'workout' | 'history' | 'progress' | 'body';

export const TAB_ICONS = {
  workout: 'dumbbell',
  history: 'clock-outline',
  progress: 'chart-line',
  body: 'human',
  settings: 'cog',
} as const;

export function ComingSoon({ tab, headerAction }: { tab: Tab; headerAction?: React.ReactNode }) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  return (
    <Screen title={t(`tabs.${tab}`)} headerAction={headerAction}>
      <EmptyState
        icon={<MaterialCommunityIcons name={TAB_ICONS[tab]} size={56} color={colors.textMuted} />}
        title={t('comingSoon.title')}
        message={t(`comingSoon.${tab}`)}
      />
    </Screen>
  );
}
