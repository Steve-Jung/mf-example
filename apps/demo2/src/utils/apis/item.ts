import itemAxios from '../itemAxios';
import { ItemHomeMapCompanyResponse, PlacesResponse } from '@/types/item';

export const getItemHomeMapCompany = async (
  lat: number,
  lng: number,
  limit: number = 20,
) => {
  try {
    const requestUrl = '/app/home/map/company';
    const { data } = await itemAxios.get<ItemHomeMapCompanyResponse>(
      requestUrl,
      {
        params: { lat, lng, limit },
      },
    );
    return data;
  } catch (err) {
    console.error('getItemHomeCompany error ==>', err);
  }
};

export const getPlaces = async (lat: number, lng: number) => {
  try {
    const { data } = await itemAxios.get<PlacesResponse>('/common/places', {
      params: { lat, lng },
    });
    return data;
  } catch (err) {
    console.error('getPlaces error ==>', err);
  }
};
