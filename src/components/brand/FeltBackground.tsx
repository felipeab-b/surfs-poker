import { cn } from "@/lib/utils";

/** Fundo de feltro (radial + ruído sutil). Usar na etapa ao vivo e no timer. */
export function FeltBackground({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("felt", className)} {...props}>
      {children}
    </div>
  );
}
