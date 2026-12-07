import { FilterCategory, MapDateType } from '@/types/map';
import { add, endOfMonth, format, startOfMonth, sub } from 'date-fns';
import { create } from 'zustand';

export type FilterItem = {
  name: string;
  startDate?: string;
  endDate?: string;
  enable: boolean;
};

export type MapFilter = {
  query: string;
  locationType?: FilterItem[];
  category?: FilterCategory[];
  period?: FilterItem[];
};

export interface FilterState {
  selectedFilter: MapFilter;
}

export interface FilterActions {
  onChangeFilter: (updateFilter: Partial<MapFilter>) => void;
  onResetFilter: () => void;
}

export type FilterStore = FilterState & FilterActions;

export const getInitialFilter = (): MapFilter => ({
  query: '',
  locationType: [
    { name: '전체', enable: true },
    { name: '바다', enable: false },
    { name: '민물', enable: false },
  ],
  category: [],
  period: [
    {
      name: '최근 1개월',
      startDate: format(sub(new Date(), { months: MapDateType.month }), 'yyyy-MM-dd'),
      endDate: format(new Date(), 'yyyy-MM-dd'),
      enable: false,
    },
    {
      name: '작년 이맘때',
      startDate: format(startOfMonth(sub(new Date(), { years: 1 })), 'yyyy-MM-dd'),
      endDate: format(endOfMonth(add(sub(new Date(), { years: 1 }), { months: 1 })), 'yyyy-MM-dd'),
      enable: false,
    },
  ],
});

const initialState: FilterState = {
  selectedFilter: getInitialFilter(),
};

const useFilterStore = create<FilterStore>((set) => ({
  ...initialState,
  onChangeFilter: (updateFilter) =>
    set((state) => ({
      selectedFilter: {
        ...state.selectedFilter,
        ...updateFilter,
      },
    })),
  onResetFilter: () =>
    set(() => ({
      selectedFilter: getInitialFilter(),
    })),
}));

export default useFilterStore;
