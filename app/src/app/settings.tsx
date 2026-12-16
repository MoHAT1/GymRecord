// Settings tab. Design: features/settings/02_design.md
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { Card, Divider } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { formatVersion } from '@/lib/version';
import { useSettings } from '@/settings/SettingsProvider';
import { OPTIONS, type Language } from '@/settings/settings';
import { spacing } from '@/theme/tokens';

function appVersion(): string {
  const config = Constants.expoConfig;
  const build = Platform.OS === 'ios' ? config?.ios?.buildNumber : config?.android?.versionCode;
  return formatVersion(config?.version, build);
}

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { settings, setSetting, switchLanguage, saveFailed, dismissSaveFailed, colors } =
    useSettings();
  const [pendingLanguage, setPendingLanguage] = useState<Language | null>(null);

  useEffect(() => {
    if (!saveFailed) return;
    const timer = setTimeout(dismissSaveFailed, 4000);
    return () => clearTimeout(timer);
  }, [saveFailed, dismissSaveFailed]);

  return (
    <Screen title={t('settings.title')} scroll>
      {saveFailed ? (
        <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          {t('errors.saveFailed')}
        </AppText>
      ) : null}

      <SectionTitle>{t('settings.units')}</SectionTitle>
      <Card>
        <Row label={t('settings.weight')}>
          <SegmentedControl
            accessibilityLabel={t('settings.weight')}
            options={OPTIONS.weightUnit.map((u) => ({ value: u, label: t(`units.${u}`) }))}
            selected={settings.weightUnit}
            onSelect={(u) => setSetting('weightUnit', u)}
          />
        </Row>
        <Divider />
        <Row label={t('settings.height')}>
          <SegmentedControl
            accessibilityLabel={t('settings.height')}
            options={OPTIONS.heightUnit.map((u) => ({ value: u, label: t(`units.${u}`) }))}
            selected={settings.heightUnit}
            onSelect={(u) => setSetting('heightUnit', u)}
          />
        </Row>
      </Card>

      <SectionTitle>{t('settings.language')}</SectionTitle>
      <Card>
        <SegmentedControl
          accessibilityLabel={t('settings.language')}
          options={OPTIONS.language.map((l) => ({ value: l, label: t(`languageNames.${l}`) }))}
          selected={settings.language}
          onSelect={(l) => setPendingLanguage(l)}
        />
      </Card>

      <SectionTitle>{t('settings.appearance')}</SectionTitle>
      <Card>
        <Row label={t('settings.theme')}>
          <SegmentedControl
            accessibilityLabel={t('settings.theme')}
            options={OPTIONS.theme.map((th) => ({ value: th, label: t(`settings.${th}`) }))}
            selected={settings.theme}
            onSelect={(th) => setSetting('theme', th)}
          />
        </Row>
      </Card>

      <SectionTitle>{t('settings.about')}</SectionTitle>
      <Card>
        <AppText variant="sectionTitle">{t('app.name')}</AppText>
        <AppText muted>{t('settings.version', { version: appVersion() })}</AppText>
      </Card>

      <BottomSheet visible={pendingLanguage !== null} onClose={() => setPendingLanguage(null)}>
        {pendingLanguage ? (
          <>
            <AppText variant="sectionTitle">
              {t('languageSheet.title', { language: t(`languageNames.${pendingLanguage}`) })}
            </AppText>
            <AppText muted>{t('languageSheet.body')}</AppText>
            <View style={styles.sheetButtons}>
              <Button
                label={t('languageSheet.restart')}
                onPress={() => {
                  const language = pendingLanguage;
                  setPendingLanguage(null);
                  switchLanguage(language);
                }}
              />
              <Button
                kind="secondary"
                label={t('languageSheet.cancel')}
                onPress={() => setPendingLanguage(null)}
              />
            </View>
          </>
        ) : null}
      </BottomSheet>
    </Screen>
  );
}

function SectionTitle({ children }: { children: string }) {
  return (
    <AppText variant="label" muted style={styles.sectionTitle}>
      {children.toLocaleUpperCase()}
    </AppText>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <AppText style={styles.rowLabel}>{label}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { marginTop: spacing.lg, marginBottom: spacing.xs, letterSpacing: 0.8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowLabel: { flex: 1 },
  sheetButtons: { gap: spacing.sm, marginTop: spacing.md },
});
