import Image from "next/image";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="sr-only">Surfs Poker</h1>
      <Image src="/brand/logo.svg" alt="Surfs Poker" width={342} height={144} priority unoptimized />
      <p className="text-muted-foreground">Nenhuma etapa ainda. Bora marcar a primeira?</p>
    </main>
  );
}
