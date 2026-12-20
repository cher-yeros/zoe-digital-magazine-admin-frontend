import {
  IconArrowLeft,
  IconDeviceFloppy,
  IconLoader2,
  IconMessage,
  IconPhoto,
  IconRocket,
  IconSend,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react";
import { GraphQLError } from "graphql";
import { useEffect, useRef, useState } from "react";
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
import { Badge } from "../../components/ui/badge";
import {
  CREATE_ARTICLE,
  CREATE_REVISION,
  GET_ARTICLE,
  GET_ARTICLE_ACTIVITY,
  GET_CATEGORIES,
  GET_ISSUES,
  PUBLISH_REVISION,
  REVIEW_REVISION,
  UPDATE_ARTICLE,
} from "../../graphql/magazine-operations";
import { badgeClassFor, statusBadgeClass } from "../../lib/status-colors";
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
import { parseMetadata, parseStringList, slugify } from "../../lib/slug";
import { resolveMediaUrl } from "../../lib/brand";
import {
  assertUploadableImage,
  createLocalImagePreview,
  revokeLocalImagePreview,
  uploadMediaFile,
} from "../../lib/media-upload";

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
  const canAuthorArticles = ["contributor", "editor", "administrator"].includes(
    roleName,
  );
  const canPublish = ["editor", "administrator"].includes(roleName);
  const isReviewOnly = roleName === "reviewer";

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
  const [language, setLanguage] = useState("am");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [coverLocalPreview, setCoverLocalPreview] = useState("");
  const [coverUploading, setCoverUploading] = useState(false);
  const [bodyPhotoUploading, setBodyPhotoUploading] = useState(false);
  const coverLocalPreviewRef = useRef("");
  const mediaUploading = coverUploading || bodyPhotoUploading;
  const coverPreviewSrc =
    coverLocalPreview || (coverImageUrl ? resolveMediaUrl(coverImageUrl) : "");
  const [showCoverUrlField, setShowCoverUrlField] = useState(false);
  const coverFileRef = useRef<HTMLInputElement>(null);
  const [contentType, setContentType] = useState("article");
  const [authorLabel, setAuthorLabel] = useState("");
  const [songTitle, setSongTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [year, setYear] = useState("");
  const [arranger, setArranger] = useState("");
  const [mix, setMix] = useState("");
  const [lyrics, setLyrics] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [activeRevisionId, setActiveRevisionId] = useState(revisionId || "");

  // GraphQL Queries
  const { data: articleData, loading: articleLoading } =
    useQuery<GetArticleResult>(GET_ARTICLE, {
      variables: { id: resolvedArticleId },
      skip: !isEditMode,
      fetchPolicy: "cache-and-network",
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
  const [publishRevisionMutation, { loading: publishing }] =
    useMutation(PUBLISH_REVISION);

  // Load article data in edit mode
  useEffect(() => {
    if (articleData?.article) {
      const article = articleData.article;
      const revision = article.current_revision;
      const metadata = parseMetadata(article.metadata);

      setTitle(revision?.title || "");
      setSlug(article.slug || "");
      setBody(revision?.body || "");
      setExcerpt(revision?.excerpt || "");
      setTags(parseStringList(revision?.tags));
      setSelectedCategories(parseStringList(revision?.categories));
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
      setLanguage(revision?.language || "am");
      revokeLocalImagePreview(coverLocalPreviewRef.current);
      coverLocalPreviewRef.current = "";
      setCoverLocalPreview("");
      setCoverImageUrl(String(metadata.cover_image_url || ""));
      setContentType(String(metadata.content_type || "article"));
      setAuthorLabel(String(metadata.author_label || ""));
      setSongTitle(String(metadata.song_title || ""));
      setArtist(String(metadata.artist || ""));
      setAlbum(String(metadata.album || ""));
      setYear(String(metadata.year || ""));
      setArranger(String(metadata.arranger || ""));
      setMix(String(metadata.mix || ""));
      setLyrics(
        Array.isArray(metadata.lyrics)
          ? metadata.lyrics.map(String).join("\n")
          : String(metadata.lyrics || ""),
      );
      setActiveRevisionId(revisionId || revision?.id || "");
    }
  }, [articleData, revisionId]);

  // Auto-generate slug from title
  useEffect(() => {
    if (title && !isEditMode && canAuthorArticles) {
      setSlug(slugify(title));
    }
  }, [title, isEditMode, canAuthorArticles]);

  const setCoverPreview = (next: string) => {
    revokeLocalImagePreview(coverLocalPreviewRef.current);
    coverLocalPreviewRef.current = next.startsWith("blob:") ? next : "";
    setCoverLocalPreview(coverLocalPreviewRef.current);
  };

  useEffect(() => {
    return () => {
      revokeLocalImagePreview(coverLocalPreviewRef.current);
    };
  }, []);

  const handleCoverFile = async (file: File | null) => {
    if (!file) return;

    try {
      assertUploadableImage(file);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to upload cover image",
      );
      return;
    }

    const localPreview = createLocalImagePreview(file);
    setCoverPreview(localPreview);
    setCoverUploading(true);

    try {
      const media = await uploadMediaFile(file);
      setCoverImageUrl(media.url);
      setCoverPreview("");
      toast.success("Cover image uploaded. Save to keep it on the article.");
    } catch (error) {
      setCoverPreview("");
      toast.error(
        error instanceof Error ? error.message : "Failed to upload cover image",
      );
    } finally {
      setCoverUploading(false);
    }
  };

  const clearCoverImage = () => {
    setCoverPreview("");
    setCoverImageUrl("");
  };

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

  const handleSave = async (
    saveStatus: string = "draft",
    options?: { silent?: boolean; stay?: boolean },
  ) => {
    if (!canAuthorArticles) {
      toast.error(
        "Only contributors, editors, and administrators can save drafts or submit",
      );
      return null;
    }

    if (mediaUploading) {
      toast.error("Wait for the image upload to finish");
      return null;
    }

    if (/blob:/i.test(body)) {
      toast.error("Wait for the image upload to finish");
      return null;
    }

    if (!title.trim()) {
      toast.error("Title is required");
      return null;
    }

    if (!slug.trim()) {
      toast.error("Slug is required");
      return null;
    }

    const plainBody = body
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .trim();
    if (
      (saveStatus === "submitted" || saveStatus === "approved") &&
      !plainBody &&
      !lyrics.trim()
    ) {
      toast.error("Add article body or poem/song lines before submitting");
      return null;
    }

    try {
      const metadata = {
        cover_image_url: coverImageUrl || null,
        content_type: contentType,
        author_label: authorLabel || null,
        song_title: songTitle || null,
        artist: artist || null,
        album: album || null,
        year: year || null,
        arranger: arranger || null,
        mix: mix || null,
        lyrics: lyrics
          ? lyrics.split("\n").map((line) => line.trimEnd())
          : null,
      };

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
              metadata,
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

        const revisionId = data?.createRevision?.id || "";
        if (revisionId) setActiveRevisionId(revisionId);
        dispatch(updateArticle(data!.createRevision! as Article));
        if (!options?.silent) {
          toast.success("Article revision saved");
        }
        return { articleId: resolvedArticleId, revisionId };
      } else {
        const { data } = await createArticleMutation({
          variables: {
            input: {
              slug,
              featured,
              is_anonymous: isAnonymous,
              comments_enabled: commentsEnabled,
              issue_id: selectedIssue || undefined,
              metadata,
              revision: revisionInput,
            },
          },
        });

        const article = data!.createArticle!.article! as Article;
        const revisionId = data?.createArticle?.revision?.id || "";
        dispatch(addArticle(article as Article));
        if (!options?.silent) {
          toast.success("Article created successfully");
        }
        if (!options?.stay) {
          navigate(`/admin/articles/${String(article.id)}/edit`);
        }
        return { articleId: String(article.id), revisionId };
      }
    } catch (error) {
      console.log("Save error:", error);
      toast.error(getErrorMessage(error));
      return null;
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

  const handlePublish = async () => {
    if (!canPublish) {
      toast.error("Only editors and administrators can publish");
      return;
    }

    const saved = await handleSave("approved", { silent: true, stay: true });
    if (!saved?.revisionId) {
      toast.error("Save the article before publishing");
      return;
    }

    try {
      await publishRevisionMutation({
        variables: {
          id: saved.revisionId,
          input: { notify: false },
        },
      });
      setStatus("published");
      toast.success("Article published to the public site");
      if (!isEditMode) {
        navigate(`/admin/articles/${saved.articleId}/edit`);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const backPath = isReviewOnly ? "/admin/submissions" : "/admin/articles";
  const saveDraftRef = useRef(handleDraft);
  saveDraftRef.current = handleDraft;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (canAuthorArticles) {
          void saveDraftRef.current();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canAuthorArticles]);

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
      <div className="sticky top-0 z-20 -mx-4 border-b border-border/70 bg-background/90 px-4 py-3 backdrop-blur md:-mx-6 md:px-6 lg:-mx-8 lg:px-8">
        <PageHeader
          className="mb-0"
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
                ? "Save with Ctrl+S. Publish when the piece is ready for readers."
                : "Write the piece, choose a section, then save or publish."
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={badgeClassFor(statusBadgeClass, status)}>
                {status.replace("_", " ")}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(backPath)}
                aria-label="Back"
              >
                <IconArrowLeft className="h-4 w-4" />
              </Button>
              {canAuthorArticles && (
                <>
                  <Button
                    variant="outline"
                    onClick={handleDraft}
                    disabled={
                      creating || updating || publishing || mediaUploading
                    }
                  >
                    <IconDeviceFloppy className="mr-2 h-4 w-4" />
                    Save draft
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleSubmit}
                    disabled={
                      creating || updating || publishing || mediaUploading
                    }
                  >
                    <IconSend className="mr-2 h-4 w-4" />
                    Submit
                  </Button>
                  {canPublish ? (
                    <Button
                      onClick={handlePublish}
                      disabled={
                        creating || updating || publishing || mediaUploading
                      }
                    >
                      <IconRocket className="mr-2 h-4 w-4" />
                      {publishing ? "Publishing..." : "Publish"}
                    </Button>
                  ) : null}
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
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Editor */}
        <div className="space-y-6 lg:col-span-2">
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
                  placeholder="ርዕስ / Article title"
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
                  placeholder="አጭር ማጠቃለያ for cards and search"
                  rows={3}
                  disabled={isReviewOnly}
                />
              </div>

              <div>
                <Label htmlFor="body">Body *</Label>
                <RichTextEditor
                  value={body}
                  onChange={setBody}
                  onUploadingChange={setBodyPhotoUploading}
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
        <div className="space-y-6 lg:sticky lg:top-28 lg:self-start">
          <Card>
            <CardHeader>
              <h3 className="font-semibold">Metadata</h3>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="status">Status</Label>
                {isReviewOnly || status === "published" ? (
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
                {status === "published" ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Saving creates a new revision. Publish again to update the
                    public site.
                  </p>
                ) : null}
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
                  <h3 className="font-semibold">Public presentation</h3>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="coverImageFile">Cover image</Label>
                      <button
                        type="button"
                        className="text-xs font-medium text-primary hover:underline"
                        onClick={() => setShowCoverUrlField((value) => !value)}
                      >
                        {showCoverUrlField ? "Hide image URL" : "Use image URL"}
                      </button>
                    </div>
                    <input
                      ref={coverFileRef}
                      id="coverImageFile"
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        void handleCoverFile(e.target.files?.[0] ?? null);
                        e.target.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => coverFileRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        void handleCoverFile(e.dataTransfer.files?.[0] ?? null);
                      }}
                      disabled={coverUploading}
                      className="relative flex min-h-32 w-full flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-muted/20 text-left transition hover:border-primary/40 hover:bg-muted/40 disabled:cursor-wait disabled:opacity-70"
                    >
                      {coverPreviewSrc ? (
                        <img
                          src={coverPreviewSrc}
                          alt="Cover preview"
                          className="h-36 w-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                          <IconPhoto className="h-6 w-6 text-muted-foreground" />
                          <p className="text-sm font-medium text-foreground">
                            Upload a cover image
                          </p>
                          <p className="text-xs text-muted-foreground">
                            JPEG, PNG, GIF, or WebP up to 10MB
                          </p>
                        </div>
                      )}
                      {coverUploading && coverPreviewSrc ? (
                        <div className="absolute inset-0 flex items-center justify-center bg-background/70">
                          <IconLoader2 className="h-6 w-6 animate-spin text-primary" />
                        </div>
                      ) : null}
                    </button>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => coverFileRef.current?.click()}
                        disabled={coverUploading}
                      >
                        {coverUploading ? (
                          <IconLoader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <IconUpload className="mr-2 h-4 w-4" />
                        )}
                        {coverPreviewSrc ? "Change image" : "Upload image"}
                      </Button>
                      {coverPreviewSrc ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={clearCoverImage}
                          disabled={coverUploading}
                        >
                          <IconTrash className="mr-2 h-4 w-4 text-destructive" />
                          Remove
                        </Button>
                      ) : null}
                    </div>
                    {showCoverUrlField ? (
                      <div className="space-y-2">
                        <Label htmlFor="coverImageUrl">Cover image URL</Label>
                        <Input
                          id="coverImageUrl"
                          value={coverImageUrl}
                          onChange={(e) => {
                            setCoverPreview("");
                            setCoverImageUrl(e.target.value);
                          }}
                          placeholder="/images/worship.jpg or uploaded image URL"
                        />
                      </div>
                    ) : null}
                    <p className="text-xs text-muted-foreground">
                      Drop an image here or choose a file. Save the article to
                      keep the cover.
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="contentType">Content type</Label>
                    <Select value={contentType} onValueChange={setContentType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="article">Article</SelectItem>
                        <SelectItem value="poetry">Poetry</SelectItem>
                        <SelectItem value="song">
                          Song recommendation
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="authorLabel">Author label</Label>
                    <Input
                      id="authorLabel"
                      value={authorLabel}
                      onChange={(e) => setAuthorLabel(e.target.value)}
                      placeholder="Shown on the public site"
                    />
                  </div>
                  {contentType === "song" && (
                    <>
                      <div>
                        <Label htmlFor="songTitle">Song title</Label>
                        <Input
                          id="songTitle"
                          value={songTitle}
                          onChange={(e) => setSongTitle(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="artist">Artist</Label>
                        <Input
                          id="artist"
                          value={artist}
                          onChange={(e) => setArtist(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="album">Album</Label>
                        <Input
                          id="album"
                          value={album}
                          onChange={(e) => setAlbum(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="year">Year</Label>
                        <Input
                          id="year"
                          value={year}
                          onChange={(e) => setYear(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="arranger">Arranger</Label>
                        <Input
                          id="arranger"
                          value={arranger}
                          onChange={(e) => setArranger(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="mix">Mix</Label>
                        <Input
                          id="mix"
                          value={mix}
                          onChange={(e) => setMix(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="lyrics">Lyrics</Label>
                        <Textarea
                          id="lyrics"
                          value={lyrics}
                          onChange={(e) => setLyrics(e.target.value)}
                          rows={8}
                          placeholder="One line per row"
                        />
                      </div>
                    </>
                  )}
                  {contentType === "poetry" && (
                    <div>
                      <Label htmlFor="lyrics">Poem lines</Label>
                      <Textarea
                        id="lyrics"
                        value={lyrics}
                        onChange={(e) => setLyrics(e.target.value)}
                        rows={8}
                        placeholder="One line per row. Leave a blank line between stanzas."
                      />
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <h3 className="font-semibold">Sections</h3>
                  <p className="text-xs text-muted-foreground">
                    Choose where this piece appears on the public site.
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {categoriesData?.categories?.map((category) => {
                      const selected = selectedCategories.includes(category.id);
                      return (
                        <button
                          key={category.id}
                          type="button"
                          onClick={() => {
                            setSelectedCategories(
                              selected
                                ? selectedCategories.filter(
                                    (catId) => catId !== category.id,
                                  )
                                : [...selectedCategories, category.id],
                            );
                          }}
                          className={`rounded-full border px-3 py-1.5 text-sm transition ${
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
                          }`}
                        >
                          {category.name}
                        </button>
                      );
                    })}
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
