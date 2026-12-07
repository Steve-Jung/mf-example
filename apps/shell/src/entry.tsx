import { createRoot } from '@modern-js/runtime/react';
import { render } from '@modern-js/runtime/browser';
import { startMockWorker } from '@mf-project/mocks/browser';

const ModernRoot = createRoot();

// 첫 API 요청보다 목업 워커가 먼저 떠 있어야 한다
startMockWorker().finally(() => render(<ModernRoot />));
