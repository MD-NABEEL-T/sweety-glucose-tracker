import { Loader2 } from 'lucide-react';

const VARIANT_STYLES = {
  primary:
    'bg-[#17594a] text-white hover:bg-[#13493d] active:bg-[#0f3a31] border border-transparent shadow-sm disabled:bg-[#74bcab]',
  secondary:
    'bg-white text-[#141619] hover:bg-[#f4f7f5] active:bg-[#e8eeeb] border border-[#141619]/15 shadow-card disabled:text-[#5a6270]/60',
  danger:
    'bg-rose-700 text-white hover:bg-rose-800 active:bg-rose-900 border border-transparent shadow-sm disabled:bg-rose-300',
  ghost:
    'bg-transparent text-[#5a6270] hover:bg-[#141619]/[0.05] hover:text-[#141619] border border-transparent',
  subtle:
    'bg-[#17594a]/10 text-[#17594a] hover:bg-[#17594a] hover:text-white border border-[#17594a]/25',
};

const SIZE_STYLES = {
  sm: 'px-3 py-1.5 text-xs font-semibold rounded-xl gap-1.5',
  md: 'px-4 py-2.5 text-xs font-semibold rounded-xl gap-2',
  lg: 'px-5 py-3 text-sm font-semibold rounded-xl gap-2',
};

const Button = ({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  className = '',
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || isLoading}
    className={`inline-flex items-center justify-center transition-all duration-150 focus-ring cursor-pointer disabled:cursor-not-allowed ${
      VARIANT_STYLES[variant] || VARIANT_STYLES.primary
    } ${SIZE_STYLES[size] || SIZE_STYLES.md} ${className}`}
    {...props}
  >
    {isLoading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
    {children}
  </button>
);

export default Button;
