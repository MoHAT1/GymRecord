// Search, the muscle-group filter row and the grouped exercise list. Used by the Exercises screen
// (browse) and by the Exercise picker (pick: rows toggle a numbered selection instead of opening).
// Design: features/exercise-library/02_design.md, "Exercises";
// features/routines/02_design.md, "Exercise picker".
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { FlatList, I18nManager, Pressable, SectionList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { buildSections, exerciseName, exerciseTarget, type Exercise } from '@/lib/exercises';
import type { PickStatus } from '@/lib/pickSession';
import { FILTERS, type MuscleFilter } from '@/lib/muscles';
import { useSettings } from '@/settings/SettingsProvider';
import { spacing } from '@/theme/tokens';

import { AppText } from './AppText';
import { Badge } from './Badge';
import { EmptyState } from './EmptyState';
import { ExerciseImage } from './ExerciseImage';
import { MuscleGroupTile } from './MuscleGroupTile';
import { SearchField } from './SearchField';

export type PickProps = {
  /** Picked exercise ids, in picking order. */
  picked: number[];
  statusOf: (exerciseId: number) => PickStatus;
};

export function ExerciseBrowser({
  exercises,
  onPressExercise,
  onCreate,
  pick,
  listFooter,
}: {
  exercises: Exercise[];
  onPressExercise: (exercise: Exercise) => void;
  /** "Create "xyz"" when a search finds nothing. */
  onCreate: (name: string) => void;
  /** Pick mode: rows show a selection circle and toggle instead of opening. */
  pick?: PickProps;
  /** Shown after the last group (the picker's New exercise button). */
  listFooter?: React.ReactNode;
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
      ListFooterComponent={
        listFooter && sections.length > 0 ? <View style={styles.footer}>{listFooter}</View> : undefined
      }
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
        const status = pick?.statusOf(item.id);
        const pickNumber = pick ? pick.picked.indexOf(item.id) + 1 : 0;
        const blocked = status === 'added';
        return (
          <Pressable
            accessibilityRole={pick ? 'checkbox' : 'button'}
            accessibilityState={pick ? { checked: pickNumber > 0, disabled: blocked } : undefined}
            disabled={blocked}
            onPress={() => onPressExercise(item)}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor:
                  pressed || pickNumber > 0 ? colors.surfaceRaised : colors.surface,
              },
              blocked && styles.blocked,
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
              {status === 'inRoutine' ? <Badge label={t('picker.inRoutine')} /> : null}
            </View>
            {!pick ? (
              <MaterialCommunityIcons
                name="chevron-right"
                size={22}
                color={colors.textMuted}
                style={styles.chevron}
              />
            ) : status === 'added' ? (
              <Badge label={t('picker.added')} />
            ) : (
              <SelectionCircle number={pickNumber} />
            )}
          </Pressable>
        );
      }}
    />
  );
}

/** Empty ring, or filled with the pick number (1, 2, 3…) once picked. */
function SelectionCircle({ number }: { number: number }) {
  const { t } = useTranslation();
  const { colors } = useSettings();
  const picked = number > 0;
  return (
    <View
      accessibilityLabel={picked ? t('picker.pickNumber', { number }) : t('picker.notSelected')}
      style={styles.circleArea}>
      <View
        style={[
          styles.circle,
          picked
            ? { backgroundColor: colors.primary, borderColor: colors.primary }
            : { borderColor: colors.border },
        ]}>
        {picked ? (
          <AppText variant="label" style={[styles.circleNumber, { color: colors.onPrimary }]}>
            {String(number)}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const CIRCLE = 28;

const styles = StyleSheet.create({
  circleArea: { width: 32, alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleNumber: { fontWeight: '700' },
  blocked: { opacity: 0.45 },
  footer: { marginTop: spacing.lg },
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
