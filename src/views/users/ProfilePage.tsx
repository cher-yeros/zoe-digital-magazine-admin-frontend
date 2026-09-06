import { useMutation, useQuery } from "@apollo/client/react";
import { IconCamera, IconLoader2, IconTrash } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "../../components/admin/PageHeader";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import PageSkeleton from "../../components/ui/page-skeleton";
import { Textarea } from "../../components/ui/textarea";
import {
  GET_CURRENT_USER,
  UPDATE_USER,
} from "../../graphql/magazine-operations";
import { uploadMediaFile } from "../../lib/media-upload";
import { useAppDispatch } from "../../redux/hooks";
import { getRoleName, updateCurrentUser } from "../../redux/slices/authSlice";
import { useAuth } from "../../redux/useAuth";

function getErrorMessage(error: unknown, fallback: string): string {
  const err = error as {
    graphQLErrors?: Array<{ message?: string }>;
    message?: string;
  };
  if (Array.isArray(err?.graphQLErrors) && err.graphQLErrors[0]?.message) {
    return err.graphQLErrors[0].message;
  }
  if (typeof err?.message === "string") return err.message;
  return fallback;
}

type MeResult = {
  me: {
    id: string;
    email?: string | null;
    phone?: string | null;
    display_name: string;
    bio?: string | null;
    avatar_url?: string | null;
    role: { id: string; name: string };
  };
};

const ProfilePage = () => {
  const dispatch = useAppDispatch();
  const { user: authUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  const { data, loading, refetch } = useQuery<MeResult>(GET_CURRENT_USER, {
    fetchPolicy: "cache-and-network",
  });
  const [updateUserMutation, { loading: saving }] = useMutation(UPDATE_USER);

  const me = data?.me;

  useEffect(() => {
    if (!me) return;
    setDisplayName(me.display_name || "");
    setBio(me.bio || "");
    setAvatarUrl(me.avatar_url || "");
  }, [me]);

  const handleAvatarFile = async (file: File | null) => {
    if (!file) return;

    try {
      setUploading(true);
      const media = await uploadMediaFile(file);
      setAvatarUrl(media.url);
      toast.success("Photo uploaded");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to upload photo"));
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!me?.id) return;

    if (!displayName.trim()) {
      toast.error("Display name is required");
      return;
    }

    try {
      const { data: result } = await updateUserMutation({
        variables: {
          id: me.id,
          input: {
            display_name: displayName.trim(),
            bio: bio.trim() || null,
            avatar_url: avatarUrl.trim() || null,
          },
        },
      });

      const updated = (result as { updateUser: MeResult["me"] })?.updateUser;
      if (updated) {
        dispatch(
          updateCurrentUser({
            id: updated.id,
            display_name: updated.display_name,
            bio: updated.bio,
            avatar_url: updated.avatar_url,
            role: updated.role?.name ?? getRoleName(authUser),
          }),
        );
      }

      toast.success("Author profile updated");
      refetch();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update profile"));
    }
  };

  if (loading && !me) {
    return <PageSkeleton variant="form" />;
  }

  const initials = (displayName || me?.email || "A")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isBusy = saving || uploading;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Author Profile"
        subtitle="Update the name, photo, and bio shown with your articles."
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="font-heading text-base font-semibold">
            Public author details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="relative">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-2xl font-semibold text-primary">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName || "Author"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full shadow-sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                aria-label="Upload author photo"
              >
                {uploading ? (
                  <IconLoader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <IconCamera className="h-4 w-4" />
                )}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                onChange={(e) => {
                  void handleAvatarFile(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <Label htmlFor="avatarUrl">Author photo URL</Label>
              <div className="flex gap-2">
                <Input
                  id="avatarUrl"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="Upload a photo or paste an image URL"
                />
                {avatarUrl ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setAvatarUrl("")}
                    aria-label="Remove photo"
                  >
                    <IconTrash className="h-4 w-4 text-destructive" />
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                Upload a JPEG, PNG, GIF, or WebP image up to 10MB.
              </p>
            </div>
          </div>

          <div>
            <Label htmlFor="displayName">Display name *</Label>
            <Input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="How your name appears on articles"
            />
          </div>

          <div>
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="A short author bio for readers"
              rows={5}
            />
          </div>

          <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">
              {me?.email || me?.phone || "No contact on file"}
            </span>
            {" · "}
            <span className="capitalize">
              {me?.role?.name || "contributor"}
            </span>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={isBusy}>
              {saving ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                "Save profile"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfilePage;
