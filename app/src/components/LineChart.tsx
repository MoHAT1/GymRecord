// Line chart: one primary line with a value axis (its unit on top) on the start side and a time
// axis along the bottom. Points are 8-wide dots; the picked one gets a 16-wide primary ring.
// A single point is a dot with no line. In Arabic, time runs right to left (newest on the left)
// and the value axis is on the right. Tapping picks the nearest point by date, and dragging a
// finger along the chart moves the pick; TalkBack swipes up and down through the points.
// An optional reference line (the goal weight) is dashed, in success, with its label at the end.
// Drawn with react-native-svg (owner, 2026-12-18), not a chart library.
// Design: features/progress-charts/02_design.md, "Exercise progress" and "Notes for build".
import { useState } from 'react';
import { I18nManager, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { fraction, nearestIndex, type Scale } from '@/lib/progress';
import { useSettings } from '@/settings/SettingsProvider';

export type ChartPoint = { at: number; value: number; accessibilityLabel: string };

const HEIGHT = 200;
const AXIS_WIDTH = 44;
const TOP = 24; // room for the unit label
const BOTTOM = 24; // room for the time labels
const EDGE = 12; // keeps the first and last dots inside the card

export function LineChart({
  points,
  domain,
  scale,
  formatValue,
  unitLabel,
  timeTicks,
  selected,
  onSelect,
  accessibilityLabel,
  reference,
}: {
  points: ChartPoint[];
  domain: { from: number; to: number };
  scale: Scale;
  formatValue: (value: number) => string;
  unitLabel: string;
  timeTicks: { at: number; label: string }[];
  selected: number;
  onSelect: (index: number) => void;
  accessibilityLabel: string;
  /** A dashed line across the chart, e.g. the goal weight; the scale must take it in. */
  reference?: { value: number; label: string };
}) {
  const { colors } = useSettings();
  const [width, setWidth] = useState(0);
  const rtl = I18nManager.isRTL;

  const plotLeft = rtl ? EDGE : AXIS_WIDTH + EDGE;
  const plotRight = rtl ? width - AXIS_WIDTH - EDGE : width - EDGE;
  const plotWidth = Math.max(0, plotRight - plotLeft);
  const plotTop = TOP;
  const plotBottom = HEIGHT - BOTTOM;
  const xAt = (at: number) => {
    const f = fraction(at, domain.from, domain.to);
    return rtl ? plotRight - f * plotWidth : plotLeft + f * plotWidth;
  };
  const yAt = (value: number) => {
    const span = scale.max - scale.min || 1;
    return plotBottom - ((value - scale.min) / span) * (plotBottom - plotTop);
  };
  const xs = points.map((p) => xAt(p.at));
  const pick = (x: number) => {
    const i = nearestIndex(xs, x);
    if (i >= 0 && i !== selected) onSelect(i);
  };

  const tap = Gesture.Tap()
    .runOnJS(true)
    .onEnd((e) => pick(e.x));
  // Horizontal drags move the pick; vertical ones are left to the screen's scrolling.
  const drag = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-8, 8])
    .failOffsetY([-12, 12])
    .onUpdate((e) => pick(e.x));

  const axisX = rtl ? width - AXIS_WIDTH + 6 : AXIS_WIDTH - 6;
  const axisAnchor = rtl ? 'start' : 'end';
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${xs[i]},${yAt(p.value)}`).join(' ');
  const picked = points[selected];

  return (
    <GestureDetector gesture={Gesture.Race(drag, tap)}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={picked ? { text: picked.accessibilityLabel } : undefined}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'increment' && selected < points.length - 1) onSelect(selected + 1);
          if (e.nativeEvent.actionName === 'decrement' && selected > 0) onSelect(selected - 1);
        }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={styles.box}>
        {width > 0 ? (
          <Svg width={width} height={HEIGHT}>
            <SvgText x={axisX} y={12} fontSize={11} fill={colors.textMuted} textAnchor={axisAnchor}>
              {unitLabel}
            </SvgText>
            {scale.ticks.map((tick) => (
              <Line
                key={`g${tick}`}
                x1={plotLeft - EDGE / 2}
                x2={plotRight + EDGE / 2}
                y1={yAt(tick)}
                y2={yAt(tick)}
                stroke={colors.border}
                strokeWidth={1}
              />
            ))}
            {scale.ticks.map((tick) => (
              <SvgText
                key={`v${tick}`}
                x={axisX}
                y={yAt(tick) + 4}
                fontSize={11}
                fill={colors.textMuted}
                textAnchor={axisAnchor}>
                {formatValue(tick)}
              </SvgText>
            ))}
            {timeTicks.map((tick) => {
              const x = Math.min(Math.max(xAt(tick.at), plotLeft + 12), plotRight - 12);
              return (
                <SvgText
                  key={`t${tick.at}`}
                  x={x}
                  y={HEIGHT - 6}
                  fontSize={11}
                  fill={colors.textMuted}
                  textAnchor="middle">
                  {tick.label}
                </SvgText>
              );
            })}
            {reference ? (
              <Line
                x1={plotLeft - EDGE / 2}
                x2={plotRight + EDGE / 2}
                y1={yAt(reference.value)}
                y2={yAt(reference.value)}
                stroke={colors.success}
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
            ) : null}
            {reference ? (
              <SvgText
                x={rtl ? plotLeft : plotRight}
                y={yAt(reference.value) - 6}
                fontSize={11}
                fill={colors.success}
                textAnchor={rtl ? 'start' : 'end'}>
                {reference.label}
              </SvgText>
            ) : null}
            {points.length > 1 ? (
              <Path d={line} stroke={colors.primary} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
            ) : null}
            {points.map((p, i) => (
              <Circle key={`p${i}`} cx={xs[i]} cy={yAt(p.value)} r={4} fill={colors.primary} />
            ))}
            {picked ? (
              <Circle
                cx={xs[selected]}
                cy={yAt(picked.value)}
                r={7}
                fill={colors.background}
                stroke={colors.primary}
                strokeWidth={2}
              />
            ) : null}
            {picked ? <Circle cx={xs[selected]} cy={yAt(picked.value)} r={3.5} fill={colors.primary} /> : null}
          </Svg>
        ) : null}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  box: { height: HEIGHT },
});
