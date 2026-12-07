import createDOMPurify, { DOMPurify as DOMPurifyType } from 'dompurify';
import React, { useMemo } from 'react';
import { ALLOWED_IFRAME_HOSTS } from './safe-html.config';
import { IFRAME_ALLOW } from './safe-html.config';
import { IFRAME_SANDBOX } from './safe-html.config';

declare const require: (id: string) => any; // webpack/Node.js runtime require

function createPurify(): DOMPurifyType {
  if (typeof window !== 'undefined') {
    return createDOMPurify(window);
  }
  const { parseHTML } = require('linkedom');
  const { window: serverWindow } = parseHTML('<!DOCTYPE html><html></html>');
  return createDOMPurify(serverWindow);
}

const DOMPurify = createPurify();

DOMPurify.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName !== 'iframe') return;
  const el = node as HTMLIFrameElement;
  const src = el.getAttribute('src') ?? '';
  try {
    const url = new URL(src);
    if (url.protocol !== 'https:' || !ALLOWED_IFRAME_HOSTS.has(url.hostname)) {
      node.parentNode?.removeChild(node);
      return;
    }
  } catch {
    node.parentNode?.removeChild(node);
    return;
  }
  el.setAttribute('sandbox', IFRAME_SANDBOX);
  el.setAttribute('allow', IFRAME_ALLOW);
  el.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
});

// 본문이 화면을 덮으려면 흐름에서 빠져나와야 한다 — 이 선언들만 걷어내면 덮개가 성립하지 않는다
const UNSAFE_CSS_DECLARATION =
  /(^|;)\s*(position|z-index|pointer-events)\s*:[^;]*/gi;

DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
  if (
    node.nodeName === 'A' &&
    data.attrName === 'target' &&
    data.attrValue === '_blank'
  ) {
    (node as HTMLAnchorElement).setAttribute('rel', 'noopener noreferrer');
  }
  if (data.attrName === 'style') {
    data.attrValue = data.attrValue.replace(UNSAFE_CSS_DECLARATION, '');
  }
});

interface SafeHtmlProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  'dangerouslySetInnerHTML'
> {
  html: string;
  as?: 'div' | 'span' | 'section' | 'article';
  /** 임베드를 실제로 쓰는 본문만 켠다 — 켜려면 화이트리스트 확정이 선행돼야 한다 */
  allowIframe?: boolean;
}

export function SafeHtml({
  html,
  as: Tag = 'div',
  allowIframe = false,
  ...rest
}: SafeHtmlProps) {
  const clean = useMemo(
    () =>
      DOMPurify.sanitize(html ?? '', {
        ...(allowIframe ? { ADD_TAGS: ['iframe'] } : null),
        // style 태그는 본문 밖 화면까지 바꾸고, 폼 요소는 본문 안에서 입력을 받아 밖으로 보낸다
        FORBID_TAGS: ['style', 'form', 'input', 'button', 'select', 'textarea'],
        ADD_ATTR: [
          'allow',
          'allowfullscreen',
          'frameborder',
          'scrolling',
          'target',
          'sandbox',
          'referrerpolicy',
        ],
      }),
    [html, allowIframe],
  );

  return <Tag {...rest} dangerouslySetInnerHTML={{ __html: clean }} />;
}
