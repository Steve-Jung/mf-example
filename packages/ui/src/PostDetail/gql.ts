import { gql } from '@apollo/client';

export const GET_POST_DETAIL = gql`
  query post($id: Int!, $userId: Int) {
    post(id: $id, userId: $userId) {
      accuseCount
      id
      auditStatus
      isMyClap
      postClapsResult {
        total
      }
      postCommentsResult {
        displayTotal
      }
      mainImage
      images
      note
      categorySize
      categoryWeight
      categoryCount
      address
      smallAddress
      seaName
      seaNameDetail
      spotName
      spotNameDetail
      latitude
      longitude
      isHorizontal
      hashtags
      honeyTipType
      honeyTipDetail
      honeyTipImages
      locationType
      locationDetail
      locationEtc
      catchMethodType
      catchMethodDetail
      catchMethodEtc
      catchDate
      liveBaitKind
      liveBaitKindEtc
      liveBaitType
      liveBaitTypeEtc
      pasteBait
      pasteBaitEtc
      lureKind
      lureType
      lureTypeEtc
      lureColor
      lureKindEtc
      etcBait
      isCleaning
      isMyMapBookmark
      isReleasedByClosedSeason
      isReleasedByLimitedSize
      isWeeklyBest
      isHallOfFame
      isPick2
      mapCaptureImage
      type1Name
      type1Id
      placeName
      placeId
      partnerProductId
      createdAt
      user {
        id
        nickName
        profileImage
        isDelete
        isDelete
        isMyFollowing
      }
      category {
        id
        title
        ordoName
        nameAlias
        familiaName
        categoryProhibit {
          startCloseSeason
          endCloseSeason
          limitedSize
        }
        categoryCooking
        categoryFeature
        nameScientific
        targetCategoryImage
        itemBookId
      }
      hasVoteResult
      weatherShot {
        weather
      }
    }
  }
`;

export const GET_POST_COMMENTS = gql`
  query PostComments(
    $limit: Int!
    $offset: Int!
    $where: PostCommentsResultInput!
    $nestedCommentOption: NestedCommentsOptionInput!
  ) {
    postComments(
      where: $where
      offset: $offset
      nestedCommentOption: $nestedCommentOption
      limit: $limit
    ) {
      displayTotal
      offset
      total
      result {
        id
        comment
        createdAt
        updatedAt
        image
        linkCommentId
        linkUserId
        parentId
        isHidden
        isDelete
        isCommentPick
        post {
          id
        }
        user {
          id
          nickName
          profileImage
          isDelete
        }
        nestedCommentsResult {
          displayTotal
          offset
          total
          result {
            id
            image
            comment
            createdAt
            updatedAt
            parentId
            linkUserId
            linkCommentId
            parentId
            post {
              id
            }
            user {
              id
              nickName
              profileImage
              isDelete
            }
            parent {
              id
              user {
                id
                nickName
                profileImage
                isDelete
              }
            }
            isCommentPick
            isDelete
            isHidden
          }
        }
      }
    }
  }
`;

export const GET_POST_COMMENT = gql`
  query PostComment($postCommentId: Int!) {
    postComment(id: $postCommentId) {
      id
      comment
      createdAt
      updatedAt
      image
      linkCommentId
      linkUserId
      parentId
      isHidden
      isDelete
      isCommentPick
      post {
        id
      }
      user {
        id
        nickName
        profileImage
        isDelete
      }
      nestedCommentsResult {
        displayTotal
        offset
        total
        result {
          id
          image
          comment
          createdAt
          updatedAt
          parentId
          linkUserId
          linkCommentId
          parentId
          post {
            id
          }
          user {
            id
            nickName
            profileImage
            isDelete
          }
          parent {
            id
            user {
              id
              nickName
              profileImage
              isDelete
            }
          }
          isCommentPick
          isDelete
          isHidden
        }
      }
    }
  }
`;

export const CREATE_POST_COMMENT = gql`
  mutation CreatePostComment(
    $createPostCommentInput: CreatePostCommentInput!
  ) {
    createPostComment(
      createPostCommentInput: $createPostCommentInput
    ) {
      # 서버가 user·post·nestedCommentsResult를 null로 내려주므로 선택하면 안 된다 —
      # 캐시의 해당 댓글 엔티티가 null로 덮여 목록 렌더가 터진다. 작성자는 로그인 사용자다.
      id
      comment
      createdAt
      parentId
    }
  }
`;

export const UPDATE_POST_COMMENT = gql`
  mutation UpdatePostComment(
    $updatePostCommentInput: UpdatePostCommentInput!
  ) {
    updatePostComment(
      updatePostCommentInput: $updatePostCommentInput
    )
  }
`;

export const DELETE_POST_COMMENT = gql`
  mutation DeletePostComment($deletePostCommentId: Int!) {
    deletePostComment(id: $deletePostCommentId)
  }
`;

/** 게시물 신고 — note엔 신고 사유의 설명문(또는 직접입력 텍스트)을 그대로 전송 */

/** 게시물 신고 — note엔 신고 사유의 설명문(또는 직접입력 텍스트)을 그대로 전송 */
export const CREATE_POST_ACCUSE = gql`
  mutation CreatePostAccuse(
    $postId: Int!
    $note: String!
    $userId: Int!
  ) {
    createPostAccuse(
      postId: $postId
      note: $note
      userId: $userId
    ) {
      id
    }
  }
`;

/** 게시물 게시글 숨기기 — 신고자 본인에게만 즉시 반영(서버가 목록에서 제외) */

/** 게시물 게시글 숨기기 — 신고자 본인에게만 즉시 반영(서버가 목록에서 제외) */
export const CREATE_POST_HIDING = gql`
  mutation CreatePostHiding($postId: Int!, $userId: Int!) {
    createPostHiding(postId: $postId, userId: $userId) {
      id
    }
  }
`;

/** 유저 팔로우 — userId가 나, followingUserId가 대상 */

/** 유저 팔로우 — userId가 나, followingUserId가 대상 */
export const USER_FOLLOW = gql`
  mutation UserFollow($followingUserId: Int!, $userId: Int!) {
    follow(followingUserId: $followingUserId, userId: $userId) {
      id
    }
  }
`;

/** 유저 팔로우 취소 */

/** 유저 팔로우 취소 */
export const USER_UNFOLLOW = gql`
  mutation UserUnfollow($followingUserId: Int!, $userId: Int!) {
    unfollow(followingUserId: $followingUserId, userId: $userId)
  }
`;

/** 게시물 삭제 — 본인 게시물만 가능 */

/** 게시물 삭제 — 본인 게시물만 가능 */
export const DELETE_POST = gql`
  mutation DeletePost($deletePostId: Int!) {
    deletePost(id: $deletePostId)
  }
`;

/** 게시물 수정 */

/** 게시물 수정 */
export const UPDATE_POST = gql`
  mutation UpdatePost(
    $updatePostId: Int!
    $updatePostInput: UpdatePostInput!
  ) {
    updatePost(
      id: $updatePostId
      updatePostInput: $updatePostInput
    ) {
      id
    }
  }
`;

// 즐겨찾기 목록은 type 기반으로 조회한다.
// folderId를 더 이상 사용하지 않으므로 mapBookmarkFolder 서브필드는 select하지 않는다.
export const MAP_BOOKMARKS = gql`
  query MapBookmarks(
    $limit: Int
    $offset: Int
    $where: MapBookmarksWhereInput
  ) {
    mapBookmarks(limit: $limit, offset: $offset, where: $where) {
      offset
      total
      result {
        id
        type
        postId
        spotBoundaryId
        placeId
        liveId
        storeId
        latitude
        longitude
        title
        address
      }
    }
  }
`;

// 북마크 생성 — folderId 없음(기본 폴더 저장). type + 엔티티별 id 필드로 구분.

// 북마크 생성 — folderId 없음(기본 폴더 저장). type + 엔티티별 id 필드로 구분.
export const MAP_BOOKMARK_CREATE = gql`
  mutation MapBookmarkCreate($createInput: CreateMapBookmarkInput!) {
    mapBookmarkCreate(createInput: $createInput) {
      id
    }
  }
`;

// 북마크 삭제 — postId/spotBoundaryId는 엔티티 id로 직접 삭제 가능, 그 외(type1/live/store)는
// 북마크 자체의 id로만 삭제 가능(스키마에 placeId/liveId/storeId 삭제 인자가 없음).

// 북마크 삭제 — postId/spotBoundaryId는 엔티티 id로 직접 삭제 가능, 그 외(type1/live/store)는
// 북마크 자체의 id로만 삭제 가능(스키마에 placeId/liveId/storeId 삭제 인자가 없음).
export const MAP_BOOKMARK_DELETE = gql`
  mutation MapBookmarkDelete(
    $userId: Int!
    $postId: Int
    $spotBoundaryId: Int
    $id: Int
    $partnerProductId: Int
  ) {
    mapBookmarkDelete(
      userId: $userId
      postId: $postId
      spotBoundaryId: $spotBoundaryId
      id: $id
      partnerProductId: $partnerProductId
    )
  }
`;

/** 게시물 응원(clap) 토글 — 목록 카드와 상세가 공유한다 */
export const CREATE_POST_CLAP = gql`
  mutation CreatePostClap(
    $createPostClapInput: CreatePostClapInput!
  ) {
    createPostClap(createPostClapInput: $createPostClapInput) {
      id
    }
  }
`;

export const DELETE_POST_CLAP = gql`
  mutation DeletePostClap(
    $deletePostClapInput: DeletePostClapInput!
  ) {
    deletePostClap(deletePostClapInput: $deletePostClapInput)
  }
`;

/** 댓글 신고 — note는 신고 사유 텍스트(게시물 신고와 동일한 사유 목록을 쓴다) */
export const CREATE_POST_COMMENT_ACCUSE = gql`
  mutation CreatePostCommentAccuse(
    $postCommentId: Int!
    $note: String!
    $userId: Int!
  ) {
    createPostCommentAccuse(
      postCommentId: $postCommentId
      note: $note
      userId: $userId
    ) {
      id
    }
  }
`;

/** 댓글 숨기기 — 되돌리려면 서버에 해제 뮤테이션 추가가 선행돼야 한다 */
export const CREATE_POST_COMMENT_HIDING = gql`
  mutation CreatePostCommentHiding(
    $postCommentId: Int!
    $userId: Int!
  ) {
    createPostCommentHiding(
      postCommentId: $postCommentId
      userId: $userId
    ) {
      id
    }
  }
`;

/**
 * 사용자 간 차단 — `userBlockCreate`는 리졸버 설명이 '[admin] 제재 등록'인 관리자 전용이라
 * 일반 사용자 차단에는 이 오퍼레이션을 써야 한다(네이티브 앱도 동일하게 쓴다).
 */
export const CREATE_USER_EXCLUSION = gql`
  mutation CreateUserExclusion($excludedUserId: Int!, $userId: Int!) {
    createUserExclusion(excludedUserId: $excludedUserId, userId: $userId) {
      id
    }
  }
`;

export const DELETE_USER_EXCLUSION = gql`
  mutation DeleteUserExclusion($excludedUserId: Int!, $userId: Int!) {
    deleteUserExclusion(excludedUserId: $excludedUserId, userId: $userId)
  }
`;
