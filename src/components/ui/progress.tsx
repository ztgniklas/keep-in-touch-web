import * as React from "react"
import * as ProgressPrimitive from "@radix-ui/react-progress"

import { cn } from "@/lib/utils"

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root>
>(({ className, value, ...props }, ref) => (
  <ProgressPrimitive.Root
    ref={ref}
    className={cn(
      "relative h-4 w-full overflow-hidden rounded-full bg-secondary",
      className
    )}
    {...props}
  >
    <ProgressPrimitive.Indicator
      className="h-full w-full flex-1 bg-primary transition-all"
      style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
    />
  </ProgressPrimitive.Root>
))
Progress.displayName = ProgressPrimitive.Root.displayName

interface ProgressWithLabelProps extends React.ComponentPropsWithoutRef<typeof Progress> {
  label?: string;
  showPercentage?: boolean;
}

const ProgressWithLabel = React.forwardRef<
  React.ElementRef<typeof Progress>,
  ProgressWithLabelProps
>(({ className, value, label, showPercentage = true, ...props }, ref) => (
  <div className="space-y-2">
    {(label || showPercentage) && (
      <div className="flex justify-between text-sm">
        {label && <span className="text-muted-foreground">{label}</span>}
        {showPercentage && (
          <span className="text-muted-foreground">{Math.round(value || 0)}%</span>
        )}
      </div>
    )}
    <Progress ref={ref} className={className} value={value} {...props} />
  </div>
))
ProgressWithLabel.displayName = "ProgressWithLabel"

export { Progress, ProgressWithLabel }