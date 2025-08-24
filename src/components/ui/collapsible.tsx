import { useState, ReactNode } from "react"

interface CollapsibleProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

const Collapsible = ({ open: controlledOpen, children }: CollapsibleProps) => {
  const [internalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;

  return (
    <div data-state={open ? "open" : "closed"}>
      {children}
    </div>
  );
};

const CollapsibleTrigger = ({ children, ...props }: { children: ReactNode; [key: string]: any }) => (
  <button {...props}>{children}</button>
);

const CollapsibleContent = ({ children, ...props }: { children: ReactNode; [key: string]: any }) => (
  <div {...props}>{children}</div>
);

export { Collapsible, CollapsibleTrigger, CollapsibleContent }