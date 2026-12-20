import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

const styles = cva(
  'inline-flex items-center justify-center gap-2 rounded-md text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B91C1C]',
  {
    variants: {
      variant: {
        default: 'bg-[#B91C1C] text-white hover:bg-[#991B1B]',
        outline: 'border border-[#E5E7EB] bg-white text-[#1F2937] hover:bg-[#F9FAFB]',
        ghost: 'text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#B91C1C]'
      }
    },
    defaultVariants: { variant: 'default' }
  }
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof styles> & { asChild?: boolean };

export function Button({ className, variant, asChild = false, ...props }: Props) {
  const Comp = asChild ? Slot : 'button';
  return <Comp className={cn(styles({ variant }), className)} {...props} />;
}
