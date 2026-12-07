import path from 'path';
import { existsSync, readFileSync } from 'fs';

/**
 * `.env.{APP_ENV}.now` 를 process.env 로 읽는다(이미 있는 값은 덮지 않음).
 * modern.config 의 define 이 이 값을 번들에 넣으므로 config 최상단에서 호출해야 한다.
 */
export function loadEnvFile(cwd: string = process.cwd()): string {
  const mode = process.env.APP_ENV || process.env.NODE_ENV || 'development';
  const envFile = path.resolve(cwd, `.env.${mode}.now`);
  if (!existsSync(envFile)) return mode;
  readFileSync(envFile, 'utf-8')
    .split('\n')
    .forEach((line) => {
      const m = line.match(/^\s*([^#\s=][^=]*?)\s*=\s*(.*)$/);
      if (!m) return;
      const [, k, v] = m;
      if (!(k in process.env)) process.env[k] = v.replace(/^(['"])(.*)\1$/, '$2');
    });
  return mode;
}
