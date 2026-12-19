import { useMutation, useQuery } from "@apollo/client/react";
import {
  IconCheck,
  IconEdit,
  IconFolderOpen,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { EmptyState } from "../../components/admin/EmptyState";
import { PageHeader } from "../../components/admin/PageHeader";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader } from "../../components/ui/card";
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs";
import { Textarea } from "../../components/ui/textarea";
import {
  CREATE_CATEGORY,
  DELETE_CATEGORY,
  GET_CATEGORIES,
  MODERATE_CATEGORY,
  UPDATE_CATEGORY,
} from "../../graphql/magazine-operations";
import { badgeClassFor, statusBadgeClass } from "../../lib/status-colors";
import type { GetCategoriesResult } from "../../types/magazine-graphql";
import type { Category } from "../../redux/slices/magazineSlice";
import {
  addCategory,
  removeCategory,
  setCategories,
  updateCategory,
} from "../../redux/slices/magazineSlice";
import { getRoleName, selectCurrentUser } from "../../redux/slices/authSlice";
import type { RootState } from "../../redux/store";
import { slugify } from "../../lib/slug";
import { resolveMediaUrl } from "../../lib/brand";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";

const CategoriesPage = () => {
  const dispatch = useDispatch();
  const { categories } = useSelector((state: RootState) => state.magazine);
  const user = useSelector(selectCurrentUser);
  const roleName = getRoleName(user);
  const canModerate = ["administrator", "editor"].includes(roleName);
  const isContributor = roleName === "contributor";

  const [activeTab, setActiveTab] = useState("approved");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [rejectingCategory, setRejectingCategory] = useState<Category | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState("");

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [layout, setLayout] = useState("article");

  const { data, loading, refetch } = useQuery<GetCategoriesResult>(
    GET_CATEGORIES,
    {
      variables: {
        filter: { status: activeTab },
      },
      fetchPolicy: "cache-and-network",
    },
  );

  const [createCategoryMutation] = useMutation(CREATE_CATEGORY);
  const [updateCategoryMutation] = useMutation(UPDATE_CATEGORY);
  const [deleteCategoryMutation] = useMutation(DELETE_CATEGORY);
  const [moderateCategoryMutation] = useMutation(MODERATE_CATEGORY);

  useEffect(() => {
    if (data?.categories) {
      dispatch(setCategories(data.categories as Category[]));
    }
  }, [data, dispatch]);

  useEffect(() => {
    refetch();
  }, [activeTab, refetch]);

  useEffect(() => {
    if (name && !editingCategory) {
      setSlug(slugify(name));
    }
  }, [name, editingCategory]);

  const openDialog = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setName(category.name);
      setSlug(category.slug);
      setDescription(category.description || "");
      setSortOrder(String(category.sort_order ?? 0));
      setCoverImageUrl(category.cover_image_url || "");
      setLayout(category.layout || "article");
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingCategory(null);
    resetForm();
  };

  const resetForm = () => {
    setName("");
    setSlug("");
    setDescription("");
    setSortOrder("0");
    setCoverImageUrl("");
    setLayout("article");
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error("Section name is required");
      return;
    }

    if (!slug.trim()) {
      toast.error("Slug is required");
      return;
    }

    try {
      if (editingCategory) {
        const { data: result } = await updateCategoryMutation({
          variables: {
            id: editingCategory.id,
            input: {
              name,
              slug,
              description: description || undefined,
              sort_order: Number(sortOrder) || 0,
              cover_image_url: coverImageUrl || undefined,
              layout,
            },
          },
        });
        dispatch(
          updateCategory(
            (result as { updateCategory: Category }).updateCategory,
          ),
        );
        toast.success("Section updated successfully");
      } else {
        const { data: result } = await createCategoryMutation({
          variables: {
            input: {
              name,
              slug,
              description: description || undefined,
              sort_order: Number(sortOrder) || 0,
              cover_image_url: coverImageUrl || undefined,
              layout,
            },
          },
        });
        const created = (result as { createCategory: Category }).createCategory;
        dispatch(addCategory(created));
        toast.success(
          created.status === "pending"
            ? "Section submitted for admin approval"
            : "Section created successfully",
        );
        if (created.status === "pending" && activeTab !== "pending") {
          setActiveTab("pending");
        }
      }
      closeDialog();
      refetch();
    } catch (error) {
      toast.error("Failed to save section");
      console.error("Save error:", error);
    }
  };

  const handleDelete = async () => {
    if (!categoryToDelete) return;
    setDeleting(true);
    try {
      await deleteCategoryMutation({ variables: { id: categoryToDelete.id } });
      dispatch(removeCategory(categoryToDelete.id));
      toast.success("Section deleted successfully");
      setCategoryToDelete(null);
      refetch();
    } catch (error) {
      toast.error("Failed to delete section");
      console.error("Delete error:", error);
    } finally {
      setDeleting(false);
    }
  };

  const handleModerate = async (
    id: string,
    action: "approve" | "reject",
    reason?: string,
  ) => {
    try {
      const { data: result } = await moderateCategoryMutation({
        variables: {
          id,
          input: { action, reason },
        },
      });
      dispatch(
        updateCategory(
          (result as { moderateCategory: Category }).moderateCategory,
        ),
      );
      toast.success(
        action === "approve" ? "Section approved" : "Section rejected",
      );
      refetch();
    } catch (error) {
      toast.error(`Failed to ${action} category`);
      console.error("Moderate error:", error);
    }
  };

  if (loading && categories.length === 0) {
    return <PageSkeleton variant="grid" />;
  }

  const renderCategoryCard = (category: Category) => (
    <Card key={category.id} className="hover:shadow-lg transition-shadow">
      <CardHeader>
        <div className="flex flex-col gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-12 h-12 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center">
              <IconFolderOpen className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-semibold">
                  {category.name}
                </h3>
                <Badge
                  className={badgeClassFor(
                    statusBadgeClass,
                    category.status || "approved",
                  )}
                >
                  {category.status || "approved"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                /{category.slug}
                {category.layout ? ` · ${category.layout}` : ""}
                {typeof category.sort_order === "number"
                  ? ` · #${category.sort_order}`
                  : ""}
              </p>
              {category.creator && (
                <p className="text-xs text-muted-foreground mt-1">
                  Proposed by {category.creator.display_name}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {canModerate && category.status === "pending" && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleModerate(category.id, "approve")}
                >
                  <IconCheck className="mr-1.5 h-4 w-4 text-green-600" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setRejectingCategory(category);
                    setRejectReason("");
                  }}
                >
                  <IconX className="mr-1.5 h-4 w-4 text-destructive" />
                  Reject
                </Button>
              </>
            )}
            {canModerate && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openDialog(category)}
                >
                  <IconEdit className="mr-1.5 h-4 w-4" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCategoryToDelete(category)}
                >
                  <IconTrash className="mr-1.5 h-4 w-4 text-red-500" />
                  Delete
                </Button>
              </>
            )}
          </div>
        </div>
      </CardHeader>
      {(category.description || category.rejection_reason) && (
        <CardContent className="space-y-2">
          {category.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {category.description}
            </p>
          )}
          {category.status === "rejected" && category.rejection_reason && (
            <p className="text-sm text-destructive">
              Rejection reason: {category.rejection_reason}
            </p>
          )}
        </CardContent>
      )}
    </Card>
  );

  const emptyMessage =
    activeTab === "pending"
      ? "No pending section proposals."
      : activeTab === "rejected"
        ? "No rejected sections."
        : "No approved sections yet.";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Magazine Sections"
        subtitle={
          isContributor
            ? "Propose magazine sections — admin approval required"
            : "Manage the public magazine sections and review proposals"
        }
        actions={
          <Button onClick={() => openDialog()}>
            <IconPlus className="mr-2 h-4 w-4" />
            {isContributor ? "Propose Section" : "Add Section"}
          </Button>
        }
      />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          {(canModerate || isContributor) && (
            <TabsTrigger value="pending">Pending</TabsTrigger>
          )}
          <TabsTrigger value="approved">Approved</TabsTrigger>
          {canModerate && <TabsTrigger value="rejected">Rejected</TabsTrigger>}
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {categories.filter(
              (category) => !category.status || category.status === activeTab,
            ).length === 0 ? (
              <div className="col-span-full">
                <EmptyState
                  icon={<IconFolderOpen className="h-10 w-10" />}
                  title={emptyMessage}
                  description="Sections organize doctrine, arts, history, current affairs, and song pieces on the public site."
                />
              </div>
            ) : (
              categories
                .filter(
                  (category) =>
                    !category.status || category.status === activeTab,
                )
                .slice()
                .sort(
                  (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
                )
                .map(renderCategoryCard)
            )}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isDialogOpen} onOpenChange={closeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCategory
                ? "Edit Section"
                : isContributor
                  ? "Propose Section"
                  : "Add New Section"}
            </DialogTitle>
            <DialogDescription>
              {editingCategory
                ? "Update section information"
                : isContributor
                  ? "Your proposal will be reviewed by an admin before it can be used"
                  : "Create a magazine section for the public site"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., መጋቢያዊ መልዕክቶች (ዶክትሪን)"
              />
            </div>

            <div>
              <Label htmlFor="slug">Slug *</Label>
              <Input
                id="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="category-slug"
                disabled={!!editingCategory}
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of this section"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sortOrder">Sort order</Label>
                <Input
                  id="sortOrder"
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="layout">Layout</Label>
                <Select value={layout} onValueChange={setLayout}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="article">Article</SelectItem>
                    <SelectItem value="poetry">Poetry</SelectItem>
                    <SelectItem value="song">Song</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="coverImageUrl">Cover image URL</Label>
              <Input
                id="coverImageUrl"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="/images/worship.jpg"
              />
              {coverImageUrl ? (
                <img
                  src={resolveMediaUrl(coverImageUrl)}
                  alt="Section cover preview"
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
              {editingCategory
                ? "Update Section"
                : isContributor
                  ? "Submit for Approval"
                  : "Create Section"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(rejectingCategory)}
        onOpenChange={(open) => {
          if (!open) {
            setRejectingCategory(null);
            setRejectReason("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject section proposal</DialogTitle>
            <DialogDescription>
              Optional note for the contributor who proposed “
              {rejectingCategory?.name}”.
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="rejectReason">Reason</Label>
            <Textarea
              id="rejectReason"
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="Why this section should not be published"
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setRejectingCategory(null);
                setRejectReason("");
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!rejectingCategory) return;
                await handleModerate(
                  rejectingCategory.id,
                  "reject",
                  rejectReason.trim() || undefined,
                );
                setRejectingCategory(null);
                setRejectReason("");
              }}
            >
              Reject section
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(categoryToDelete)}
        title="Delete this section?"
        description={`“${categoryToDelete?.name || "This section"}” will be removed from the magazine. Articles in this section will need a new home.`}
        confirmLabel="Delete section"
        destructive
        loading={deleting}
        onOpenChange={(open) => {
          if (!open) setCategoryToDelete(null);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default CategoriesPage;
