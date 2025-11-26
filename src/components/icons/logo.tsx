import Image from 'next/image';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface LogoProps extends HTMLAttributes<HTMLDivElement> {
  // You can add any other props you need here
}

export function Logo({ className, ...props }: LogoProps) {
  return (
    <div className={cn('relative', className)} {...props}>
      <Image
        src="/images/logo.jpg"
        alt="Umma LuggageTrack Logo"
        width={24}
        height={24}
        className="object-contain"
      />
    </div>
  );
}
