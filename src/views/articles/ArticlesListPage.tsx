import { useMutation, useQuery } from "@apollo/client/react";
import {
  IconEdit,
  IconEye,
  IconPlus,
  IconSearch,
  IconTrash,
} from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { EmptyState } from "../../components/admin/EmptyState";
import { PageHeader, FilterChip } from "../../components/admin/PageHeader";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import PageSkeleton from "../../components/ui/page-skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import {
  DELETE_ARTICLE,
  GET_ARTICLES,
  GET_CATEGORIES,
} from "../../graphql/magazine-operations";
import { useDebounce } from "../../hooks/useDebounce";
import { badgeClassFor, statusBadgeClass } from "../../lib/status-colors";
import { parseMetadata, parseStringList } from "../../lib/slug";
import type {
  GetArticlesResult,
  GetCategoriesResult,
} from "../../types/magazine-graphql";
import type { Article } from "../../redux/slices/magazineSlice";
import {
  removeArticle,
  setArticles,
  setArticlesLoading,
  setFilters,
} from "../../redux/slices/magazineSlice";
import { useAppSelector } from "../../redux/hooks";
import { getRoleName, selectCurrentUser } from "../../redux/slices/authSlice";

const STATUS_CHIPS = [
  { value: "all", label: "All" },
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Submitted" },
  { value: "in_review", label: "In review" },
  { value: "approved", label: "Approved" },
  { value: "published", label: "Published" },
];

function formatDate(value?: string) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function authorName(article: Article) {
  const metadata = parseMetadata(article.metadata);
  const label =
    typeof metadata.author_label === "string" ? metadata.author_label.trim() : "";
  if (article.is_anonymous) return "Anonymous";
  return label || article.author?.display_name || "Unknown author";
}

const ArticlesListPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const { articles, filters } = useAppSelector((state) => state.magazine);
  const user = useAppSelector(selectCurrentUser);
  const canCreateArticles = ["contributor", "editor", "administrator"].includes(
    getRoleName(user).toLowerCase(),
  );

  const statusFromUrl = searchParams.get("status");
  const queryFromUrl = searchParams.get("q");
  const [searchQuery, setSearchQuery] = useState(
    queryFromUrl || filters.searchQuery || "",
  );
  const [statusFilter, setStatusFilter] = useState(
    statusFromUrl || filters.status || "all",
  );
  const [categoryFilter, setCategoryFilter] = useState(
    filters.category || "all",
  );
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const debouncedSearch = useDebounce(searchQuery, 300);

  useEffect(() => {
    if (statusFromUrl) {
      setStatusFilter(statusFromUrl);
    }
  }, [statusFromUrl]);

  useEffect(() => {
    if (queryFromUrl !== null) {
      setSearchQuery(queryFromUrl);
    }
  }, [queryFromUrl]);

  const { data: categoriesData } = useQuery<GetCategoriesResult>(GET_CATEGORIES);

  const { data, loading } = useQuery<GetArticlesResult>(GET_ARTICLES, {
    variables: {
      filter: {
        status: statusFilter !== "all" ? statusFilter : undefined,
        category: categoryFilter !== "all" ? categoryFilter : undefined,
        search: debouncedSearch || undefined,
      },
      pagination: {
        limit: 50,
      },
    },
    fetchPolicy: "cache-and-network",
  });

  const [deleteArticleMutation, { loading: deleting }] =
    useMutation(DELETE_ARTICLE);

  const categoryNames = useMemo(() => {
    const map = new Map<string, string>();
    categoriesData?.categories?.forEach((category) => {
      map.set(category.id, category.name);
      if (category.slug) map.set(category.slug, category.name);
    });
    return map;
  }, [categoriesData]);

  useEffect(() => {
    if (data?.articles?.data) {
      dispatch(setArticles(data.articles.data as Article[]));
      dispatch(setArticlesLoading(false));
    }
  }, [data, dispatch]);

  useEffect(() => {
    dispatch(setArticlesLoading(loading));
  }, [loading, dispatch]);

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    dispatch(setFilters({ searchQuery: value }));
    const next = new URLSearchParams(searchParams);
    if (value.trim()) next.set("q", value.trim());
    else next.delete("q");
    setSearchParams(next, { replace: true });
  };

  const handleStatusFilter = (value: string) => {
    setStatusFilter(value);
    dispatch(setFilters({ status: value }));
    const next = new URLSearchParams(searchParams);
    if (value !== "all") next.set("status", value);
    else next.delete("status");
    setSearchParams(next, { replace: true });
  };

  const handleCategoryFilter = (value: string) => {
    setCategoryFilter(value);
    dispatch(setFilters({ category: value }));
  };

  const handleDelete = async () => {
    if (!pendingDeleteId) return;
    try {
      await deleteArticleMutation({ variables: { id: pendingDeleteId } });
      dispatch(removeArticle(pendingDeleteId));
      toast.success("Article deleted");
      setPendingDeleteId(null);
    } catch (error) {
      toast.error("Failed to delete article");
      console.error("Delete error:", error);
    }
  };

  const sectionLabel = (article: Article) => {
    const tokens = [...new Set(parseStringList(article.current_revision?.categories))];
    const names = tokens
      .map((token) => categoryNames.get(token))
      .filter((name): name is string => Boolean(name));
    return names.join(" · ");
  };

  if (loading && articles.length === 0) {
    return <PageSkeleton variant="list" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Articles"
        subtitle="Write, review, and publish magazine pieces"
        actions={
          canCreateArticles ? (
            <Button onClick={() => navigate("/admin/articles/new")}>
              <IconPlus className="mr-2 h-4 w-4" />
              New Article
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1.4fr_1fr]">
            <div className="relative">
              <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by title or excerpt..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={categoryFilter} onValueChange={handleCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by section" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sections</SelectItem>
                {categoriesData?.categories?.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            {STATUS_CHIPS.map((chip) => (
              <FilterChip
                key={chip.value}
                active={statusFilter === chip.value}
                onClick={() => handleStatusFilter(chip.value)}
              >
                {chip.label}
              </FilterChip>
            ))}
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <p className="text-sm text-muted-foreground">Updating articles…</p>
      ) : null}

      {articles.length === 0 ? (
        <EmptyState
          title="No articles match this view"
          description="Try another search or section, or create a new magazine piece."
          action={
            canCreateArticles ? (
              <Button onClick={() => navigate("/admin/articles/new")}>
                <IconPlus className="mr-2 h-4 w-4" />
                New Article
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-brand">
          <div className="hidden grid-cols-[minmax(0,1.8fr)_140px_120px_140px_168px] gap-4 border-b border-border bg-muted/40 px-5 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground lg:grid">
            <span>Article</span>
            <span>Section</span>
            <span>Status</span>
            <span>Updated</span>
            <span className="text-right">Actions</span>
          </div>
          <div className="divide-y divide-border">
            {articles.map((article) => {
              const status = article.current_revision?.status || "draft";
              return (
                <div
                  key={article.id}
                  className="grid gap-3 px-5 py-4 transition hover:bg-muted/30 lg:grid-cols-[minmax(0,1.8fr)_140px_120px_140px_168px] lg:items-center lg:gap-4"
                >
                  <button
                    type="button"
                    className="min-w-0 text-left"
                    onClick={() =>
                      navigate(`/admin/articles/${article.id}/edit`)
                    }
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading text-base font-semibold text-[var(--heading-color)]">
                        {article.current_revision?.title || "Untitled"}
                      </h3>
                      {article.featured ? (
                        <Badge className="bg-[var(--spark-gold)] text-[var(--brand-navy)]">
                          Featured
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {article.current_revision?.excerpt || "No excerpt yet"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {authorName(article)}
                      {article.issue?.title ? ` · ${article.issue.title}` : ""}
                    </p>
                  </button>

                  <p className="text-sm text-muted-foreground">
                    {sectionLabel(article) || "Unassigned"}
                  </p>

                  <div>
                    <Badge className={badgeClassFor(statusBadgeClass, status)}>
                      {status.replace("_", " ")}
                    </Badge>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    {formatDate(article.updated_at)}
                  </p>

                  <div className="flex flex-wrap justify-start gap-2 lg:justify-end">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(`/admin/articles/${article.id}/preview`)
                      }
                    >
                      <IconEye className="h-4 w-4" />
                      Preview
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(`/admin/articles/${article.id}/edit`)
                      }
                    >
                      <IconEdit className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Delete ${article.current_revision?.title || "article"}`}
                      onClick={() => setPendingDeleteId(article.id)}
                    >
                      <IconTrash className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="Delete this article?"
        description="This removes the article from the admin workspace. Published pieces will no longer appear on the public site."
        confirmLabel="Delete article"
        destructive
        loading={deleting}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteId(null);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default ArticlesListPage;
