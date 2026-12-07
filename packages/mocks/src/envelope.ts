import { HttpResponse } from 'msw';

/** item-api 성공 응답 — 호출부는 status===200 또는 message==='OK' 로 성공을 판정한다 */
export function itemOk<T>(response: T, total?: number) {
  return HttpResponse.json({
    status: 200,
    message: 'OK',
    response,
    ...(total === undefined ? {} : { total }),
  });
}

export function itemError(status: number, message: string) {
  return HttpResponse.json({ status, message }, { status });
}

/** 내부 API `{code, message, data}` 봉투 */
export function apiData<T>(data: T) {
  return HttpResponse.json({ code: 200, message: 'OK', data });
}

/** 검색 API `{total, offset, moreResult, result[]}` 봉투 */
export function searchList<T>(result: T[], offset = 0, limit = result.length) {
  const page = result.slice(offset, offset + limit);
  return HttpResponse.json({
    total: result.length,
    offset,
    moreResult: offset + page.length < result.length,
    result: page,
  });
}

/** 쿼리스트링 offset/limit(또는 page/size) 을 숫자로 읽는다 */
export function readPaging(url: URL, defaultLimit = 20) {
  const n = (k: string) => {
    const v = url.searchParams.get(k);
    return v === null ? undefined : Number(v);
  };
  const limit = n('limit') ?? n('size') ?? n('pageSize') ?? defaultLimit;
  const page = n('page');
  const offset = n('offset') ?? (page !== undefined ? Math.max(page - 1, 0) * limit : 0);
  return { offset, limit };
}
