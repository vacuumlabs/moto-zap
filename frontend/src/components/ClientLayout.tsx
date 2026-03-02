'use client';

import { WalletConnectProvider } from '@btc-vision/walletconnect';
import { Header } from './Header';

export function ClientLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
    return (
        <WalletConnectProvider>
            <Header />
            {children}
        </WalletConnectProvider>
    );
}
