import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

interface BeamDropLogoProps {
  size?: number;
}

export const BeamDropLogo: React.FC<BeamDropLogoProps> = ({ size = 34 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Rect x={0.5} y={0.5} width={31} height={31} rx={8} fill="#1a1a18" stroke="#37362f" strokeWidth={1} />
      <Path
        d="M5.5 23.5A13 13 0 1 1 22.5 27.2"
        stroke="#ff5a1f"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M7.6 19.8A9.5 9.5 0 1 1 24.4 19.8"
        stroke="#f4efe3"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M11.5 10.8L15.2 8.5L20 11.4L19.2 14.6L15 16.8L11.5 14.2Z"
        fill="#f4efe3"
      />
      <Path d="M7 25L20.5 16.5L17.5 19.6L7 25Z" fill="#ff5a1f" />
      <Path
        d="M14.2 21.5L18.8 18.6L22.5 21L21.5 24.6L17.2 26.5L13.8 23.8Z"
        fill="#f4efe3"
      />
    </Svg>
  );
};
