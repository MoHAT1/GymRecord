// The GymRecord body figure with muscles highlighted. Design: 02_design.md, "The GymR body figures".
// Never mirrored in Arabic: a body looks the same either way.
import { StyleSheet, View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';

import {
  COMPOUND_FIGURE_GROUPS,
  CROPS,
  GROUP_CROP,
  GROUP_VIEW,
  type BodyView,
  type MuscleFilter,
  type MuscleGroup,
} from '@/lib/muscles';
import { useSettings } from '@/settings/SettingsProvider';

import { AB_LINES, BODY_PATHS, HEAD, MUSCLE_PATHS } from './bodyShapes';

const SECONDARY_OPACITY = 0.45;

export function BodyFigure({
  view,
  main = [],
  secondary = [],
  viewBox = CROPS.full,
  width,
  height,
}: {
  view: BodyView;
  main?: readonly MuscleGroup[];
  secondary?: readonly MuscleGroup[];
  viewBox?: string;
  width: number;
  height: number;
}) {
  const { colors } = useSettings();
  const stroke = { stroke: colors.border, strokeWidth: 0.8 };
  return (
    <Svg width={width} height={height} viewBox={viewBox} accessible={false}>
      {BODY_PATHS.map((d, i) => (
        <Path key={`b${i}`} d={d} fill={colors.surfaceRaised} {...stroke} />
      ))}
      <Ellipse {...HEAD} fill={colors.surfaceRaised} {...stroke} />
      {Object.entries(MUSCLE_PATHS[view]).flatMap(([group, paths]) => {
        const g = group as MuscleGroup;
        const isMain = main.includes(g);
        const isSecondary = !isMain && secondary.includes(g);
        return (paths ?? []).map((d, i) => (
          <Path
            key={`${g}${i}`}
            d={d}
            fill={isMain || isSecondary ? colors.primary : colors.surfaceRaised}
            fillOpacity={isSecondary ? SECONDARY_OPACITY : 1}
            {...stroke}
          />
        ));
      })}
      {view === 'front' ? (
        <Path d={AB_LINES} stroke={colors.border} strokeWidth={0.7} fill="none" />
      ) : null}
    </Svg>
  );
}

/** A filter tile's figure: cropped like the reference picture; Compound shows a full front body. */
export function MuscleGroupFigure({ filter, size }: { filter: MuscleFilter; size: number }) {
  const height = size * 1.1;
  if (filter === 'compound') {
    return (
      <BodyFigure view="front" main={COMPOUND_FIGURE_GROUPS} width={size} height={height} />
    );
  }
  return (
    <BodyFigure
      view={GROUP_VIEW[filter]}
      main={[filter]}
      viewBox={CROPS[GROUP_CROP[filter]]}
      width={size}
      height={height}
    />
  );
}

/** An exercise's default image: front and back side by side (detail), or one view (thumbnail). */
export function ExerciseFigure({
  main,
  secondary,
  size,
  thumbnail = false,
}: {
  main: MuscleGroup;
  secondary: readonly MuscleGroup[];
  size: number;
  thumbnail?: boolean;
}) {
  if (thumbnail) {
    return (
      <BodyFigure
        view={GROUP_VIEW[main]}
        main={[main]}
        secondary={secondary}
        viewBox={CROPS[GROUP_CROP[main]]}
        width={size}
        height={size}
      />
    );
  }
  const width = size / 2;
  const height = size * 0.9;
  return (
    // direction 'ltr' keeps front on the left and back on the right in Arabic too.
    <View style={styles.pair}>
      <BodyFigure view="front" main={[main]} secondary={secondary} width={width} height={height} />
      <BodyFigure view="back" main={[main]} secondary={secondary} width={width} height={height} />
    </View>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', direction: 'ltr' },
});
