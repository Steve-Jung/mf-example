import NaverLegalModal from '@/components/modals/NaverLegalModal';
import { ComponentType } from 'react';
import { create } from 'zustand';

export type ModalProps = Record<string, any>;

export interface ModalState {
  modals: Map<string, { component: ComponentType<any>; props: ModalProps }>;
}

export interface ModalActions {
  openModal: (id: string, props?: ModalProps) => void;
  closeModal: (id: string) => void;
  closeAllModals: () => void;
  isModalOpen: (id: string) => boolean;
}

export type ModalStore = ModalState & ModalActions;

const modalComponents: Record<string, ComponentType<any>> = {
  'naver-legal-modal': NaverLegalModal,
};

const initialState: ModalState = {
  modals: new Map(),
};

const useModalStore = create<ModalStore>((set, get) => ({
  ...initialState,
  openModal: (id, props) => {
    const component = modalComponents[id];
    if (!component) {
      console.error(`No component found for modal ID: ${id}`);
      return;
    }
    set((state) => {
      const updatedModals = new Map(state.modals);
      updatedModals.set(id, { component, props: props || {} });
      return { modals: updatedModals };
    });
  },
  closeModal: (id) => {
    set((state) => {
      const updatedModals = new Map(state.modals);
      updatedModals.delete(id);
      return { modals: updatedModals };
    });
  },
  closeAllModals: () => set({ modals: new Map() }),
  isModalOpen: (id) => get().modals.has(id),
}));

export default useModalStore;
