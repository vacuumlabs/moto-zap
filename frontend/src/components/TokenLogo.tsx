import type React from 'react';
import { useState } from 'react';

type TokenLogoProps = {
    symbol: string;
    logoURI: string;
    size?: 'sm' | 'md';
    className?: string;
};

const sizeClasses = {
    sm: 'h-12 w-12 text-sm',
    md: 'h-14 w-14 text-base',
} as const;

export function TokenLogo({
    symbol,
    logoURI,
    size = 'sm',
    className = '',
}: TokenLogoProps): React.JSX.Element {
    const [imgError, setImgError] = useState(false);
    const showImg = logoURI.trim() !== '' && !imgError;
    const fallbackText = symbol.slice(0, 2).toUpperCase();

    return (
        <div
            className={`flex items-center justify-center overflow-hidden rounded-full border-2 border-background bg-secondary font-display font-bold text-foreground shadow-lg ${sizeClasses[size]} ${className}`}
        >
            {showImg ? (
                <img
                    src={logoURI}
                    alt={symbol}
                    className="h-full w-full object-cover"
                    onError={() => setImgError(true)}
                />
            ) : (
                fallbackText
            )}
        </div>
    );
}
