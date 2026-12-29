import type { User } from "@supabase/supabase-js";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImageUp, Loader2, Trash2, UserRound } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { EmailPreferences } from "@/components/account/EmailPreferences";
import { Notice } from "@/components/account/Fields";
import { profileKey, useAvatarUrl, useProfile } from "@/components/account/useProfile";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  AVATAR_BUCKET,
  AVATAR_SIZE,
  NAME_HINT,
  NAME_MAX,
  avatarExtension,
  avatarSourceProblem,
  nameProblem,
} from "@/lib/profile";
import { removeProfileAvatar, saveProfileName, setProfileAvatar } from "@/lib/profile.functions";

const outline =
  "eyebrow inline-flex items-center justify-center gap-2 border border-foreground/40 px-4 py-3 text-sm text-foreground transition-colors hover:border-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60";

/** Crops the picture to a centred square and shrinks it, so only a small file is ever stored. */
async function toAvatarBlob(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    AVATAR_SIZE,
    AVATAR_SIZE,
  );
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  if (!blob) throw new Error("no picture");
  return blob;
}

export function ProfileEditor({ user, editName = true }: { user: User; editName?: boolean }) {
  const queryClient = useQueryClient();
  const profile = useProfile(user.id);
  const avatarUrl = useAvatarUrl(profile.data?.avatarPath ?? null);
  const saveName = useServerFn(saveProfileName);
  const setAvatar = useServerFn(setProfileAvatar);
  const removeAvatar = useServerFn(removeProfileAvatar);
  const nameId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const savedName = profile.data?.displayName ?? null;
  useEffect(() => {
    setName(savedName ?? "");
  }, [savedName]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: profileKey(user.id) });
  const failed = () => setMessage({ tone: "error", text: "Something went wrong. Please try again." });

  const nameMutation = useMutation({
    mutationFn: (value: string) => saveName({ data: { name: value } }),
    onSuccess: async (result) => {
      if (!result.ok) return setMessage({ tone: "error", text: result.error });
      await Promise.all([
        refresh(),
        queryClient.invalidateQueries({ queryKey: ["tester", "state", user.id] }),
      ]);
      setMessage({ tone: "success", text: `Your name is now ${result.displayName}.` });
    },
    onError: failed,
  });

  const pictureMutation = useMutation({
    mutationFn: async (file: File) => {
      const problem = avatarSourceProblem(file);
      if (problem) return { ok: false as const, error: problem };
      let blob: Blob;
      try {
        blob = await toAvatarBlob(file);
      } catch {
        return { ok: false as const, error: "That picture could not be read. Try another one." };
      }
      const extension = avatarExtension(blob.type);
      if (!extension) return { ok: false as const, error: "That picture could not be read. Try another one." };
      const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const upload = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, blob, { contentType: blob.type, upsert: false });
      if (upload.error) return { ok: false as const, error: "The picture could not be uploaded. Please try again." };
      return setAvatar({ data: { path } });
    },
    onSuccess: async (result) => {
      if (!result.ok) return setMessage({ tone: "error", text: result.error });
      await refresh();
      setMessage({ tone: "success", text: "Your profile picture is updated." });
    },
    onError: failed,
  });

  const removeMutation = useMutation({
    mutationFn: () => removeAvatar(),
    onSuccess: async (result) => {
      if (!result.ok) return setMessage({ tone: "error", text: result.error });
      await refresh();
      setMessage({ tone: "success", text: "Your profile picture is removed." });
    },
    onError: failed,
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const value = name.trim();
    const problem = nameProblem(value);
    if (problem) return setMessage({ tone: "error", text: problem });
    setMessage(null);
    nameMutation.mutate(value);
  }

  const pictureBusy = pictureMutation.isPending || removeMutation.isPending;
  const unchanged = name.trim() === (savedName ?? "");

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-background text-muted-foreground">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Your profile picture" width={80} height={80} className="h-full w-full object-cover" />
          ) : pictureBusy ? (
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          ) : (
            <UserRound className="h-8 w-8" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0">
          <p className="eyebrow text-xs text-muted-foreground">Your profile</p>
          <p className="display mt-1 truncate text-3xl" data-testid="profile-name">
            {profile.isLoading ? "…" : (savedName ?? "No name yet")}
          </p>
          <p className="mt-1 break-all text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>

      {profile.isError ? <Notice tone="error">Your profile could not be loaded. Reload the page to try again.</Notice> : null}

      {editName ? <form onSubmit={handleSubmit} className="grid gap-2" noValidate>
        <Label htmlFor={nameId} className="eyebrow text-xs text-foreground/80">
          Display name
        </Label>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <Input
            id={nameId}
            name="display-name"
            autoComplete="nickname"
            spellCheck={false}
            maxLength={NAME_MAX}
            aria-describedby={`${nameId}-hint`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="h-12 rounded-md border-input bg-background px-4 text-base shadow-none focus-visible:ring-2 md:text-base"
          />
          <button
            type="submit"
            disabled={nameMutation.isPending || unchanged || profile.isLoading}
            className="eyebrow inline-flex items-center justify-center gap-2 bg-primary px-6 py-3 text-sm text-primary-foreground transition-colors hover:bg-foreground hover:text-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60"
          >
            {nameMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            Save name
          </button>
        </div>
        <p id={`${nameId}-hint`} className="text-sm text-muted-foreground">
          {NAME_HINT} This is the name friends will see in the SIXM launcher instead of your email.
        </p>
      </form> : null}

      <div className="grid gap-2">
        <p className="eyebrow text-xs text-foreground/80">Profile picture</p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            aria-label="Choose a profile picture"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              setMessage(null);
              pictureMutation.mutate(file);
            }}
          />
          <button type="button" className={outline} disabled={pictureBusy} onClick={() => fileRef.current?.click()}>
            {pictureMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImageUp className="h-4 w-4" aria-hidden="true" />
            )}
            {profile.data?.avatarPath ? "Change picture" : "Upload picture"}
          </button>
          {profile.data?.avatarPath ? (
            <button
              type="button"
              className={outline}
              disabled={pictureBusy}
              onClick={() => {
                setMessage(null);
                removeMutation.mutate();
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Remove
            </button>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">
          PNG, JPG or WebP. It is cropped to a square.
        </p>
      </div>

      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
      {user.email_confirmed_at ? <EmailPreferences key={user.id} userId={user.id} /> : null}
    </div>
  );
}
