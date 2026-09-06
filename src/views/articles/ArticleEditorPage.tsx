import {
  IconArrowLeft,
  IconDeviceFloppy,
  IconMessage,
  IconSend,
} from "@tabler/icons-react";
import { GraphQLError } from "graphql";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import RichTextEditor from "./RichTextEditor";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import PageSkeleton from "../../components/ui/page-skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Switch } from "../../components/ui/switch";
import { Textarea } from "../../components/ui/textarea";
import {
  CREATE_ARTICLE,
  CREATE_REVISION,
  GET_ARTICLE,
  GET_ARTICLE_ACTIVITY,
  GET_CATEGORIES,
  GET_ISSUES,
  REVIEW_REVISION,
  UPDATE_ARTICLE,
} from "../../graphql/magazine-operations";
import type {
  CreateArticleResult,
  CreateRevisionResult,
  GetArticleResult,
  GetCategoriesResult,
  GetIssuesResult,
} from "../../types/magazine-graphql";
import type { Article } from "../../redux/slices/magazineSlice";
import { addArticle, updateArticle } from "../../redux/slices/magazineSlice";
import { getRoleName } from "../../redux/slices/authSlice";
import type { RootState } from "../../redux/store";
import { useMutation, useQuery } from "@apollo/client/react";
import { PageHeader } from "../../components/admin/PageHeader";

type ReviewCommentItem = {
  id: string;
  content: string;
  created_at: string;
  reviewer?: { display_name?: string } | null;
};

type ArticleActivityResult = {
  articleActivity?: {
    review_comments?: ReviewCommentItem[];
  };
};

const ArticleEditorPage = () => {
  const { id, articleId, revisionId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);
  const roleName = getRoleName(user).toLowerCase();

  const resolvedArticleId = articleId || id;
  const isEditMode = !!resolvedArticleId;
  const canAuthorArticles = ["contributor", "editor"].includes(roleName);
  const isReviewOnly = ["reviewer", "administrator"].includes(roleName);

  const getErrorMessage = (error: unknown): string => {
    if (error instanceof GraphQLError) {
      const gqlMessage = error.extensions?.code;
      if (gqlMessage != null) return String(gqlMessage);
    }
    if (error instanceof Error) return error.message;
    return "Failed to save article";
  };

  // Form state
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [body, setBody] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedIssue, setSelectedIssue] = useState("");
  const [featured, setFeatured] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [commentsEnabled, setCommentsEnabled] = useState(true);
  const [status, setStatus] = useState("draft");
  const [editorNotes, setEditorNotes] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [language, setLanguage] = useState("en");
  const [tagInput, setTagInput] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [activeRevisionId, setActiveRevisionId] = useState(revisionId || "");

  // GraphQL Queries
  const { data: articleData, loading: articleLoading } =
    useQuery<GetArticleResult>(GET_ARTICLE, {
      variables: { id: resolvedArticleId },
      skip: !isEditMode,
    });

  const { data: activityData, refetch: refetchActivity } =
    useQuery<ArticleActivityResult>(GET_ARTICLE_ACTIVITY, {
      variables: { id: resolvedArticleId },
      skip: !isEditMode,
      fetchPolicy: "cache-and-network",
    });

  const { data: categoriesData } = useQuery<GetCategoriesResult>(
    GET_CATEGORIES,
    {
      variables: { filter: { status: "approved" } },
      skip: isReviewOnly,
    },
  );
  const { data: issuesData } = useQuery<GetIssuesResult>(GET_ISSUES, {
    skip: isReviewOnly,
  });

  // Mutations
  const [createArticleMutation, { loading: creating }] =
    useMutation<CreateArticleResult>(CREATE_ARTICLE);
  const [updateArticleMutation, { loading: updating }] =
    useMutation(UPDATE_ARTICLE);
  const [createRevisionMutation] =
    useMutation<CreateRevisionResult>(CREATE_REVISION);
  const [reviewRevisionMutation, { loading: savingComments }] =
    useMutation(REVIEW_REVISION);

  // Load article data in edit mode
  useEffect(() => {
    if (articleData?.article) {
      const article = articleData.article;
      const revision = article.current_revision;

      setTitle(revision?.title || "");
      setSlug(article.slug || "");
      setBody(revision?.body || "");
      setExcerpt(revision?.excerpt || "");
      setTags(revision?.tags || []);
      setSelectedCategories(revision?.categories || []);
      setSelectedIssue(article.issue?.id || "");
      setFeatured(article.featured || false);
      setIsAnonymous(article.is_anonymous || false);
      setCommentsEnabled(
        article.comments_enabled !== undefined
          ? article.comments_enabled
          : true,
      );
      setStatus(revision?.status || "draft");
      setEditorNotes(revision?.editor_notes || "");
      setScheduledFor(revision?.scheduled_for || "");
      setLanguage(revision?.language || "en");
      setActiveRevisionId(revisionId || revision?.id || "");
    }
  }, [articleData, revisionId]);

  // Auto-generate slug from title
  useEffect(() => {
    if (title && !isEditMode && canAuthorArticles) {
      const generatedSlug = title
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();
      setSlug(generatedSlug);
    }
  }, [title, isEditMode, canAuthorArticles]);

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && tagInput.trim()) {
      e.preventDefault();
      if (!tags.includes(tagInput.trim())) {
        setTags([...tags, tagInput.trim()]);
      }
      setTagInput("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleSave = async (saveStatus: string = "draft") => {
    if (!canAuthorArticles) {
      toast.error("Only contributors and editors can save drafts or submit");
      return;
    }

    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }

    if (!slug.trim()) {
      toast.error("Slug is required");
      return;
    }

    try {
      const baseRevisionInput = {
        title,
        body,
        excerpt,
        tags,
        categories: selectedCategories,
        language,
        status: saveStatus,
        editor_notes: editorNotes,
        scheduled_for: scheduledFor || undefined,
      };

      // Backend createArticle requires revision.article_id even though the resolver ignores it.
      const revisionInput = isEditMode
        ? baseRevisionInput
        : { ...baseRevisionInput, article_id: "temp-article-id" };

      if (isEditMode) {
        await updateArticleMutation({
          variables: {
            id: resolvedArticleId,
            input: {
              featured,
              is_anonymous: isAnonymous,
              comments_enabled: commentsEnabled,
              issue_id: selectedIssue || null,
            },
          },
        });

        const { data } = await createRevisionMutation({
          variables: {
            input: {
              article_id: resolvedArticleId,
              ...revisionInput,
            },
          },
        });

        dispatch(updateArticle(data!.createRevision! as Article));
        toast.success("Article revision created successfully");
      } else {
        const { data } = await createArticleMutation({
          variables: {
            input: {
              slug,
              featured,
              is_anonymous: isAnonymous,
              comments_enabled: commentsEnabled,
              issue_id: selectedIssue || undefined,
              revision: revisionInput,
            },
          },
        });

        const article = data!.createArticle!.article! as Article;
        dispatch(addArticle(article as Article));
        toast.success("Article created successfully");
        navigate(`/admin/articles/${String(article.id)}/edit`);
      }
    } catch (error) {
      console.log("Save error:", error);
      toast.error(getErrorMessage(error));
    }
  };

  const handleSaveComments = async () => {
    if (!reviewComment.trim()) {
      toast.error("Please enter review comments for the editors");
      return;
    }

    if (!activeRevisionId) {
      toast.error("No revision available to comment on");
      return;
    }

    try {
      await reviewRevisionMutation({
        variables: {
          id: activeRevisionId,
          input: {
            action: "comment",
            comments: [{ content: reviewComment.trim() }],
          },
        },
      });
      setReviewComment("");
      toast.success("Comments submitted for editors");
      await refetchActivity();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleSubmit = () => handleSave("submitted");
  const handleDraft = () => handleSave("draft");

  const backPath = isReviewOnly ? "/admin/submissions" : "/admin/articles";

  // Prefer comments for the active revision when activity returns mixed list
  const revisionComments = (activityData?.articleActivity?.review_comments ||
    []) as (ReviewCommentItem & { revision_id?: string })[];

  const commentsForRevision = revisionComments.filter(
    (c) => !c.revision_id || c.revision_id === activeRevisionId,
  );

  if (articleLoading) {
    return <PageSkeleton variant="form" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          isReviewOnly
            ? "Review Article"
            : isEditMode
              ? "Edit Article"
              : "New Article"
        }
        subtitle={
          isReviewOnly
            ? "Read the submission and leave notes for editors"
            : isEditMode
              ? "Create a new revision"
              : "Create your article"
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(backPath)}
            >
              <IconArrowLeft className="h-4 w-4" />
            </Button>
            {canAuthorArticles && (
              <>
                <Button
                  variant="outline"
                  onClick={handleDraft}
                  disabled={creating || updating}
                >
                  <IconDeviceFloppy className="mr-2 h-4 w-4" />
                  Save as Draft
                </Button>
                <Button onClick={handleSubmit} disabled={creating || updating}>
                  <IconSend className="mr-2 h-4 w-4" />
                  Submit for Review
                </Button>
              </>
            )}
            {isReviewOnly && (
              <Button
                onClick={handleSaveComments}
                disabled={savingComments || !reviewComment.trim()}
              >
                <IconMessage className="mr-2 h-4 w-4" />
                Save Comments
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Editor */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-xl font-semibold">Article Content</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter article title"
                  className="text-lg font-semibold"
                  disabled={isReviewOnly}
                />
              </div>

              <div>
                <Label htmlFor="slug">Slug *</Label>
                <Input
                  id="slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="article-slug"
                  disabled={isEditMode || isReviewOnly}
                />
              </div>

              <div>
                <Label htmlFor="excerpt">Excerpt</Label>
                <Textarea
                  id="excerpt"
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Brief summary of the article"
                  rows={3}
                  disabled={isReviewOnly}
                />
              </div>

              <div>
                <Label htmlFor="body">Body *</Label>
                <RichTextEditor
                  value={body}
                  onChange={setBody}
                  readOnly={isReviewOnly}
                />
              </div>

              {!isReviewOnly && (
                <div>
                  <Label htmlFor="editorNotes">Editor Notes</Label>
                  <Textarea
                    id="editorNotes"
                    value={editorNotes}
                    onChange={(e) => setEditorNotes(e.target.value)}
                    placeholder="Internal notes for editors and reviewers"
                    rows={2}
                  />
                </div>
              )}

              {!isReviewOnly && commentsForRevision.length > 0 && (
                <div className="space-y-3 rounded-md border border-border p-4">
                  <Label>Reviewer comments</Label>
                  {commentsForRevision.map((comment) => (
                    <div
                      key={comment.id}
                      className="rounded-md border border-border bg-muted/30 p-3"
                    >
                      <div className="mb-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {comment.reviewer?.display_name || "Reviewer"}
                        </span>
                        <span>
                          {new Date(comment.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">
                        {comment.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {isReviewOnly && (
            <Card>
              <CardHeader>
                <h2 className="text-xl font-semibold">Review Notes</h2>
                <p className="text-sm text-muted-foreground">
                  Submit comments for editors. You cannot draft or change the
                  article.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {commentsForRevision.length > 0 && (
                  <div className="space-y-3">
                    {commentsForRevision.map((comment) => (
                      <div
                        key={comment.id}
                        className="rounded-md border border-border bg-muted/30 p-3"
                      >
                        <div className="mb-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {comment.reviewer?.display_name || "Reviewer"}
                          </span>
                          <span>
                            {new Date(comment.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm whitespace-pre-wrap">
                          {comment.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <Label htmlFor="reviewComment">Comments for editors</Label>
                  <Textarea
                    id="reviewComment"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share feedback, requested changes, or notes for the editing team"
                    rows={5}
                  />
                </div>

                <Button
                  onClick={handleSaveComments}
                  disabled={savingComments || !reviewComment.trim()}
                  className="w-full sm:w-auto"
                >
                  <IconMessage className="mr-2 h-4 w-4" />
                  Save Comments
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h3 className="font-semibold">Metadata</h3>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="status">Status</Label>
                {isReviewOnly ? (
                  <Input
                    id="status"
                    value={status.replace("_", " ")}
                    disabled
                  />
                ) : (
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="submitted">Submitted</SelectItem>
                      <SelectItem value="in_review">In Review</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div>
                <Label htmlFor="language">Language</Label>
                {isReviewOnly ? (
                  <Input
                    id="language"
                    value={language === "am" ? "Amharic" : "English"}
                    disabled
                  />
                ) : (
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="am">Amharic</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>

              {!isReviewOnly && (
                <>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="featured">Featured Article</Label>
                    <Switch
                      id="featured"
                      checked={featured}
                      onCheckedChange={setFeatured}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <Label htmlFor="isAnonymous">Publish Anonymously</Label>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Hide your name on the published article
                      </p>
                    </div>
                    <Switch
                      id="isAnonymous"
                      checked={isAnonymous}
                      onCheckedChange={setIsAnonymous}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <Label htmlFor="commentsEnabled">Allow Comments</Label>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Turn off to disable reader comments
                      </p>
                    </div>
                    <Switch
                      id="commentsEnabled"
                      checked={commentsEnabled}
                      onCheckedChange={setCommentsEnabled}
                    />
                  </div>

                  {status === "scheduled" && (
                    <div>
                      <Label htmlFor="scheduledFor">Schedule For</Label>
                      <Input
                        id="scheduledFor"
                        type="datetime-local"
                        value={scheduledFor}
                        onChange={(e) => setScheduledFor(e.target.value)}
                      />
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {!isReviewOnly && (
            <>
              <Card>
                <CardHeader>
                  <h3 className="font-semibold">Categories</h3>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {categoriesData?.categories?.map((category) => (
                      <label
                        key={category.id}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="checkbox"
                          checked={selectedCategories.includes(category.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedCategories([
                                ...selectedCategories,
                                category.id,
                              ]);
                            } else {
                              setSelectedCategories(
                                selectedCategories.filter(
                                  (catId) => catId !== category.id,
                                ),
                              );
                            }
                          }}
                        />
                        <span>{category.name}</span>
                      </label>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <h3 className="font-semibold">Issue</h3>
                </CardHeader>
                <CardContent>
                  <Select
                    value={selectedIssue || "none"}
                    onValueChange={(value) =>
                      setSelectedIssue(value === "none" ? "" : value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select an issue" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {issuesData?.issues?.data?.map((issue) => (
                        <SelectItem key={issue.id} value={issue.id}>
                          {issue.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <h3 className="font-semibold">Tags</h3>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Input
                    placeholder="Type tag and press Enter"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleAddTag}
                  />
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-1 bg-primary text-primary-foreground rounded text-sm flex items-center gap-1"
                      >
                        {tag}
                        <button onClick={() => handleRemoveTag(tag)}>×</button>
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {isReviewOnly && selectedCategories.length > 0 && (
            <Card>
              <CardHeader>
                <h3 className="font-semibold">Categories</h3>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {selectedCategories.join(", ")}
                </p>
              </CardContent>
            </Card>
          )}

          {isReviewOnly && tags.length > 0 && (
            <Card>
              <CardHeader>
                <h3 className="font-semibold">Tags</h3>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-1 bg-primary text-primary-foreground rounded text-sm"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArticleEditorPage;
