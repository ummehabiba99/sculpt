// Must load before the chart library. See the file for why.
import './platform-shim';

import { useWindowDimensions, View } from 'react-native';
import { BarChart, LineChart } from 'react-native-gifted-charts';

import { Space, useColors, type ColorName } from '@/constants/theme';

export interface Point {
  value: number;
  label: string;
}

const HEIGHT = 150;
const Y_AXIS = 36;

function useChartWidth(): number {
  const { width } = useWindowDimensions();
  // Screen padding plus card padding on both sides, then the y axis.
  return Math.min(width, 800) - Space.lg * 4 - Y_AXIS;
}

interface TrendProps {
  points: Point[];
  color?: ColorName;
  /** Horizontal guide, such as a target weight. */
  goal?: number;
}

/** Line chart whose y axis starts near the lowest value, so small changes stay visible. */
export function TrendChart({ points, color = 'primary', goal }: TrendProps) {
  const c = useColors();
  const width = useChartWidth();
  const values = points.map((p) => p.value).concat(goal ?? []);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = Math.max((high - low) * 0.2, 1);
  const offset = Math.max(0, Math.floor(low - pad));
  const text = { color: c.dim, fontSize: 10 };
  const spacing = points.length > 1 ? Math.max(24, (width - 24) / (points.length - 1)) : width / 2;
  return (
    <View style={{ marginLeft: -Space.sm }}>
      <LineChart
        data={points.map((p) => ({ value: p.value - offset, label: p.label }))}
        width={width}
        height={HEIGHT}
        spacing={spacing}
        initialSpacing={12}
        endSpacing={12}
        formatYLabel={(label) => String(Math.round((Number(label) + offset) * 10) / 10)}
        maxValue={Math.ceil(high + pad) - offset}
        noOfSections={4}
        color={c[color]}
        thickness={3}
        dataPointsColor={c[color]}
        dataPointsRadius={4}
        areaChart
        startFillColor={c[color]}
        endFillColor={c[color]}
        startOpacity={0.25}
        endOpacity={0.02}
        curved
        rulesColor={c.border}
        yAxisColor="transparent"
        xAxisColor={c.border}
        yAxisTextStyle={text}
        xAxisLabelTextStyle={text}
        yAxisLabelWidth={Y_AXIS}
        showReferenceLine1={goal !== undefined}
        referenceLine1Position={(goal ?? 0) - offset}
        referenceLine1Config={{ color: c.success, dashWidth: 6, dashGap: 4, thickness: 1.5 }}
        isAnimated={false}
      />
    </View>
  );
}

interface BarsProps {
  points: Point[];
  color?: ColorName;
  /** Bars at or above this value use the success colour. */
  goal?: number;
}

export function Bars({ points, color = 'primary', goal }: BarsProps) {
  const c = useColors();
  const width = useChartWidth();
  const slot = width / Math.max(points.length, 1);
  const barWidth = Math.min(28, slot * 0.6);
  const high = Math.max(goal ?? 0, ...points.map((p) => p.value), 1);
  const text = { color: c.dim, fontSize: 10 };
  return (
    <View style={{ marginLeft: -Space.sm }}>
      <BarChart
        data={points.map((p) => ({
          value: p.value,
          label: p.label,
          frontColor: goal !== undefined && p.value >= goal ? c.success : c[color],
        }))}
        width={width}
        height={HEIGHT}
        barWidth={barWidth}
        spacing={slot - barWidth}
        initialSpacing={(slot - barWidth) / 2}
        barBorderRadius={6}
        maxValue={Math.ceil(high)}
        noOfSections={Math.min(4, Math.ceil(high))}
        rulesColor={c.border}
        yAxisColor="transparent"
        xAxisColor={c.border}
        yAxisTextStyle={text}
        xAxisLabelTextStyle={text}
        yAxisLabelWidth={Y_AXIS}
        disableScroll
        isAnimated={false}
      />
    </View>
  );
}
