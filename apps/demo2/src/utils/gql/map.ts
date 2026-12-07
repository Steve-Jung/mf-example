import { gql } from '@apollo/client';

export const GET_POST_DETAIL = gql`
  query post($id: Int!, $userId: Int) {
    post(id: $id, userId: $userId) {
      accuseCount
      id
      auditStatus
      isMyClap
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

export const GET_FILTER_FISHES = gql`
  query searchCategoryByMapFilter {
    season: searchCategoryByMapFilter(type: "season-all") {
      id
      title
      targetCategoryImage
    }
    sea: searchCategoryByMapFilter(type: "sea") {
      id
      title
      targetCategoryImage
    }
    freshwater: searchCategoryByMapFilter(type: "freshwater") {
      id
      title
      targetCategoryImage
    }
  }
`;

export const SEARCH_CATEGORY = gql`
  query searchCategory($keyword: String!, $offset: Int!, $limit: Int!) {
    searchCategory(keyword: $keyword, offset: $offset, limit: $limit) {
      total
      offset
      result {
        id
        title
        targetCategoryImage
        mainImage
        locationType
      }
    }
  }
`;

export const AVAILABLE_CATEGORY = gql`
  query availableCategory($address: String!, $seaName: String) {
    availableCategory(address: $address, seaName: $seaName) {
      total
      result {
        id
        title
        targetCategoryImage
        mainImage
        locationType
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
            }
            parent {
              id
              user {
                id
                nickName
                profileImage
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
          }
          parent {
            id
            user {
              id
              nickName
              profileImage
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

export const CREATE_POST = gql`
  mutation CreatePost($createPostInput: CreatePostInput!) {
    createPost(createPostInput: $createPostInput) {
      id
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
      id
      comment
      image
      createdAt
      updatedAt
      parent {
        id
        comment
        image
        createdAt
        updatedAt
        user {
          id
          nickName
          profileImage
        }
      }
      user {
        id
        nickName
        profileImage
      }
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
export const CREATE_POST_HIDING = gql`
  mutation CreatePostHiding($postId: Int!, $userId: Int!) {
    createPostHiding(postId: $postId, userId: $userId) {
      id
    }
  }
`;

/** 유저 팔로우 — userId가 나, followingUserId가 대상 */
export const USER_FOLLOW = gql`
  mutation UserFollow($followingUserId: Int!, $userId: Int!) {
    follow(followingUserId: $followingUserId, userId: $userId) {
      id
    }
  }
`;

/** 유저 팔로우 취소 */
export const USER_UNFOLLOW = gql`
  mutation UserUnfollow($followingUserId: Int!, $userId: Int!) {
    unfollow(followingUserId: $followingUserId, userId: $userId)
  }
`;

/** 사용자 차단 */
/** 게시물 삭제 — 본인 게시물만 가능 */
export const DELETE_POST = gql`
  mutation DeletePost($deletePostId: Int!) {
    deletePost(id: $deletePostId)
  }
`;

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
