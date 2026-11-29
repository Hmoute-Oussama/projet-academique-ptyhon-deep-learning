import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ContainerProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  size?: 'sm' | 'md' | 'lg' | 'full';
  children?: ReactNode;
}

const SIZES = {
  sm: 'max-w-3xl',
  md: 'max-w-5xl',
  lg: 'max-w-[1500px]',
  full: 'max-w-none',
} as const;

export function Container({ as: Tag = 'div', size = 'lg', className, children, ...props }: ContainerProps) {
  return (
    <Tag className={cn('mx-auto w-full px-4 sm:px-6 lg:px-8', SIZES[size], className)} {...props}>
      {children}
    </Tag>
  );
}
