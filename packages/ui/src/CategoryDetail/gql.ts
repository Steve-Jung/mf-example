import { gql } from '@apollo/client';

// operationName이 packages/api-client의 AUTH_REQUIRED_KEYWORDS와 부분매칭되면 안 된다 —
// 도감은 비로그인 사용자도 열려야 하므로 X-AF-API-KEY만으로 조회한다.
export const GET_CATEGORY_DETAIL = gql`
  query CategoryDetail($id: Int!) {
    category(id: $id) {
      id
      title
      nameAlias
      nameScientific
      nameEn
      nameJn
      ordoName
      familiaName
      size
      bodyColor
      breedSeason
      location
      lifeStyle
      distribution
      feed
      endangeredSpecies
      mainImage
      images
      wikipediaDetail
      doosanDetail
    }
  }
`;
