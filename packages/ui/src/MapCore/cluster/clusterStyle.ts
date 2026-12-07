const CLUSTER_STYLE_GUIDE = {
  5: { size: 20, color: '1, 182, 254' },
  10: { size: 23, color: '6, 172, 254' },
  15: { size: 26, color: '11, 162, 254' },
  20: { size: 29, color: '16, 153, 254' },
  25: { size: 32, color: '21, 143, 254' },
  30: { size: 35, color: '26, 133, 253' },
  35: { size: 38, color: '32, 124, 253' },
  40: { size: 41, color: '37, 114, 253' },
  45: { size: 44, color: '42, 104, 253' },
  50: { size: 47, color: '47, 94, 253' },
  55: { size: 48, color: '52, 84, 253' },
  60: { size: 49, color: '52, 84, 253' },
  65: { size: 50, color: '63, 65, 253' },
  70: { size: 51, color: '68, 55, 253' },
  75: { size: 52, color: '73, 45, 253' },
};

export const getClusterStyle = (count: number) => {
  const keys = Object.keys(CLUSTER_STYLE_GUIDE).map(Number);
  const closestKey = Math.max(...keys.filter((key) => key <= count));
  return CLUSTER_STYLE_GUIDE[closestKey as keyof typeof CLUSTER_STYLE_GUIDE];
};
