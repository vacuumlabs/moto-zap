import type React from 'react';
import { useWalletConnect } from '@btc-vision/walletconnect';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { WalletConnectDialog } from './WalletConnectDialog';
import { Button } from '@/components/ui/button';

function truncateAddress(typed: string, head = 6, tail = 4): string {
    if (typed.length <= head + tail) return typed;
    return `${typed.slice(0, head)}…${typed.slice(-tail)}`;
}

export function Header(): React.JSX.Element {
    const { walletAddress, connectToWallet, disconnect } = useWalletConnect();
    const [dialogOpen, setDialogOpen] = useState(false);

    const isConnected = walletAddress !== undefined && walletAddress !== null;

    return (
        <>
            <header className="sticky top-0 z-100 border-b border-border bg-background/80 backdrop-blur-md">
                <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
                    <Link
                        to="/"
                        className="font-display text-2xl font-bold tracking-widest text-primary transition-opacity hover:opacity-80"
                    >
                        MotoZap
                    </Link>
                    <div className="flex items-center gap-6">
                        <Link
                            to="/pools"
                            className="text-sm font-medium uppercase tracking-wider text-muted-foreground transition-colors hover:text-primary"
                        >
                            Pools
                        </Link>
                        {isConnected ? (
                            <div className="flex items-center gap-4">
                                {walletAddress && (
                                    <span className="hidden max-w-[140px] truncate font-mono text-sm text-muted-foreground sm:block">
                                        {truncateAddress(walletAddress)}
                                    </span>
                                )}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => disconnect()}
                                    className="border-primary text-primary hover:bg-primary hover:text-primary-foreground font-display tracking-wide"
                                >
                                    DISCONNECT
                                </Button>
                            </div>
                        ) : (
                            <Button
                                size="sm"
                                onClick={() => setDialogOpen(true)}
                                className="bg-primary text-primary-foreground hover:bg-primary/90 font-display tracking-wide uppercase shadow-[0_0_15px_rgba(231,32,118,0.5)]"
                            >
                                Connect Wallet
                            </Button>
                        )}
                    </div>
                </div>
            </header>
            <WalletConnectDialog
                open={dialogOpen}
                onClose={() => setDialogOpen(false)}
                onSelectWallet={async (walletType) => {
                    await Promise.resolve(connectToWallet(walletType));
                }}
            />
        </>
    );
}
