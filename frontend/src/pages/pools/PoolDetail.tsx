import { PoolInteraction } from '@/components/PoolInteraction';
import { getPoolInfo } from '@/lib/poolInfo';
import { getMotoPillPool } from '@/lib/motoPillPool';
import { Link, useParams, Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight, Loader2 } from 'lucide-react';
import { useEffect, useState, type JSX } from 'react';
import type { Pool } from '@/types/pools';

export default function PoolDetailPage(): JSX.Element {
    const { id } = useParams<{ id: string }>();
    const [pool, setPool] = useState<Pool | undefined>(() => (id ? getPoolInfo(id) : undefined));
    const [loading, setLoading] = useState(!pool && !!id);

    useEffect((): (() => void) => {
        if (!id) return () => undefined;
        const cached = getPoolInfo(id);
        if (cached) {
            setPool(cached);
            setLoading(false);
            return () => undefined;
        }
        let cancelled = false;
        setLoading(true);
        getMotoPillPool()
            .then((p) => {
                if (cancelled) return;
                const normalized = id.trim().toLowerCase();
                setPool(p.address.toLowerCase() === normalized ? p : undefined);
            })
            .catch(() => {
                if (!cancelled) setPool(undefined);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return (): void => {
            cancelled = true;
        };
    }, [id]);

    if (!id) return <Navigate to="/pools" />;

    if (loading) {
        return (
            <div className="min-h-[calc(100vh-73px)] bg-background text-foreground flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-12 w-12 text-primary animate-spin" />
                    <p className="text-muted-foreground font-display">Loading pool…</p>
                </div>
            </div>
        );
    }

    if (!pool) {
        return (
            <div className="min-h-[calc(100vh-73px)] bg-background text-foreground flex items-center justify-center">
                <div className="text-center space-y-4">
                    <h1 className="text-3xl font-display font-bold text-primary">Pool not found</h1>
                    <Button
                        variant="outline"
                        className="border-primary text-primary hover:bg-primary/10"
                        asChild
                    >
                        <Link to="/pools">
                            <ArrowRight className="mr-2 h-4 w-4 rotate-180" />
                            Return to pools
                        </Link>
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-[calc(100vh-73px)] bg-background text-foreground">
            <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
                <nav className="mb-12">
                    <Link
                        to="/pools"
                        className="inline-flex items-center gap-2 text-sm font-display uppercase tracking-wider text-muted-foreground transition-colors hover:text-primary"
                    >
                        <ArrowRight className="h-4 w-4 rotate-180" /> Pools
                    </Link>
                </nav>
                <PoolInteraction pool={pool} />
            </div>
        </div>
    );
}
