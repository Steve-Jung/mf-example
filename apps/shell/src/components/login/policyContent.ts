/**
 * 약관 본문에 실제로 보여줄 내용이 있는지 판단한다.
 *
 * 서버가 내려주는 content는 Quill 에디터 HTML이라 내용이 없어도 `<p> </p>` 같은
 * 빈 껍데기가 온다. 응답의 `hasDetail` 필드는 실제 본문 유무와 어긋나는 경우가 있어
 * (본문이 6KB인 위치기반이용약관도 false) 신뢰하지 않는다.
 */
export function hasPolicyDetail(content: string | null | undefined): boolean {
  if (!content) return false;
  if (/<(img|iframe|video)\b/i.test(content)) return true;
  return (
    content
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/ /g, ' ')
      .trim().length > 0
  );
}
