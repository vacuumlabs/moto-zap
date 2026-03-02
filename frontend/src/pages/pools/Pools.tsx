import type React from 'react';
import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { getMotoPillPool } from '@/lib/motoPillPool';
import type { Pool } from '@/types/pools';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TokenLogo } from '@/components/TokenLogo';
import { ArrowRight, Droplets, Loader2 } from 'lucide-react';

function PoolCard({ pool }: { pool: Pool }): React.JSX.Element {
    const shortAddress = `${pool.address.slice(0, 6)}…${pool.address.slice(-4)}`;
    return (
        <Link to={`/pools/${pool.address}`} className="block group outline-none">
            <Card className="relative overflow-hidden bg-background/50 border-border backdrop-blur-sm transition-all duration-300 hover:border-primary/50 hover:shadow-[0_0_20px_rgba(231,32,118,0.15)] group-focus-visible:ring-2 group-focus-visible:ring-primary">
                {/* Glow effect on hover */}
                <div className="absolute inset-0 bg-linear-to-r from-primary/0 via-primary/5 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 transform -translate-x-full group-hover:translate-x-full" />

                <CardContent className="p-6">
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="flex -space-x-3">
                                <TokenLogo
                                    symbol={pool.token0.symbol}
                                    logoURI={pool.token0.logoURI}
                                    size="sm"
                                    className="z-10"
                                />
                                <TokenLogo
                                    symbol={pool.token1.symbol}
                                    logoURI={pool.token1.logoURI}
                                    size="sm"
                                    className="z-0"
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-display text-lg font-bold tracking-wide text-foreground transition-colors group-hover:text-primary">
                                        {pool.token0.symbol}{' '}
                                        <span className="text-muted-foreground font-light mx-1">
                                            /
                                        </span>{' '}
                                        {pool.token1.symbol}
                                    </h3>
                                    <Badge
                                        variant="outline"
                                        className="bg-primary/10 text-primary border-primary/20 text-xs font-mono uppercase"
                                    >
                                        Active
                                    </Badge>
                                </div>
                                <p className="font-mono text-sm text-muted-foreground">
                                    {shortAddress}
                                </p>
                            </div>
                        </div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-muted-foreground transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground group-hover:scale-110">
                            <ArrowRight className="h-5 w-5" />
                        </div>
                    </div>
                </CardContent>
            </Card>
        </Link>
    );
}

export default function PoolsPage(): React.JSX.Element {
    const [poolList, setPoolList] = useState<Pool[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect((): (() => void) => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        getMotoPillPool()
            .then((pool) => {
                if (!cancelled) setPoolList([pool]);
            })
            .catch((err) => {
                if (!cancelled)
                    setError(err instanceof Error ? err.message : 'Failed to load pools');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return (): void => {
            cancelled = true;
        };
    }, []);

    return (
        <div className="min-h-[calc(100vh-73px)] bg-background text-foreground">
            <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
                <nav className="mb-12">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-2 text-sm font-display uppercase tracking-wider text-muted-foreground transition-colors hover:text-primary"
                    >
                        <ArrowRight className="h-4 w-4 rotate-180" /> Home
                    </Link>
                </nav>

                <header className="mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <div className="inline-flex items-center gap-2 mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-mono uppercase tracking-widest">
                            <Droplets className="h-3 w-3" /> Liquidity Matrix
                        </div>
                        <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl uppercase drop-shadow-[0_0_10px_rgba(231,32,118,0.3)]">
                            Pools
                        </h1>
                        <p className="mt-4 text-lg text-muted-foreground font-light max-w-xl">
                            Provide liquidity or swap tokens securely on the OPNet L1 protocol.
                        </p>
                    </div>
                </header>

                <section className="space-y-4" aria-label="Pool list">
                    {loading ? (
                        <Card className="border-dashed border-border bg-transparent p-12">
                            <CardContent className="flex flex-col items-center justify-center text-center">
                                <Loader2 className="h-12 w-12 text-primary mb-4 animate-spin" />
                                <p className="text-lg text-muted-foreground font-display">
                                    Loading pools…
                                </p>
                            </CardContent>
                        </Card>
                    ) : error ? (
                        <Card className="border-dashed border-border bg-transparent p-12">
                            <CardContent className="flex flex-col items-center justify-center text-center">
                                <p className="text-lg text-destructive font-display">{error}</p>
                                <p className="text-sm text-muted-foreground mt-2">
                                    Check RPC and try again.
                                </p>
                            </CardContent>
                        </Card>
                    ) : poolList.length === 0 ? (
                        <Card className="border-dashed border-border bg-transparent p-12">
                            <CardContent className="flex flex-col items-center justify-center text-center">
                                <Droplets className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
                                <p className="text-lg text-muted-foreground font-display">
                                    No pools initialized yet.
                                </p>
                                <p className="text-sm text-muted-foreground mt-2">
                                    Awaiting network synchronization.
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        poolList.map((pool) => <PoolCard key={pool.address} pool={pool} />)
                    )}
                </section>
            </div>
        </div>
    );
}
