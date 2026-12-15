export default function Home() {
  return (
    <section className="flex flex-1 flex-col gap-6">
      <h1 className="font-display text-4xl tracking-wide">Ranking da temporada</h1>
      <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-border bg-surface p-10 text-center">
        <p className="text-muted-foreground">Nenhuma etapa ainda. Bora marcar a primeira?</p>
      </div>
    </section>
  );
}
