import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

type Props = {
  value: number;
  minimumValue?: number;
  maximumValue?: number;
  step?: number;
  onValueChange: (value: number) => void;
  color: string;
  trackColor: string;
  accessibilityLabel: string;
};

export function QuietSlider({ value, minimumValue = 0, maximumValue = 1, step = 0, onValueChange, color, trackColor, accessibilityLabel }: Props) {
  const [width, setWidth] = useState(1);
  const range = maximumValue - minimumValue;
  const progress = range > 0 ? Math.max(0, Math.min(1, (value - minimumValue) / range)) : 0;

  const update = (locationX: number) => {
    const raw = minimumValue + Math.max(0, Math.min(1, locationX / width)) * range;
    const next = step > 0 ? Math.round(raw / step) * step : raw;
    onValueChange(Math.max(minimumValue, Math.min(maximumValue, Number(next.toFixed(3)))));
  };

  return (
    <View
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: minimumValue, max: maximumValue, now: Math.round(value) }}
      onLayout={(event) => setWidth(Math.max(1, event.nativeEvent.layout.width))}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(event) => update(event.nativeEvent.locationX)}
      onResponderMove={(event) => update(event.nativeEvent.locationX)}
      style={styles.touchArea}
    >
      <View style={[styles.track, { backgroundColor: trackColor }]}>
        <View style={[styles.fill, { backgroundColor: color, width: `${progress * 100}%` }]} />
      </View>
      <View style={[styles.thumb, { backgroundColor: color, left: `${progress * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  touchArea: { height: 30, justifyContent: 'center', width: '100%' },
  track: { height: 2, borderRadius: 1, overflow: 'hidden' },
  fill: { height: '100%' },
  thumb: { position: 'absolute', width: 10, height: 10, borderRadius: 5, marginLeft: -5 },
});
