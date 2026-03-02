import type React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function Home(): React.JSX.Element {
    return (
        <div className="flex min-h-[calc(100vh-73px)] items-center justify-center bg-background font-sans">
            <main className="flex w-full max-w-5xl flex-col items-center justify-center px-6 py-20 text-center">
                <div className="relative mb-12">
                    <div className="absolute -inset-1 blur-2xl bg-primary/20 rounded-full" />
                    <h1 className="relative font-display text-6xl font-bold tracking-tighter text-foreground sm:text-8xl uppercase drop-shadow-[0_0_15px_rgba(231,32,118,0.8)]">
                        Moto <span className="text-primary">Zap</span>
                    </h1>
                </div>

                <div className="flex flex-col items-center gap-8 text-center max-w-2xl mb-16">
                    <h2 className="font-heading text-2xl font-semibold leading-relaxed tracking-wide text-foreground sm:text-3xl">
                        ONE TRANSACTION. <br /> INSTANT LIQUIDITY.
                    </h2>

                    <p className="text-base leading-relaxed text-muted-foreground/80 font-light max-w-xl">
                        No manual swaps. No complex steps. Just one click to convert idle balances
                        into yield-earning liquidity while minimizing transaction costs and
                        friction.
                    </p>
                </div>

                <div className="flex flex-col gap-6 text-base font-medium sm:flex-row">
                    <Button
                        asChild
                        size="lg"
                        className="h-14 px-10 text-lg font-display tracking-widest uppercase bg-primary hover:bg-primary/90 text-primary-foreground shadow-[0_0_20px_rgba(231,32,118,0.4)] transition-all hover:scale-105 hover:shadow-[0_0_30px_rgba(231,32,118,0.6)]"
                    >
                        <Link to="/pools">Enter Pools</Link>
                    </Button>

                    <Button
                        asChild
                        variant="outline"
                        size="lg"
                        className="h-14 px-10 text-lg font-display tracking-widest uppercase border-primary/50 text-foreground hover:bg-primary/10 hover:text-primary transition-all hover:border-primary"
                    >
                        <a href="https://docs.opnet.org" target="_blank" rel="noopener noreferrer">
                            Documentation
                        </a>
                    </Button>
                </div>
            </main>
        </div>
    );
}
