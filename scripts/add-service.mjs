#!/usr/bin/env node
/**
 * pnpm add-service --name=<name> --port=<port>
 *
 * 새 MF remote 서비스를 자동으로 스캐폴딩합니다:
 *   1. apps/{name}/ 디렉토리 + 기본 파일 생성 (scripts/templates/app/ 기반)
 *   2. apps/shell/src/routes/{name}/$.tsx stub 생성
 *   3. packages/service-registry/src/index.ts 업데이트
 *   4. packages/service-registry/src/route-paths.ts 업데이트
 *   5. apps/shell/src/components/ServiceOutlet.tsx 업데이트
 *   6. apps/shell/src/mf-types.d.ts 업데이트
 *   7. package.json scripts 업데이트
 *
 * 공통 라이브러리/shared 모듈 변경은 다음 한 곳만 수정:
 *   - 라이브러리 버전: pnpm-workspace.yaml (catalog:)
 *   - MF shared 모듈:  packages/federation-config/src/index.ts
 *   - boilerplate 파일: scripts/templates/app/
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'fs';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

// ─── Argument parsing ─────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const get = key => args.find(a => a.startsWith(`--${key}=`))?.split('=')[1];

const nameRaw = get('name');
const portStr = get('port');

if (!nameRaw || !portStr) {
  console.error('사용법: pnpm add-service --name=<name> --port=<port>');
  console.error('예시:   pnpm add-service --name=marketplace --port=3003');
  process.exit(1);
}

const port = parseInt(portStr, 10);
if (isNaN(port) || port < 1000 || port > 65535) {
  console.error('포트 번호가 유효하지 않습니다 (1000–65535)');
  process.exit(1);
}

// ─── Derived names ────────────────────────────────────────────────────────────
const kebab = nameRaw.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pascal = kebab.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join('');
const camel  = pascal.charAt(0).toLowerCase() + pascal.slice(1);

const serviceName    = `${camel}Service`;
const componentName  = `${pascal}App`;
const envVar         = `MF_${kebab.toUpperCase().replace(/-/g, '_')}_URL`;
const packageName    = `@mf-project/${kebab}`;
const routePrefix    = `/${kebab}`;

// ─── Paths ────────────────────────────────────────────────────────────────────
const APP_DIR        = resolve(ROOT, 'apps', kebab);
const TEMPLATE_DIR   = resolve(__dirname, 'templates/app');
const REGISTRY_FILE  = resolve(ROOT, 'packages/service-registry/src/index.ts');
const ROUTE_PATHS_FILE = resolve(ROOT, 'packages/service-registry/src/route-paths.ts');
const SERVICE_OUTLET = resolve(ROOT, 'apps/shell/src/components/ServiceOutlet.tsx');
const MF_TYPES_FILE  = resolve(ROOT, 'apps/shell/src/mf-types.d.ts');
const ROOT_PKG_FILE  = resolve(ROOT, 'package.json');
const SHELL_ROUTE    = resolve(ROOT, `apps/shell/src/routes/${kebab}/$.tsx`);

// ─── Guard ────────────────────────────────────────────────────────────────────
if (existsSync(APP_DIR)) {
  console.error(`❌  apps/${kebab} 이미 존재합니다.`);
  process.exit(1);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const TOKENS = {
  __KEBAB__:          kebab,
  __PASCAL__:         pascal,
  __CAMEL__:          camel,
  __SERVICE_NAME__:   serviceName,
  __COMPONENT_NAME__: componentName,
  __PORT__:           String(port),
  __ROUTE_PREFIX__:   routePrefix,
  __PACKAGE_NAME__:   packageName,
  __ENV_VAR__:        envVar,
};

const subst = str =>
  Object.entries(TOKENS).reduce((acc, [k, v]) => acc.replaceAll(k, v), str);

function createFile(filePath, content) {
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, content, 'utf-8');
  console.log(`  ✅  created  ${filePath.replace(ROOT + '/', '')}`);
}

function modifyFile(filePath, label, transform) {
  const original = readFileSync(filePath, 'utf-8');
  const updated  = transform(original);
  if (updated === original) {
    console.warn(`  ⚠️   ${label} — 마커를 찾지 못해 변경되지 않았습니다.`);
    return;
  }
  writeFileSync(filePath, updated, 'utf-8');
  console.log(`  ✅  updated  ${filePath.replace(ROOT + '/', '')}`);
}

function walkTemplate(srcDir, destDir) {
  for (const entry of readdirSync(srcDir)) {
    const srcPath  = join(srcDir, entry);
    const destPath = join(destDir, subst(entry));
    if (statSync(srcPath).isDirectory()) {
      walkTemplate(srcPath, destPath);
    } else {
      createFile(destPath, subst(readFileSync(srcPath, 'utf-8')));
    }
  }
}

// ─── 1. Create app directory from template ────────────────────────────────────
console.log(`\n🚀  apps/${kebab} 생성 중...\n`);
walkTemplate(TEMPLATE_DIR, APP_DIR);

// ─── 2. Shell route stub ──────────────────────────────────────────────────────
console.log(`\n🔗  Shell 라우트 stub 생성 중...\n`);

createFile(SHELL_ROUTE, subst(`/**
 * Modern.js 파일 라우팅이 __ROUTE_PREFIX__/* 경로를 매칭하도록 하는 stub.
 * 실제 렌더링은 layout.tsx의 ServiceOutlet(keep-alive)에서 처리.
 */
export default function __PASCAL__RoutePlaceholder() {
  return null;
}
`));

// ─── 3. Update service-registry ───────────────────────────────────────────────
console.log(`\n📦  service-registry 업데이트 중...\n`);

modifyFile(REGISTRY_FILE, 'service-registry/src/index.ts', content => {
  content = content.replace(
    /^export type ServiceKey = (.+);$/m,
    (_, keys) => {
      const existing = keys.replace(/'/g, '').split(' | ').map(k => k.trim());
      if (existing.includes(kebab)) return _;
      return `export type ServiceKey = ${[...existing, kebab].map(k => `'${k}'`).join(' | ')};`;
    },
  );

  const newEntry = `  {
    name: '${serviceName}',
    key: '${kebab}',
    routePrefix: '${routePrefix}',
    port: ${port},
    envVar: '${envVar}',
    exposeComponent: '${componentName}',
    fullHeight: false,
  },`;

  return content.replace('  // [add-service]', `${newEntry}\n  // [add-service]`);
});

// ─── 4. Update route-paths.ts ─────────────────────────────────────────────────
console.log(`\n🗺️   route-paths.ts 업데이트 중...\n`);

modifyFile(ROUTE_PATHS_FILE, 'route-paths.ts', content =>
  content.replace(
    '  // [add-service-paths]',
    `  '${kebab}': ['${routePrefix}'],\n  // [add-service-paths]`,
  ),
);

// ─── 5. Update ServiceOutlet ──────────────────────────────────────────────────
console.log(`\n🔌  ServiceOutlet 업데이트 중...\n`);

modifyFile(SERVICE_OUTLET, 'ServiceOutlet.tsx', content =>
  content.replace(
    '  // ↑ add-service 스크립트 자동 추가',
    `  '${kebab}': lazy(() => import('${serviceName}/${componentName}')),\n  // ↑ add-service 스크립트 자동 추가`,
  ),
);

// ─── 6. Update mf-types.d.ts ─────────────────────────────────────────────────
console.log(`\n📝  mf-types.d.ts 업데이트 중...\n`);

modifyFile(MF_TYPES_FILE, 'mf-types.d.ts', content =>
  content.replace(
    '// [add-service-types]\n',
    `declare module '${serviceName}/${componentName}' {\n  const Component: React.ComponentType;\n  export default Component;\n}\n// [add-service-types]\n`,
  ),
);

// ─── 7. Update root package.json scripts ─────────────────────────────────────
console.log(`\n📜  package.json 스크립트 업데이트 중...\n`);

modifyFile(ROOT_PKG_FILE, 'package.json', content => {
  const pkg = JSON.parse(content);

  pkg.scripts.dev = pkg.scripts.dev.replace(
    /lsof -ti:([\d,]+)/,
    (_, ports) => {
      const list = ports.split(',').map(Number);
      if (!list.includes(port)) list.push(port);
      return `lsof -ti:${list.join(',')}`;
    },
  );

  pkg.scripts[`dev:${kebab}`]   = `lsof -ti:${port} 2>/dev/null | xargs kill -9 2>/dev/null; turbo dev --filter=${packageName}`;
  pkg.scripts[`build:${kebab}`] = `turbo build --filter=${packageName}`;
  return JSON.stringify(pkg, null, 2) + '\n';
});

// ─── Done ─────────────────────────────────────────────────────────────────────
console.log(`
✅  완료! 다음 단계:

  1. pnpm install              ← 새 패키지 workspace 링크
  2. pnpm dev:${kebab.padEnd(Math.max(kebab.length, 10))}    ← 단독 실행 → http://localhost:${port}
  3. pnpm dev                  ← 전체 실행 후 /${kebab} 접속

  개발 시작: apps/${kebab}/src/ 에서 페이지 추가
`);
