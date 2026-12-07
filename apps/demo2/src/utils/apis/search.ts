import AFAxios from '../axios';
import {
  SpotSearchResponse,
  SearchPostResponse,
  SearchPostsBySpotResponse,
  SearchMapSpotResponse,
  SearchMapResponse,
} from '@/types/map';
import { SearchMapByParkingLotOutput } from '@/types/map';
import { SearchMapLiveResponse } from '@/types/map';
import { SearchMapStoreResponse } from '@/types/store';

export const getSearchMap = async (searchParams: URLSearchParams) => {
  try {
    // 정식 경로는 /search/map/posts 다 (userId 필드 포함)
    const requestUrl = `/search/map/posts?${searchParams.toString()}`;
    const { data } = await AFAxios.get<SearchMapResponse>(requestUrl, {
      baseURL:
        process.env.MODERN_PUBLIC_SEARCH_MAP_API_BASE_URL ||
        process.env.MODERN_PUBLIC_GQL_API_BASE_URL,
      headers: {
        'X-AF-API-KEY':
          process.env.MODERN_PUBLIC_SEARCH_MAP_API_KEY ||
          process.env.MODERN_PUBLIC_GQL_API_KEY,
      },
    });
    return data;
  } catch (err) {
    console.error('getSearchMap error ==>', err);
  }
};

export const getSearchSpots = async (searchParams: URLSearchParams) => {
  try {
    const requestUrl = `/search/spots?${searchParams.toString()}`;
    const { data } = await AFAxios.get<SpotSearchResponse>(requestUrl, {
      baseURL:
        process.env.MODERN_PUBLIC_SEARCH_MAP_API_BASE_URL ||
        process.env.MODERN_PUBLIC_GQL_API_BASE_URL,
      headers: {
        'X-AF-API-KEY':
          process.env.MODERN_PUBLIC_SEARCH_MAP_API_KEY ||
          process.env.MODERN_PUBLIC_GQL_API_KEY,
      },
    });
    return data;
  } catch (err) {
    console.error('getSearchSpots error ==>', err);
  }
};

export const getSearchPosts = async (ids: string) => {
  try {
    const params = new URLSearchParams({ ids });
    const requestUrl = `/search/posts?${params.toString()}`;
    const { data } = await AFAxios.get<SearchPostResponse>(requestUrl);
    return data;
  } catch (err) {
    console.error('getSearchPosts error ==>', err);
  }
};

export const getSearchPostsBySpot = async (
  spotId: string | number,
) => {
  try {
    const params = new URLSearchParams({
      spotId: String(spotId),
    });
    const requestUrl = `/search/posts-by-spot?${params.toString()}`;
    const { data } = await AFAxios.get<SearchPostsBySpotResponse>(
      requestUrl,
      {
        baseURL:
          process.env.MODERN_PUBLIC_SEARCH_MAP_API_BASE_URL ||
          process.env.MODERN_PUBLIC_GQL_API_BASE_URL,
        headers: {
          'X-AF-API-KEY':
            process.env.MODERN_PUBLIC_SEARCH_MAP_API_KEY ||
            process.env.MODERN_PUBLIC_GQL_API_KEY,
        },
      },
    );
    return data;
  } catch (err) {
    console.error('getSearchPostsBySpot error ==>', err);
  }
};

export const getSearchMapSpots = async (
  searchParams: URLSearchParams,
) => {
  try {
    const requestUrl = `/search/map/spots?${searchParams.toString()}`;
    const { data } = await AFAxios.get<SearchMapSpotResponse>(
      requestUrl,
      {
        baseURL:
          process.env.MODERN_PUBLIC_SEARCH_MAP_API_BASE_URL ||
          process.env.MODERN_PUBLIC_GQL_API_BASE_URL,
        headers: {
          'X-AF-API-KEY':
            process.env.MODERN_PUBLIC_SEARCH_MAP_API_KEY ||
            process.env.MODERN_PUBLIC_GQL_API_KEY,
        },
      },
    );
    return data;
  } catch (err) {
    console.error('getSearchMapSpots error ==>', err);
  }
};

export const getSearchParkingLots = async (searchParams: URLSearchParams) => {
  try {
    const requestUrl = `/search/map/parking-lots?${searchParams.toString()}`;
    const { data } = await AFAxios.get<SearchMapByParkingLotOutput>(
      requestUrl,
      {
        baseURL:
          process.env.MODERN_PUBLIC_SEARCH_MAP_API_BASE_URL ||
          process.env.MODERN_PUBLIC_GQL_API_BASE_URL,
        headers: {
          'X-AF-API-KEY':
            process.env.MODERN_PUBLIC_SEARCH_MAP_API_KEY ||
            process.env.MODERN_PUBLIC_GQL_API_KEY,
        },
      },
    );
    return data;
  } catch (err) {
    console.error('getSearchParkingLots error ==>', err);
  }
};

export const getSearchMapLive = async (searchParams: URLSearchParams) => {
  try {
    const requestUrl = `/search/map/live?${searchParams.toString()}`;
    const { data } = await AFAxios.get<SearchMapLiveResponse>(requestUrl, {
      baseURL:
        process.env.MODERN_PUBLIC_SEARCH_MAP_API_BASE_URL ||
        process.env.MODERN_PUBLIC_GQL_API_BASE_URL,
      headers: {
        'X-AF-API-KEY':
          process.env.MODERN_PUBLIC_SEARCH_MAP_API_KEY ||
          process.env.MODERN_PUBLIC_GQL_API_KEY,
      },
    });
    return data;
  } catch (err) {
    console.error('getSearchMapLive error ==>', err);
  }
};

export const getSearchMapItemStores = async (
  searchParams: URLSearchParams,
) => {
  try {
    const requestUrl = `/search/map/item-stores?${searchParams.toString()}`;
    const { data } = await AFAxios.get<SearchMapStoreResponse>(
      requestUrl,
      {
        baseURL:
          process.env.MODERN_PUBLIC_SEARCH_MAP_API_BASE_URL ||
          process.env.MODERN_PUBLIC_GQL_API_BASE_URL,
        headers: {
          'X-AF-API-KEY':
            process.env.MODERN_PUBLIC_SEARCH_MAP_API_KEY ||
            process.env.MODERN_PUBLIC_GQL_API_KEY,
        },
      },
    );
    return data;
  } catch (err) {
    console.error('getSearchMapItemStores error ==>', err);
  }
};
