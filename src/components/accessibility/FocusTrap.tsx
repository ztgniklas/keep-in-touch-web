import { useFocusTrap } from '@/hooks/useAccessibility';

interface FocusTrapProps {
  children: React.ReactNode;
  isActive?: boolean;
  className?: string;
}

/**
 * Component that traps focus within its children
 */
export function FocusTrap({ children, isActive = true, className }: FocusTrapProps) {
  const containerRef = useFocusTrap(isActive);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}