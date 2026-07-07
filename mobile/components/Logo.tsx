import Svg, { Rect, Line, Circle } from 'react-native-svg';

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 38 38">
      <Rect width="38" height="38" rx="10" fill="#FF5533" />
      <Line x1="11" y1="27" x2="27" y2="11" stroke="white" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
      <Circle cx="11" cy="27" r="4.5" stroke="white" strokeWidth="2.5" fill="none" />
      <Circle cx="27" cy="11" r="5.5" fill="white" />
      <Circle cx="27" cy="11" r="2.5" fill="#FF5533" />
    </Svg>
  );
}
