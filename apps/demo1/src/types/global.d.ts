export {};

declare module '*.png' {
  const src: string;
  export default src;
}

declare module '*.svg' {
  const src: string;
  export default src;
}

declare module '*.gif' {
  const src: string;
  export default src;
}

declare module '*.webp' {
  const src: string;
  export default src;
}

declare module '*.jpg' {
  const src: string;
  export default src;
}

declare module '*.css';

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    ReactNativeWebView: any;
    ChannelIO?: IChannelIO;
    ChannelIOInitialized?: boolean;
    X_AF_USER_INFO: string;
    X_AF_ACCESS_TOKEN: string;
    X_AF_ACCESS_TOKEN_EXPIRED_TIME: string;
    wcs: any;
  }

  interface FileInfo {
    file_id: number;
    org_name: string;
    path: string;
  }

  interface Coord {
    lat: number;
    lng: number;
  }

  interface DateList {
    reservation_dt: string;
    is_available: boolean;
  }

  interface CategoryList {
    category_idx: number;
    name: string;
  }

  interface CodeList {
    code: string;
    code_name: string;
    params?: any;
  }
}
