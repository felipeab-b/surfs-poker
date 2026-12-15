import { ChipCount } from "@/components/brand/Chip";
import { formatNumber } from "@/lib/format";
import { CHIP_VALUES } from "@/lib/poker/chips";

/** Fichas por cor de um stack + valor do stack + rebuys que o kit comporta. */
export function ChipBreakdown({
  chipsPerColor,
  stack,
  availableRebuys,
}: {
  chipsPerColor: number;
  stack: number;
  availableRebuys?: number;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-x-5 gap-y-3">
        {CHIP_VALUES.map((value) => (
          <ChipCount key={value} value={value} count={chipsPerColor} />
        ))}
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-night/40 p-3">
          <dt className="text-xs text-muted-foreground">Stack inicial</dt>
          <dd className="font-numeric text-3xl">{formatNumber(stack)}</dd>
        </div>
        {availableRebuys !== undefined && (
          <div className="rounded-xl bg-night/40 p-3">
            <dt className="text-xs text-muted-foreground">Rebuys disponíveis</dt>
            <dd className="font-numeric text-3xl">{availableRebuys}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
