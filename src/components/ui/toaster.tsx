import { useEffect } from "react"
import { CheckCircle2, X } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"

const BANNER_MS = 7000

/** Full-width bar that drops in from the top of the screen. Used for buy and sell confirmations. */
function TradeBanner({ variant, title, description, open, onOpenChange }: {
  variant: "buy" | "sell"; title?: React.ReactNode; description?: React.ReactNode
  open?: boolean; onOpenChange?: (open: boolean) => void
}) {
  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => onOpenChange?.(false), BANNER_MS)
    return () => clearTimeout(timer)
  }, [open, onOpenChange])

  if (!open) return null
  const buy = variant === "buy"
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-0 top-0 z-[100] animate-in slide-in-from-top-full fade-in-0 duration-300 border-b-4 text-white shadow-[0_6px_0_0_rgba(15,34,56,0.25)] ${
        buy ? "border-[#0F2238] bg-[#0B7A50]" : "border-[#FFC83D] bg-[#0F2238]"
      }`}
    >
      <div className="mx-auto flex max-w-[1300px] items-center gap-4 px-4 py-4 md:px-8">
        <CheckCircle2 className={`h-10 w-10 shrink-0 ${buy ? "text-white" : "text-[#FFC83D]"}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          {title && <p className="font-['Bricolage_Grotesque',sans-serif] text-xl font-bold leading-tight md:text-2xl">{title}</p>}
          {description && <p className="mt-0.5 text-base">{description}</p>}
        </div>
        <button
          onClick={() => onOpenChange?.(false)}
          aria-label="Dismiss"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        if (props.variant === "buy" || props.variant === "sell") {
          return (
            <TradeBanner key={id} variant={props.variant} title={title} description={description}
              open={props.open} onOpenChange={props.onOpenChange} />
          )
        }
        return (
          <Toast key={id} {...props}>
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
