import type {HTMLAttributes} from 'react';
import {cn} from '@/src/lib/utils';

export function Badge({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-flex min-w-[1.25rem] items-center justify-center rounded-md bg-secondary px-1.5 py-0.5 text-[11px] font-medium leading-none tabular-nums text-muted-foreground',
        className
      )}
      {...props}
    />
  );
}
