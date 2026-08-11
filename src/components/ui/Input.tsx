import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "w-full h-11 px-4 rounded-lg bg-surface border border-border-strong text-text-primary placeholder:text-text-tertiary",
        "transition-[border-color,box-shadow] duration-fast outline-none",
        "focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "w-full min-h-[120px] px-4 py-3 rounded-lg bg-surface border border-border-strong text-text-primary placeholder:text-text-tertiary resize-y",
        "transition-[border-color,box-shadow] duration-fast outline-none",
        "focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/20",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";
