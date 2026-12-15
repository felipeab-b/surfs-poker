import { SiteHeader } from "@/components/layout/SiteHeader";

/** Layout das páginas comuns. A tela do timer (TV) fica fora deste grupo, sem header. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6">{children}</main>
    </>
  );
}
