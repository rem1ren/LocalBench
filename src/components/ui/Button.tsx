import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-bg text-primary-fg hover:opacity-90 active:scale-[0.98] font-medium border border-transparent',
  secondary:
    'bg-surface-raised text-text-primary border border-border-hairline hover:border-border-strong active-row-highlight active:scale-[0.98] font-medium',
  ghost:
    'bg-transparent text-text-secondary hover:bg-surface-raised hover:text-text-primary border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 text-[12px] leading-4 gap-1.5 rounded-[6px]',
  md: 'h-8 px-3 text-[13px] leading-4 gap-1.5 rounded-control',
  icon: 'h-7 w-7 p-0 rounded-[6px] justify-center',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center whitespace-nowrap transition-[color,background-color,border-color,opacity,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:opacity-40 disabled:pointer-events-none cursor-pointer ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
