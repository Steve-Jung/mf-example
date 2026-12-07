import { useRef } from 'react';

const DIRECTION_ANGLE: Record<string, number> = {
  북풍: 0,
  북북동풍: 22.5,
  북동풍: 45,
  동북동풍: 67.5,
  동풍: 90,
  동남동풍: 112.5,
  남동풍: 135,
  남남동풍: 157.5,
  남풍: 180,
  남남서풍: 202.5,
  남서풍: 225,
  서남서풍: 247.5,
  서풍: 270,
  서북서풍: 292.5,
  북서풍: 315,
  북북서풍: 337.5,
};

interface IcWindDirectionProps {
  direction: string;
  size?: number;
  fill?: string;
}
