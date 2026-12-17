// Search, the muscle-group filter row and the grouped exercise list. Used by the Exercises screen
// (browse); routines and workouts will reuse it as their exercise picker.
// Design: features/exercise-library/02_design.md, "Exercises".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { FlatList, I18nManager, Pressable, SectionList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { buildSections, exerciseName, exerciseTarget, type Exercise } from '@/lib/exercises';
import { FILTERS, type MuscleFilter } from '@/lib/muscles';
import { useSettings } from '@/settings/SettingsProvider';
import { spacing } from '@/theme/tokens';

import { AppText } from './AppText';
import { Badge } from './Badge';
import { EmptyState } from './EmptyState';
import { ExerciseImage } from './ExerciseImage';
import { MuscleGroupTile } from './MuscleGroupTile';
import { SearchField } from './SearchField';

export function ExerciseBrowser({
  exercises,
  onPressExercise,
  onCreate,
}: {
  exercises: Exercise[];
  onPressExercise: (exercise: Exercise) => void;
  /** "Create "xyz"" when a search finds nothing. */
  onCreate: (name: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useSettings();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MuscleFilter | null>(null);

  const nameOf = useMemo(() => (ex: Exercise) => exerciseName(ex, t), [t]);
  const sections = useMemo(
    () => buildSections(exercises, { filter, query, nameOf, locale: i18n.language }),
    [exercises, filter, query, nameOf, i18n.language],
  );

  const header = (
    <View style={styles.header}>
      <SearchField value={query} onChangeText={setQuery} placeholder={t('exerciseLibrary.search')} />
      <FlatList
        horizontal
        data={FILTERS}
        keyExtractor={(f) => f}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <MuscleGroupTile
            filter={item}
            selected={filter === item}
            onPress={() => setFilter((current) => (current === item ? null : item))}
          />
        )}
      />
    </View>
  );

  return (
    <SectionList
      sections={sections.map((s) => ({ ...s, title: s.key }))}
      keyExtractor={(ex) => String(ex.id)}
      ListHeaderComponent={header}
      stickySectionHeadersEnabled={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={styles.list}
      ListEmptyComponent={
        <EmptyState
          title={t('exerciseLibrary.noMatches', { query: query.trim() })}
          action={
            query.trim()
              ? { label: t('exerciseLibrary.createNamed', { name: query.trim() }), onPress: () => onCreate(query.trim()) }
              : undefined
          }
        />
      }
      renderSectionHeader={({ section }) => (
        <AppText variant="label" muted style={styles.sectionTitle}>
          {`${t(`muscles.${section.key}`).toLocaleUpperCase()} · ${section.data.length}`}
        </AppText>
      )}
      renderItem={({ item, index, section }) => {
        const target = exerciseTarget(item, t);
        const subtitle =
          filter === 'compound'
            ? [t(`muscles.${item.muscleGroup}`), target].filter(Boolean).join(' · ')
            : target;
        const first = index === 0;
        const last = index === section.data.length - 1;
        return (
          <Pressable
            accessibilityRole="button"
            onPress={() => onPressExercise(item)}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: pressed ? colors.surfaceRaised : colors.surface },
              first && styles.firstRow,
              last && styles.lastRow,
              !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
            ]}>
            <ExerciseImage exercise={item} size={56} thumbnail />
            <View style={styles.rowText}>
              <AppText numberOfLines={2}>{nameOf(item)}</AppText>
              {subtitle ? (
                <AppText variant="label" muted numberOfLines={2}>
                  {subtitle}
                </AppText>
              ) : null}
            </View>
            <View style={styles.badges}>
              {item.isCustom ? <Badge tone="primary" label={t('exerciseLibrary.custom')} /> : null}
              {!item.logsWeight ? <Badge label={t('exerciseLibrary.repsOnly')} /> : null}
              {item.isCompound && filter !== 'compound' ? (
                <Badge label={t('muscles.compound')} />
              ) : null}
            </View>
            <MaterialCommunityIcons
              name="chevron-right"
              size={22}
              color={colors.textMuted}
              style={styles.chevron}
            />
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md, paddingBottom: spacing.sm },
  filters: { gap: spacing.sm },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  sectionTitle: { marginTop: spacing.lg, marginBottom: spacing.sm, letterSpacing: 0.8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 72,
  },
  firstRow: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  lastRow: { borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  rowText: { flex: 1, gap: 2 },
  badges: { alignItems: 'flex-end', gap: 4 },
  // The chevron points forward: to the left in Arabic.
  chevron: { transform: [{ scaleX: I18nManager.isRTL ? -1 : 1 }] },
});
