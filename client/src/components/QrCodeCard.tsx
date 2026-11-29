import React, { useMemo } from 'react';
import { encode } from 'uqr';

interface QrCodeCardProps {
  value: string;
  size?: number;
}

export const QrCodeCard: React.FC<QrCodeCardProps> = ({ value, size = 172 }) => {
  const { modules, count } = useMemo(() => {
    const result = encode(value, { ecc: 'M', border: 2 });
    return {
      modules: result.data,
      count: result.size
    };
  }, [value]);

  const rects = useMemo(() => {
    const cells: React.ReactElement[] = [];
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (modules[y][x]) {
          cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#111111" />);
        }
      }
    }
    return cells;
  }, [modules, count]);

  return (
    <div className="inline-flex items-center justify-center p-3 rounded-[8px] bg-[#ffffff] border-[1.5px] border-ink">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${count} ${count}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={value}
      >
        <rect width={count} height={count} fill="#ffffff" />
        {rects}
      </svg>
    </div>
  );
};
