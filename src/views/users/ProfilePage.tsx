import { useMutation, useQuery } from "@apollo/client/react";
import {
  IconCamera,
  IconLoader2,
  IconLogout,
  IconTrash,
} from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { PageHeader } from "../../components/admin/PageHeader";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import PageSkeleton from "../../components/ui/page-skeleton";
import { Textarea } from "../../components/ui/textarea";
import {
  GET_CURRENT_USER,
  UPDATE_USER,
} from "../../graphql/magazine-operations";
import { useLogout } from "../../hooks/useGraphQL";
import { resolveMediaUrl } from "../../lib/brand";
import {
  assertUploadableImage,
  createLocalImagePreview,
  revokeLocalImagePreview,
  uploadMediaFile,
} from "../../lib/media-upload";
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

function getInitials(name?: string | null, fallback = "A") {
  const value = name?.trim();
  if (!value) return fallback;
  const parts = value.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return value.slice(0, 2).toUpperCase();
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
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const { logout, loading: loggingOut } = useLogout();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarLocalPreview, setAvatarLocalPreview] = useState("");
  const [showUrlField, setShowUrlField] = useState(false);
  const [uploading, setUploading] = useState(false);
  const avatarLocalPreviewRef = useRef("");
  const [logoutOpen, setLogoutOpen] = useState(false);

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

  useEffect(() => {
    return () => {
      revokeLocalImagePreview(avatarLocalPreviewRef.current);
    };
  }, []);

  const previewUrl = avatarLocalPreview || resolveMediaUrl(avatarUrl);
  const roleLabel = me?.role?.name || getRoleName(authUser) || "contributor";
  const isAuthorFacing = roleLabel.toLowerCase() === "contributor";
  const contact = me?.email || me?.phone || "No contact on file";
  const initials = getInitials(displayName || me?.email, "A");
  const dirty = useMemo(() => {
    if (!me) return false;
    return (
      displayName.trim() !== (me.display_name || "") ||
      bio.trim() !== (me.bio || "") ||
      avatarUrl.trim() !== (me.avatar_url || "")
    );
  }, [avatarUrl, bio, displayName, me]);

  const setAvatarPreview = (next: string) => {
    revokeLocalImagePreview(avatarLocalPreviewRef.current);
    avatarLocalPreviewRef.current = next.startsWith("blob:") ? next : "";
    setAvatarLocalPreview(avatarLocalPreviewRef.current);
  };

  const handleAvatarFile = async (file: File | null) => {
    if (!file) return;

    try {
      assertUploadableImage(file);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to upload photo"));
      return;
    }

    setAvatarPreview(createLocalImagePreview(file));
    setUploading(true);
    try {
      const media = await uploadMediaFile(file);
      setAvatarUrl(media.url);
      setAvatarPreview("");
      toast.success("Photo uploaded. Save to keep it on your profile.");
    } catch (error) {
      setAvatarPreview("");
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

      toast.success("Profile updated");
      refetch();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update profile"));
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setLogoutOpen(false);
      navigate("/auth/login");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not sign out"));
    }
  };

  if (loading && !me) {
    return <PageSkeleton variant="form" />;
  }

  const isBusy = saving || uploading;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Your profile"
        subtitle={
          isAuthorFacing
            ? "This is how readers see you on published stories."
            : "Review your account, then update the name and photo the newsroom uses."
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="h-20 bg-[linear-gradient(135deg,var(--brand-navy),#1a3a5c_55%,#c9a23a)]" />
            <CardContent className="-mt-10 space-y-4 pb-6">
              <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-primary/10 text-2xl font-semibold text-primary shadow-sm">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={displayName || "Profile photo"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>

              <div className="text-center">
                <h2 className="font-heading text-lg font-semibold text-foreground">
                  {displayName || "Unnamed author"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{contact}</p>
                <span className="mt-3 inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold capitalize text-primary">
                  {roleLabel}
                </span>
              </div>

              <p className="text-center text-sm leading-6 text-muted-foreground">
                {bio.trim() ||
                  (isAuthorFacing
                    ? "Add a short bio so readers know who wrote the piece."
                    : "Add a short bio for the newsroom and article bylines.")}
              </p>

              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <IconCamera className="mr-2 h-4 w-4" />
                )}
                {previewUrl ? "Change photo" : "Upload photo"}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-5">
              <div>
                <p className="text-sm font-semibold text-foreground">Session</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Sign out of this browser when you are done editing.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full justify-center border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setLogoutOpen(true)}
              >
                <IconLogout className="mr-2 h-4 w-4" />
                Sign out
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="space-y-6 p-5 sm:p-6">
            <div>
              <h2 className="font-heading text-base font-semibold">
                {isAuthorFacing ? "Public author details" : "Account details"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {isAuthorFacing
                  ? "Name, photo, and bio appear with your published articles."
                  : "Update the name, photo, and bio shown across the newsroom."}
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {avatarUrl ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setAvatarUrl("")}
                >
                  <IconTrash className="mr-2 h-4 w-4 text-destructive" />
                  Remove photo
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Upload a photo from the profile card, or paste an image URL.
                </p>
              )}
              <button
                type="button"
                className="text-sm font-medium text-primary hover:underline sm:ml-auto"
                onClick={() => setShowUrlField((value) => !value)}
              >
                {showUrlField ? "Hide image URL" : "Use image URL"}
              </button>
            </div>

            {showUrlField ? (
              <div className="space-y-2">
                <Label htmlFor="avatarUrl">Image URL</Label>
                <Input
                  id="avatarUrl"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://"
                />
              </div>
            ) : null}

            <p className="text-xs text-muted-foreground">
              JPEG, PNG, GIF, or WebP up to 10MB.
            </p>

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

            <div className="space-y-2">
              <Label htmlFor="displayName">Display name</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={
                  isAuthorFacing
                    ? "How your name appears on articles"
                    : "How your name appears in the newsroom"
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={
                  isAuthorFacing
                    ? "A short author bio for readers"
                    : "A short bio for the newsroom"
                }
                rows={5}
              />
            </div>

            <div className="grid gap-3 rounded-xl border border-border bg-muted/30 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Sign-in email
                </p>
                <p className="mt-1 text-sm font-medium text-foreground">
                  {contact}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Role
                </p>
                <p className="mt-1 text-sm font-medium capitalize text-foreground">
                  {roleLabel}
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                {dirty ? "You have unsaved changes." : "Profile is up to date."}
              </p>
              <Button onClick={handleSave} disabled={isBusy || !dirty}>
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

      <ConfirmDialog
        open={logoutOpen}
        title="Sign out of Melhik Admin?"
        description="You will need to sign in again to manage articles, comments, and publishing."
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        destructive
        loading={loggingOut}
        onOpenChange={setLogoutOpen}
        onConfirm={() => {
          void handleLogout();
        }}
      />
    </div>
  );
};

export default ProfilePage;
