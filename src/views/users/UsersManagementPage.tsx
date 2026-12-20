import { useMutation, useQuery } from "@apollo/client/react";
import {
  IconCamera,
  IconEdit,
  IconLoader2,
  IconMail,
  IconMailForward,
  IconPlus,
  IconSearch,
  IconTrash,
} from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import PageSkeleton from "../../components/ui/page-skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Switch } from "../../components/ui/switch";
import {
  CREATE_USER,
  DELETE_USER,
  GET_ROLES,
  GET_USERS,
  INVITE_USER,
  RESEND_VERIFICATION_EMAIL,
  UPDATE_USER,
} from "../../graphql/magazine-operations";
import type {
  GetRolesResult,
  GetUsersResult,
} from "../../types/magazine-graphql";
import type { User as MagazineUser } from "../../redux/slices/magazineSlice";
import {
  addUser,
  removeUser,
  setUsers,
  setUsersLoading,
  updateUser,
} from "../../redux/slices/magazineSlice";
import type { RootState } from "../../redux/store";
import { PageHeader } from "../../components/admin/PageHeader";
import { badgeClassFor, roleBadgeClass } from "../../lib/status-colors";
import {
  assertUploadableImage,
  createLocalImagePreview,
  revokeLocalImagePreview,
  uploadMediaFile,
} from "../../lib/media-upload";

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

const UsersManagementPage = () => {
  const dispatch = useDispatch();
  const { users } = useSelector((state: RootState) => state.magazine);

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [userToDelete, setUserToDelete] = useState<MagazineUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form state
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarLocalPreview, setAvatarLocalPreview] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const avatarFileRef = useRef<HTMLInputElement>(null);
  const avatarLocalPreviewRef = useRef("");

  // GraphQL Queries
  const { data, loading, refetch } = useQuery<GetUsersResult>(GET_USERS, {
    variables: {
      filter: {
        role: roleFilter !== "all" ? roleFilter : undefined,
      },
    },
    fetchPolicy: "cache-and-network",
  });

  const { data: rolesData } = useQuery<GetRolesResult>(GET_ROLES);

  // Mutations
  const [createUserMutation, { loading: createLoading }] =
    useMutation(CREATE_USER);
  const [updateUserMutation, { loading: updateLoading }] =
    useMutation(UPDATE_USER);
  const [deleteUserMutation] = useMutation(DELETE_USER);
  const [inviteUserMutation] = useMutation(INVITE_USER);
  const [resendVerificationMutation, { loading: resendLoading }] = useMutation(
    RESEND_VERIFICATION_EMAIL,
  );

  const isSubmitting = createLoading || updateLoading;

  useEffect(() => {
    if (data?.users?.data) {
      dispatch(setUsers(data.users.data as MagazineUser[]));
      dispatch(setUsersLoading(false));
    }
  }, [data, dispatch]);

  useEffect(() => {
    dispatch(setUsersLoading(loading));
  }, [loading, dispatch]);

  const filteredUsers = users.filter(
    (user) =>
      user.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const openDialog = (user?: any) => {
    if (user) {
      setEditingUser(user);
      setEmail(user.email || "");
      setPhone(user.phone || "");
      setDisplayName(user.display_name);
      setBio(user.bio || "");
      setAvatarPreview("");
      setAvatarUrl(user.avatar_url || "");
      setSelectedRole(user.role.id);
      setIsActive(user.is_active);
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingUser(null);
    resetForm();
  };

  const setAvatarPreview = (next: string) => {
    revokeLocalImagePreview(avatarLocalPreviewRef.current);
    avatarLocalPreviewRef.current = next.startsWith("blob:") ? next : "";
    setAvatarLocalPreview(avatarLocalPreviewRef.current);
  };

  useEffect(() => {
    return () => {
      revokeLocalImagePreview(avatarLocalPreviewRef.current);
    };
  }, []);

  const resetForm = () => {
    setEmail("");
    setPhone("");
    setDisplayName("");
    setBio("");
    setAvatarPreview("");
    setAvatarUrl("");
    setSelectedRole("");
    setIsActive(true);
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
    setAvatarUploading(true);
    try {
      const media = await uploadMediaFile(file);
      setAvatarUrl(media.url);
      setAvatarPreview("");
      toast.success("Photo uploaded");
    } catch (error) {
      setAvatarPreview("");
      toast.error(getErrorMessage(error, "Failed to upload photo"));
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (avatarUploading) {
      toast.error("Wait for the photo to finish uploading");
      return;
    }

    if (!displayName.trim()) {
      toast.error("Display name is required");
      return;
    }

    if (!email && !phone) {
      toast.error("Email or phone is required");
      return;
    }

    if (!selectedRole) {
      toast.error("Role is required");
      return;
    }

    try {
      if (editingUser) {
        const { data } = await updateUserMutation({
          variables: {
            id: editingUser.id,
            input: {
              email: email || undefined,
              phone: phone || undefined,
              display_name: displayName,
              bio: bio || undefined,
              avatar_url: avatarUrl || undefined,
              role_id: selectedRole,
              is_active: isActive,
            },
          },
        });
        dispatch(updateUser((data as { updateUser: MagazineUser }).updateUser));
        toast.success("User updated successfully");
      } else {
        const { data } = await createUserMutation({
          variables: {
            input: {
              email: email || undefined,
              phone: phone || undefined,
              display_name: displayName,
              bio: bio || undefined,
              avatar_url: avatarUrl || undefined,
              role_id: selectedRole,
              is_active: isActive,
            },
          },
        });
        dispatch(addUser((data as { createUser: MagazineUser }).createUser));
        toast.success(
          email
            ? "User created. A verification email with login credentials was sent."
            : "User created successfully",
        );
      }
      closeDialog();
      refetch();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to save user"));
      console.error("Save error:", error);
    }
  };

  const handleDelete = async () => {
    if (!userToDelete) return;
    setDeleting(true);
    try {
      await deleteUserMutation({ variables: { id: userToDelete.id } });
      dispatch(removeUser(userToDelete.id));
      toast.success("User deleted successfully");
      setUserToDelete(null);
      refetch();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete user"));
      console.error("Delete error:", error);
    } finally {
      setDeleting(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim()) {
      toast.error("Email is required");
      return;
    }

    try {
      await inviteUserMutation({
        variables: {
          input: {
            email: inviteEmail,
          },
        },
      });
      toast.success("Invitation sent successfully!");
      setIsInviteDialogOpen(false);
      setInviteEmail("");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to send invitation"));
      console.error("Invite error:", error);
    }
  };

  const handleResendVerification = async (id: string) => {
    try {
      await resendVerificationMutation({ variables: { id } });
      toast.success("Verification email resent");
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Failed to resend verification email"),
      );
    }
  };

  const getRoleBadge = (roleName: string) => {
    return (
      <Badge className={badgeClassFor(roleBadgeClass, roleName)}>
        {roleName}
      </Badge>
    );
  };

  if (loading && users.length === 0) {
    return <PageSkeleton variant="table" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users Management"
        subtitle="Manage contributors, editors, and reviewers"
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsInviteDialogOpen(true)}
            >
              <IconMail className="mr-2 h-4 w-4" />
              Invite User
            </Button>
            <Button onClick={() => openDialog()}>
              <IconPlus className="mr-2 h-4 w-4" />
              Add User
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <IconSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {rolesData?.roles?.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted">
                <tr>
                  <th className="text-left p-4 font-semibold">User</th>
                  <th className="text-left p-4 font-semibold">Contact</th>
                  <th className="text-left p-4 font-semibold">Role</th>
                  <th className="text-left p-4 font-semibold">Status</th>
                  <th className="text-left p-4 font-semibold">Joined</th>
                  <th className="text-right p-4 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="text-center py-12 text-muted-foreground"
                    >
                      No users found
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.id} className="border-t hover:bg-muted/50">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            {user.avatar_url ? (
                              <img
                                src={user.avatar_url}
                                alt={user.display_name}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <span className="text-lg font-semibold">
                                {user.display_name.charAt(0).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div>
                            <p className="font-semibold">{user.display_name}</p>
                            {user.bio && (
                              <p className="text-sm text-muted-foreground line-clamp-1">
                                {user.bio}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="text-sm">
                          {user.email && <p>{user.email}</p>}
                          {user.phone && (
                            <p className="text-muted-foreground">
                              {user.phone}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="p-4">{getRoleBadge(user.role.name)}</td>
                      <td className="p-4">
                        <div className="flex flex-col gap-1.5">
                          {user.is_active ? (
                            <Badge
                              variant="outline"
                              className="w-fit bg-green-100 text-green-800"
                            >
                              Active
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="w-fit bg-gray-100"
                            >
                              Inactive
                            </Badge>
                          )}
                          {user.email &&
                            (user.email_verified ? (
                              <Badge
                                variant="outline"
                                className="w-fit bg-[var(--brand-navy-light)]/15 text-[var(--brand-navy)]"
                              >
                                Email verified
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="w-fit bg-amber-100 text-amber-800"
                              >
                                Pending verification
                              </Badge>
                            ))}
                        </div>
                      </td>
                      <td className="p-4 text-sm text-muted-foreground">
                        {user.created_at
                          ? new Date(user.created_at).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="p-4">
                        <div className="flex justify-end gap-2">
                          {user.email && !user.email_verified && (
                            <Button
                              size="sm"
                              variant="outline"
                              title="Resend verification email"
                              disabled={resendLoading}
                              onClick={() => handleResendVerification(user.id)}
                            >
                              <IconMailForward className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openDialog(user)}
                          >
                            <IconEdit className="mr-1.5 h-4 w-4" />
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setUserToDelete(user)}
                          >
                            <IconTrash className="mr-1.5 h-4 w-4 text-red-500" />
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit User Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={closeDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingUser ? "Edit User" : "Add New User"}
            </DialogTitle>
            <DialogDescription>
              {editingUser
                ? "Update user information and permissions"
                : "Create a new user account. If an email is provided, they will receive a verification email with login credentials."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1234567890"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="displayName">Display Name *</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="John Doe"
              />
            </div>

            <div>
              <Label>Author photo</Label>
              <div className="mt-2 flex items-center gap-4">
                <div className="relative">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-lg font-semibold">
                    {avatarLocalPreview || avatarUrl ? (
                      <img
                        src={avatarLocalPreview || avatarUrl}
                        alt={displayName || "Author"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (displayName || "?").charAt(0).toUpperCase()
                    )}
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full"
                    onClick={() => avatarFileRef.current?.click()}
                    disabled={avatarUploading}
                    aria-label="Upload author photo"
                  >
                    {avatarUploading ? (
                      <IconLoader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <IconCamera className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <input
                    ref={avatarFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      void handleAvatarFile(e.target.files?.[0] ?? null);
                      e.target.value = "";
                    }}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <Input
                    value={avatarUrl}
                    onChange={(e) => {
                      setAvatarPreview("");
                      setAvatarUrl(e.target.value);
                    }}
                    placeholder="Photo URL or upload an image"
                  />
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Brief author bio"
                rows={4}
              />
            </div>

            <div>
              <Label htmlFor="role">Role *</Label>
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  {rolesData?.roles?.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.name} - {role.description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="isActive">Active User</Label>
              <Switch
                id="isActive"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={closeDialog}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || avatarUploading}
            >
              {isSubmitting ? (
                <>
                  <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                  {editingUser ? "Updating..." : "Creating..."}
                </>
              ) : (
                <>{editingUser ? "Update" : "Create"} User</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Invite User Dialog */}
      <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite User</DialogTitle>
            <DialogDescription>
              Send an invitation email to a new contributor
            </DialogDescription>
          </DialogHeader>

          <div>
            <Label htmlFor="inviteEmail">Email Address *</Label>
            <Input
              id="inviteEmail"
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="contributor@example.com"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsInviteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleInvite}>
              <IconMail className="mr-2 h-4 w-4" />
              Send Invitation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(userToDelete)}
        title="Delete this user?"
        description={`${userToDelete?.display_name || "This user"} will lose access to the admin workspace.`}
        confirmLabel="Delete user"
        destructive
        loading={deleting}
        onOpenChange={(open) => {
          if (!open) setUserToDelete(null);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default UsersManagementPage;
