import os from 'os';

export const getLocalIPv4 = (): string => {
  // DEV_HOST_IP 환경변수 우선 (VPN/Docker 등 자동 감지가 잘못된 IP를 선택할 때 명시 override)
  if (process.env.DEV_HOST_IP) return process.env.DEV_HOST_IP;

  for (const iface of Object.values(os.networkInterfaces())) {
    for (const addr of iface || []) {
      if (
        addr.family === 'IPv4' &&
        !addr.internal &&
        /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(addr.address)
      ) {
        return addr.address;
      }
    }
  }
  return 'localhost';
};
