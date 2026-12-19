import { useMutation, useQuery } from "@apollo/client/react";
import {
  IconBook,
  IconCalendar,
  IconEdit,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { EmptyState } from "../../components/admin/EmptyState";
import { Button } from "../../components/ui/button";
import { Card, CardHeader } from "../../components/ui/card";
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
import PageSkeleton from "../../components/ui/page-skeleton";
import {
  CREATE_ISSUE,
  DELETE_ISSUE,
  GET_ISSUES,
  UPDATE_ISSUE,
} from "../../graphql/magazine-operations";
import type { GetIssuesResult } from "../../types/magazine-graphql";
import type { Issue } from "../../redux/slices/magazineSlice";
import {
  addIssue,
  removeIssue,
  setIssues,
  updateIssue,
} from "../../redux/slices/magazineSlice";
import type { RootState } from "../../redux/store";
import { PageHeader } from "../../components/admin/PageHeader";
import { resolveMediaUrl, toDatetimeLocalValue } from "../../lib/brand";

const IssuesPage = () => {
  const dispatch = useDispatch();
  const { issues } = useSelector((state: RootState) => state.magazine);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState<any>(null);
  const [issueToDelete, setIssueToDelete] = useState<Issue | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form state
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [publishedAt, setPublishedAt] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");

  // GraphQL Queries
  const { data, loading, refetch } = useQuery<GetIssuesResult>(GET_ISSUES, {
    fetchPolicy: "cache-and-network",
  });

  // Mutations
  const [createIssueMutation] = useMutation(CREATE_ISSUE);
  const [updateIssueMutation] = useMutation(UPDATE_ISSUE);
  const [deleteIssueMutation] = useMutation(DELETE_ISSUE);

  useEffect(() => {
    if (data?.issues?.data) {
      dispatch(setIssues(data.issues.data as Issue[]));
    }
  }, [data, dispatch]);

  // Auto-generate slug from title
  useEffect(() => {
    if (title && !editingIssue) {
      const generatedSlug = title
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();
      setSlug(generatedSlug);
    }
  }, [title, editingIssue]);

  const openDialog = (issue?: any) => {
    if (issue) {
      setEditingIssue(issue);
      setTitle(issue.title);
      setSlug(issue.slug);
      setPublishedAt(toDatetimeLocalValue(issue.published_at));
      setCoverImageUrl(issue.cover_image_url || "");
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingIssue(null);
    resetForm();
  };

  const resetForm = () => {
    setTitle("");
    setSlug("");
    setPublishedAt("");
    setCoverImageUrl("");
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error("Issue title is required");
      return;
    }

    if (!slug.trim()) {
      toast.error("Slug is required");
      return;
    }

    try {
      if (editingIssue) {
        const { data } = await updateIssueMutation({
          variables: {
            id: editingIssue.id,
            input: {
              title,
              slug,
              published_at: publishedAt || undefined,
              cover_image_url: coverImageUrl || undefined,
            },
          },
        });
        dispatch(updateIssue((data as { updateIssue: Issue }).updateIssue));
        toast.success("Issue updated successfully");
      } else {
        const { data } = await createIssueMutation({
          variables: {
            input: {
              title,
              slug,
              published_at: publishedAt || undefined,
              cover_image_url: coverImageUrl || undefined,
            },
          },
        });
        dispatch(addIssue((data as { createIssue: Issue }).createIssue));
        toast.success("Issue created successfully");
      }
      closeDialog();
      refetch();
    } catch (error) {
      toast.error("Failed to save issue");
      console.error("Save error:", error);
    }
  };

  const handleDelete = async () => {
    if (!issueToDelete) return;
    setDeleting(true);
    try {
      await deleteIssueMutation({ variables: { id: issueToDelete.id } });
      dispatch(removeIssue(issueToDelete.id));
      toast.success("Issue deleted successfully");
      setIssueToDelete(null);
      refetch();
    } catch (error) {
      toast.error("Failed to delete issue");
      console.error("Delete error:", error);
    } finally {
      setDeleting(false);
    }
  };

  if (loading && issues.length === 0) {
    return <PageSkeleton variant="grid" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Magazine Issues"
        subtitle="Manage your magazine editions"
        actions={
          <Button onClick={() => openDialog()}>
            <IconPlus className="mr-2 h-4 w-4" />
            Add Issue
          </Button>
        }
      />

      {/* Issues Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {issues.length === 0 ? (
          <div className="col-span-full">
            <EmptyState
              icon={<IconBook className="h-10 w-10" />}
              title="No issues yet"
              description="Create the first magazine issue so articles can be grouped for readers."
              action={
                <Button onClick={() => openDialog()}>
                  <IconPlus className="mr-2 h-4 w-4" />
                  Add Issue
                </Button>
              }
            />
          </div>
        ) : (
          issues.map((issue) => (
            <Card
              key={issue.id}
              className="hover:shadow-lg transition-shadow"
            >
              {issue.cover_image_url && (
                <div className="aspect-video w-full overflow-hidden rounded-t-lg">
                  <img
                    src={resolveMediaUrl(issue.cover_image_url)}
                    alt={issue.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <CardHeader>
                <div className="flex flex-col gap-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold mb-1">
                      {issue.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      /{issue.slug}
                    </p>
                    {issue.published_at && (
                      <div className="flex items-center gap-1 mt-2">
                        <IconCalendar className="h-3 w-3" />
                        <span className="text-xs text-muted-foreground">
                          {new Date(issue.published_at).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openDialog(issue)}
                    >
                      <IconEdit className="mr-1.5 h-4 w-4" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setIssueToDelete(issue)}
                    >
                      <IconTrash className="mr-1.5 h-4 w-4 text-red-500" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardHeader>
            </Card>
          ))
        )}
      </div>

      {/* Add/Edit Issue Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={closeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingIssue ? "Edit Issue" : "Add New Issue"}
            </DialogTitle>
            <DialogDescription>
              {editingIssue
                ? "Update magazine issue information"
                : "Create a new magazine edition"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., መልሕቅ / ታህሳስ 2019"
              />
            </div>

            <div>
              <Label htmlFor="slug">Slug *</Label>
              <Input
                id="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="january-2025"
                disabled={!!editingIssue}
              />
            </div>

            <div>
              <Label htmlFor="publishedAt">Published Date</Label>
              <Input
                id="publishedAt"
                type="datetime-local"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="coverImageUrl">Cover Image URL</Label>
              <Input
                id="coverImageUrl"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="/images/community.jpg"
              />
              {coverImageUrl ? (
                <img
                  src={resolveMediaUrl(coverImageUrl)}
                  alt="Issue cover preview"
                  className="mt-2 h-28 w-full rounded-lg object-cover"
                />
              ) : null}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              {editingIssue ? "Update" : "Create"} Issue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(issueToDelete)}
        title="Delete this issue?"
        description={`“${issueToDelete?.title || "This issue"}” will be removed. Articles stay in the archive, but they will no longer belong to this issue.`}
        confirmLabel="Delete issue"
        destructive
        loading={deleting}
        onOpenChange={(open) => {
          if (!open) setIssueToDelete(null);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default IssuesPage;
