import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { encode } from 'uqr';
import { useTheme } from '../themeContext';

interface QrCodeCardProps {
  value: string;
  size?: number;
}

export const QrCodeCard: React.FC<QrCodeCardProps> = ({ value, size = 172 }) => {
  const { colors } = useTheme();
  const { modules, count } = useMemo(() => {
    const res = encode(value, { ecc: 'M', border: 2 });
    return {
      modules: res.data,
      count: res.size
    };
  }, [value]);

  const rects = useMemo(() => {
    const out: React.ReactElement[] = [];
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (modules[y][x]) {
          out.push(<Rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#111111" />);
        }
      }
    }
    return out;
  }, [modules, count]);

  return (
    <View style={[styles.frame, { borderColor: colors.border }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${count} ${count}`}>
        <Rect width={count} height={count} fill="#ffffff" />
        {rects}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  frame: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1.5
  }
});
