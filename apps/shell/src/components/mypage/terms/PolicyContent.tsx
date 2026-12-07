import { SafeHtml } from '@mf-project/ui';

const CONTENT_CLASS = 'af-policy-content';

/** 본문 태그별 규칙이 문서에 한 번은 있어야 시안 톤으로 그려진다 */
function PolicyContentStyle() {
  return (
    <style>{`
      .${CONTENT_CLASS} p { margin: 0 0 8px; }
      /* 서버는 조문 사이를 <p><br></p>로 띄운다 — 시안의 조문 간격 24px(8+8+8)에 맞춘다.
         :has() 미지원 브라우저는 이 규칙만 무시하고 기존 간격으로 남는다 */
      .${CONTENT_CLASS} p:has(> br:only-child) {
        height: 8px;
        line-height: 8px;
      }
      /* 조문 제목이 단독 문단으로 오지 않는 경우가 있어 구조 셀렉터 대신 strong 자체에 건다 */
      .${CONTENT_CLASS} strong { font-weight: 700; color: #363636; }
      .${CONTENT_CLASS} h1,
      .${CONTENT_CLASS} h2,
      .${CONTENT_CLASS} h3,
      .${CONTENT_CLASS} h4 {
        margin: 24px 0 8px;
        font-size: 15px;
        line-height: 17.9px;
        font-weight: 700;
        color: #363636;
      }
      .${CONTENT_CLASS} ul { list-style: disc; padding-left: 18px; }
      .${CONTENT_CLASS} ol { list-style: decimal; padding-left: 18px; }
      .${CONTENT_CLASS} li { margin-bottom: 4px; }
      .${CONTENT_CLASS} table { width: 100%; border-collapse: collapse; }
      .${CONTENT_CLASS} th,
      .${CONTENT_CLASS} td {
        padding: 6px 8px;
        border: 1px solid #E7E7EC;
        text-align: left;
      }
      .${CONTENT_CLASS} hr {
        margin: 20px 0;
        border: 0;
        border-top: 1px solid #E7E7EC;
      }
      .${CONTENT_CLASS} a { color: #6433DF; text-decoration: underline; }
      .${CONTENT_CLASS} .ql-align-center { text-align: center; }
      .${CONTENT_CLASS} .ql-align-right { text-align: right; }
      /* 약관 이미지는 표·도식이라 본문 여백 안에 들어와야 글과 기준선이 맞는다 */
      /* 넓은 화면에서 표가 과하게 늘어나지 않도록 600px에서 멈추고 가운데 정렬한다 */
      /* 서버가 img에 width/height/style을 박아 보내므로 인라인 스타일을 이겨야 한다 */
      .${CONTENT_CLASS} img {
        display: block;
        max-width: min(100%, 600px) !important;
        width: auto !important;
        height: auto !important;
        margin-left: auto !important;
        margin-right: auto !important;
      }
      .${CONTENT_CLASS} figure {
        max-width: min(100%, 600px);
        margin: 16px auto;
      }
    `}</style>
  );
}

/** 좌우 여백은 소비처가 소유한다 — 이미지 확장 규칙이 20px 패딩을 전제로 한다 */
export function PolicyContent({ html }: { html: string }) {
  return (
    <>
      <PolicyContentStyle />
      <SafeHtml
        className={`${CONTENT_CLASS} text-[15px] leading-[17.9px] tracking-[-0.3px] text-[#767676] break-words`}
        html={html}
      />
    </>
  );
}
