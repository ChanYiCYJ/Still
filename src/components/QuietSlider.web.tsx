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
  return (
    <input
      type="range"
      aria-label={accessibilityLabel}
      min={minimumValue}
      max={maximumValue}
      step={step || 'any'}
      value={value}
      onChange={(event: React.ChangeEvent<HTMLInputElement>) => onValueChange(Number(event.target.value))}
      style={{
        width: '100%',
        height: 30,
        margin: 0,
        padding: 0,
        cursor: 'pointer',
        accentColor: color,
        backgroundColor: 'transparent',
        color,
        outlineColor: color,
        outlineOffset: 3,
        borderColor: trackColor,
      }}
    />
  );
}
