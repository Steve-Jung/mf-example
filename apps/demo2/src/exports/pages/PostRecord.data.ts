export interface PostRecordFetchParams {
  id: string
}

export interface PostRecordMeta {
  title: string
  description: string
  ogImage: string
  id: string
}

export interface PostRecordContent {
  categoryName: string
  type2: string
  note: string
  nickName: string
  imageUrl: string
}

export interface PostRecordData {
  meta: PostRecordMeta
  // SEO 본문 SSR용 공개 게시물 정보(캔버스/마커 상태 아님). shell /demo2 쿼리 라우트가
  // 서버 HTML에 게시물 텍스트(카테고리·장소·note·작성자)를 렌더하는 데 사용한다.
  content: PostRecordContent | null
}

// 메타 태그(SEO) 용도로만 쓰는 최소 필드 조회. GET_POST_DETAIL(utils/gql/map.ts)은
// 화면 전체(로그인 상태·좋아요·게시물 상세 필드 등)를 위한 쿼리라 서버 fetchData에는 과하다.
// canvas 좌표/마커 상태처럼 클라이언트에서만 의미있는 값은 여기 담지 않는다.
const POST_RECORD_META_QUERY = `
  query postRecordMeta($id: Int!) {
    post(id: $id) {
      id
      note
      mainImage
      address
      smallAddress
      seaName
      category {
        title
      }
      user {
        nickName
      }
    }
  }
`

interface PostRecordMetaQueryResult {
  post: {
    id: number
    note: string | null
    mainImage: string | null
    address: string | null
    smallAddress: string | null
    seaName: string | null
    category: { title: string } | null
    user: { nickName: string } | null
  } | null
}

const FALLBACK_TITLE = '게시물 기록 - MF Project'

function fallbackData(id: string): PostRecordData {
  return { meta: { title: FALLBACK_TITLE, description: '', ogImage: '', id }, content: null }
}

export const fetchData = async (
  params: PostRecordFetchParams,
): Promise<PostRecordData> => {
  const id = Number(params.id)

  if (!Number.isFinite(id)) {
    return fallbackData(params.id)
  }

  const endpoint = `${process.env.MODERN_PUBLIC_GQL_API_BASE_URL}/graphql`

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-AF-API-KEY': process.env.MODERN_PUBLIC_GQL_API_KEY ?? '',
    },
    body: JSON.stringify({
      query: POST_RECORD_META_QUERY,
      variables: { id },
    }),
  })

  if (!res.ok) {
    return fallbackData(params.id)
  }

  const json = await res.json()
  const post: PostRecordMetaQueryResult['post'] = json?.data?.post ?? null

  if (!post) {
    return fallbackData(params.id)
  }

  const categoryName = post.category?.title || '게시물'
  const type2 = post.address || post.smallAddress || post.seaName || ''
  const nickName = post.user?.nickName || ''

  const title = `${type2} ${categoryName} 게시물 기록${nickName ? ` | ${nickName}` : ''} - MF Project`
    .replace(/\s+/g, ' ')
    .trim()

  const description = (
    post.note || `${type2} ${categoryName} 게시물 기록. MF Project 지도에서 실시간 게시물을 확인하세요.`
  )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 150)

  return {
    meta: {
      title,
      description,
      ogImage: post.mainImage || '',
      id: params.id,
    },
    content: {
      categoryName,
      type2,
      note: post.note || '',
      nickName,
      imageUrl: post.mainImage || '',
    },
  }
}
