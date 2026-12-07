export {};

declare global {
  interface Window {
    ReactNativeWebView: any;
    AF_SMART_SCRIPT: any;
    X_AF_USER_INFO?: string;
    X_AF_ACCESS_TOKEN?: string;
    X_AF_ACCESS_TOKEN_EXPIRED_TIME?: string;
  }
}
