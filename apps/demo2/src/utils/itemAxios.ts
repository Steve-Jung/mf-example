import axios from 'axios';

const itemAxios = axios.create({
  timeout: 10000,
  baseURL: process.env.MODERN_PUBLIC_ITEM_API_URL,
});

export default itemAxios;
