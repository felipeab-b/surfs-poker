"use client";

import { useRef, useState } from "react";

import { PlayerAvatar } from "@/components/players/PlayerAvatar";
import { Label } from "@/components/ui/label";

const TARGET = 512;

/** Recorta no centro (quadrado) e reduz para 512 px. Fotos de celular chegam com vários MB. */
async function shrinkImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const side = Math.min(bitmap.width, bitmap.height);
  const out = Math.min(TARGET, side);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, out, out);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob) return file;
  // Navegadores sem WebP no canvas devolvem PNG: o tipo real vem do blob.
  const ext = blob.type === "image/webp" ? "webp" : "png";
  return new File([blob], `avatar.${ext}`, { type: blob.type });
}

export function AvatarField({
  name,
  currentUrl,
  errors,
}: {
  name: string;
  currentUrl: string | null;
  errors?: string[];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentUrl);
  const [remove, setRemove] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const small = await shrinkImage(file);
      const dt = new DataTransfer();
      dt.items.add(small);
      input.files = dt.files;
      setPreview(URL.createObjectURL(small));
      setRemove(false);
    } catch {
      // Se não der para reduzir, envia o original (o servidor valida tipo e tamanho).
      setPreview(URL.createObjectURL(file));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="avatar">Foto</Label>
      <div className="flex items-center gap-4">
        <PlayerAvatar name={name || "Jogador"} url={remove ? null : preview} size={72} />
        <div className="flex flex-col gap-2">
          <label className="inline-flex h-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface-2 px-4 text-sm font-semibold hover:border-sea/50 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50">
            {busy ? "Preparando…" : preview && !remove ? "Trocar foto" : "Escolher foto"}
            <input
              ref={inputRef}
              id="avatar"
              name="avatar"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic"
              className="sr-only"
              onChange={onChange}
              aria-describedby={errors ? "avatar-error" : undefined}
            />
          </label>
          {currentUrl && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                name="removeAvatar"
                checked={remove}
                onChange={(e) => {
                  setRemove(e.currentTarget.checked);
                  if (e.currentTarget.checked && inputRef.current) {
                    inputRef.current.value = "";
                    setPreview(currentUrl);
                  }
                }}
                className="size-4 accent-sea"
              />
              Remover foto
            </label>
          )}
        </div>
      </div>
      {errors?.length ? (
        <p id="avatar-error" className="text-sm text-red">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}
