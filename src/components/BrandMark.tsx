import Svg, { Circle, Path } from 'react-native-svg';

type Props = {
  size?: number;
  color?: string;
};

/**
 * Still symbol: a quiet ring holding a low horizon line.
 * The ring is space and time; the horizon is the pause inside a breath.
 */
export function BrandMark({ size = 20, color = '#202522' }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 72 72" accessibilityLabel="Still">
      <Circle cx={36} cy={36} r={23} fill="none" stroke={color} strokeWidth={3.6} />
      <Path
        d="M25.5 46.4C31 45.2 41 45.2 46.5 46.4"
        fill="none"
        stroke={color}
        strokeWidth={3.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}
