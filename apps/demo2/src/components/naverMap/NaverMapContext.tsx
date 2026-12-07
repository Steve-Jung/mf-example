import * as React from 'react';
import { NaverMapsProvider } from '@mf-project/ui';
import ClientOnly from './ClientOnly';

interface NaverMapContextProps {
  children: React.ReactNode;
}

const NaverMapContext = ({ children }: Readonly<NaverMapContextProps>) => {
  return (
    <ClientOnly>
      <NaverMapsProvider
        clientId={process.env.MODERN_PUBLIC_NAVER_CLIENT_ID || ''}
      >
        {children}
      </NaverMapsProvider>
    </ClientOnly>
  );
};

export default NaverMapContext;
