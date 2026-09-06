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

const CategoriesPage = () => {
  const dispatch = useDispatch();
  const { categories } = useSelector((state: RootState) => state.magazine);
  const user = useSelector(selectCurrentUser);
  const roleName = getRoleName(user);
  const canModerate = ["administrator", "editor"].includes(roleName);
  const isContributor = roleName === "contributor";

  const [activeTab, setActiveTab] = useState(
    canModerate ? "pending" : "approved",
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");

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
      const generatedSlug = name
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();
      setSlug(generatedSlug);
    }
  }, [name, editingCategory]);

  const openDialog = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setName(category.name);
      setSlug(category.slug);
      setDescription(category.description || "");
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
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error("Category name is required");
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
            },
          },
        });
        dispatch(
          updateCategory(
            (result as { updateCategory: Category }).updateCategory,
          ),
        );
        toast.success("Category updated successfully");
      } else {
        const { data: result } = await createCategoryMutation({
          variables: {
            input: {
              name,
              slug,
              description: description || undefined,
            },
          },
        });
        const created = (result as { createCategory: Category }).createCategory;
        dispatch(addCategory(created));
        toast.success(
          created.status === "pending"
            ? "Category submitted for admin approval"
            : "Category created successfully",
        );
        if (created.status === "pending" && activeTab !== "pending") {
          setActiveTab("pending");
        }
      }
      closeDialog();
      refetch();
    } catch (error) {
      toast.error("Failed to save category");
      console.error("Save error:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this category?")) return;

    try {
      await deleteCategoryMutation({ variables: { id } });
      dispatch(removeCategory(id));
      toast.success("Category deleted successfully");
      refetch();
    } catch (error) {
      toast.error("Failed to delete category");
      console.error("Delete error:", error);
    }
  };

  const handleModerate = async (id: string, action: "approve" | "reject") => {
    let reason: string | undefined;
    if (action === "reject") {
      reason = prompt("Reason for rejection (optional):") || undefined;
    }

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
        action === "approve" ? "Category approved" : "Category rejected",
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
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center">
              <IconFolderOpen className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-semibold truncate">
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
              <p className="text-sm text-muted-foreground">/{category.slug}</p>
              {category.creator && (
                <p className="text-xs text-muted-foreground mt-1">
                  Proposed by {category.creator.display_name}
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-1 shrink-0">
            {canModerate && category.status === "pending" && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  title="Approve"
                  onClick={() => handleModerate(category.id, "approve")}
                >
                  <IconCheck className="h-4 w-4 text-green-600" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  title="Reject"
                  onClick={() => handleModerate(category.id, "reject")}
                >
                  <IconX className="h-4 w-4 text-destructive" />
                </Button>
              </>
            )}
            {canModerate && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => openDialog(category)}
                >
                  <IconEdit className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(category.id)}
                >
                  <IconTrash className="h-4 w-4 text-red-500" />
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
      ? "No pending category proposals."
      : activeTab === "rejected"
        ? "No rejected categories."
        : "No approved categories yet.";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        subtitle={
          isContributor
            ? "Propose categories for articles — admin approval required"
            : "Organize articles and review contributor proposals"
        }
        actions={
          <Button onClick={() => openDialog()}>
            <IconPlus className="mr-2 h-4 w-4" />
            {isContributor ? "Propose Category" : "Add Category"}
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.length === 0 ? (
              <Card className="col-span-full">
                <CardContent className="py-12 text-center">
                  <IconFolderOpen className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">{emptyMessage}</p>
                </CardContent>
              </Card>
            ) : (
              categories.map(renderCategoryCard)
            )}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isDialogOpen} onOpenChange={closeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCategory
                ? "Edit Category"
                : isContributor
                  ? "Propose Category"
                  : "Add New Category"}
            </DialogTitle>
            <DialogDescription>
              {editingCategory
                ? "Update category information"
                : isContributor
                  ? "Your proposal will be reviewed by an admin before it can be used"
                  : "Create a new category for organizing articles"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Faith, Youth Life, Leadership"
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
                placeholder="Brief description of this category"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              {editingCategory
                ? "Update Category"
                : isContributor
                  ? "Submit for Approval"
                  : "Create Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CategoriesPage;
