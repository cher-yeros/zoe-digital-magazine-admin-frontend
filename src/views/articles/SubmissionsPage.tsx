import { useMutation, useQuery } from "@apollo/client/react";
import { IconCheck, IconClock, IconEye, IconX } from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import PageSkeleton from "../../components/ui/page-skeleton";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs";
import {
  GET_CATEGORIES,
  GET_SUBMISSIONS,
  REVIEW_REVISION,
} from "../../graphql/magazine-operations";
import type {
  GetCategoriesResult,
  GetSubmissionsResult,
} from "../../types/magazine-graphql";
import { ConfirmDialog } from "../../components/admin/ConfirmDialog";
import { EmptyState } from "../../components/admin/EmptyState";
import { parseStringList } from "../../lib/slug";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import type { Article } from "../../redux/slices/magazineSlice";
import {
  setArticlesLoading,
  setSubmissions,
} from "../../redux/slices/magazineSlice";
import type { RootState } from "../../redux/store";
import { getRoleName } from "../../redux/slices/authSlice";
import { PageHeader } from "../../components/admin/PageHeader";
import { badgeClassFor, statusBadgeClass } from "../../lib/status-colors";

const SubmissionsPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { submissions } = useSelector((state: RootState) => state.magazine);
  const user = useSelector((state: RootState) => state.auth.user);
  const roleName = getRoleName(user).toLowerCase();
  const canDecideSubmissions = ["administrator", "editor"].includes(roleName);

  const [activeTab, setActiveTab] = useState("submitted");
  const [rejectRevisionId, setRejectRevisionId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [approveRevisionId, setApproveRevisionId] = useState<string | null>(
    null,
  );
  const [approving, setApproving] = useState(false);

  // GraphQL Query
  const { data: categoriesData } = useQuery<GetCategoriesResult>(GET_CATEGORIES, {
    variables: { filter: { status: "approved" } },
  });

  const { data, loading, refetch } = useQuery<GetSubmissionsResult>(
    GET_SUBMISSIONS,
    {
      variables: {
        status: activeTab === "all" ? undefined : activeTab,
        pagination: {
          limit: 50,
        },
      },
      fetchPolicy: "cache-and-network",
    },
  );

  // Review Mutation
  const [reviewRevisionMutation] = useMutation(REVIEW_REVISION);

  useEffect(() => {
    if (data?.submissions?.data) {
      dispatch(setSubmissions(data.submissions.data as Article[]));
      dispatch(setArticlesLoading(false));
    }
  }, [data, dispatch]);

  useEffect(() => {
    dispatch(setArticlesLoading(loading));
  }, [loading, dispatch]);

  useEffect(() => {
    refetch();
  }, [activeTab, refetch]);

  const handleReview = (articleId: string, revisionId: string) => {
    navigate(`/admin/articles/${articleId}/review/${revisionId}`);
  };

  const handleQuickApprove = async () => {
    if (!approveRevisionId) return;
    setApproving(true);
    try {
      await reviewRevisionMutation({
        variables: {
          id: approveRevisionId,
          input: {
            action: "approve",
            comments: [],
          },
        },
      });
      toast.success("Submission approved successfully");
      setApproveRevisionId(null);
      refetch();
    } catch (error) {
      toast.error("Failed to approve submission");
      console.error("Approve error:", error);
    } finally {
      setApproving(false);
    }
  };

  const handleQuickReject = async () => {
    if (!rejectRevisionId || !rejectReason.trim()) {
      toast.error("Please enter a rejection reason");
      return;
    }
    try {
      await reviewRevisionMutation({
        variables: {
          id: rejectRevisionId,
          input: {
            action: "reject",
            comments: [
              {
                content: rejectReason.trim(),
              },
            ],
          },
        },
      });
      toast.success("Submission rejected");
      setRejectRevisionId(null);
      setRejectReason("");
      refetch();
    } catch (error) {
      toast.error("Failed to reject submission");
      console.error("Reject error:", error);
    }
  };

  const categoryNames = useMemo(() => {
    const map = new Map<string, string>();
    categoriesData?.categories?.forEach((category) => {
      map.set(category.id, category.name);
      if (category.slug) map.set(category.slug, category.name);
    });
    return map;
  }, [categoriesData]);

  const getStatusBadge = (status: string) => {
    return (
      <Badge className={badgeClassFor(statusBadgeClass, status)}>
        {status.replace("_", " ").toUpperCase()}
      </Badge>
    );
  };

  if (loading && submissions.length === 0) {
    return <PageSkeleton variant="list" />;
  }

  const renderSubmissionsList = () => {
    if (submissions.length === 0) {
      return (
        <EmptyState
          icon={<IconClock className="h-10 w-10" />}
          title="Nothing in this queue"
          description="New submissions will appear here when contributors send work for review."
        />
      );
    }

    return submissions.map((article) => (
      <Card key={article.id} className="hover:shadow-lg transition-shadow">
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-xl font-semibold">
                  {article.current_revision?.title || "Untitled"}
                </h3>
                {getStatusBadge(
                  article.current_revision?.status || "submitted",
                )}
              </div>

              <p className="text-muted-foreground mb-3 line-clamp-2">
                {article.current_revision?.excerpt || "No excerpt available"}
              </p>

              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>
                  By{" "}
                  {article.is_anonymous
                    ? "Anonymous"
                    : article.author?.display_name}
                  {article.is_anonymous && article.author?.display_name
                    ? ` (${article.author.display_name})`
                    : ""}
                </span>
                <span>•</span>
                <span>
                  Submitted {new Date(article.created_at).toLocaleDateString()}
                </span>
                {parseStringList(article.current_revision?.categories).length >
                  0 && (
                  <>
                    <span>•</span>
                    <span>
                      {[
                        ...new Set(
                          parseStringList(article.current_revision?.categories),
                        ),
                      ]
                        .map((token) => categoryNames.get(token))
                        .filter((name): name is string => Boolean(name))
                        .join(" · ") || "Unassigned"}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  handleReview(article.id, article.current_revision?.id || "")
                }
              >
                <IconEye className="mr-2 h-4 w-4" />
                Review
              </Button>

              {canDecideSubmissions &&
                article.current_revision?.status === "submitted" && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-green-600 hover:text-green-700"
                      onClick={() =>
                        setApproveRevisionId(
                          article.current_revision?.id || "",
                        )
                      }
                    >
                      <IconCheck className="mr-1 h-4 w-4" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 hover:text-red-700"
                      onClick={() => {
                        setRejectRevisionId(
                          article.current_revision?.id || "",
                        );
                        setRejectReason("");
                      }}
                    >
                      <IconX className="mr-1 h-4 w-4" />
                      Reject
                    </Button>
                  </>
                )}
            </div>
          </div>
        </CardContent>
      </Card>
    ));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Submissions"
        subtitle="Review and manage article submissions"
      />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="submitted">
            Submitted
            {submissions.filter(
              (s) => s.current_revision?.status === "submitted",
            ).length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {
                  submissions.filter(
                    (s) => s.current_revision?.status === "submitted",
                  ).length
                }
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="in_review">
            In Review
            {submissions.filter(
              (s) => s.current_revision?.status === "in_review",
            ).length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {
                  submissions.filter(
                    (s) => s.current_revision?.status === "in_review",
                  ).length
                }
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="approved">Approved</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4 mt-6">
          {renderSubmissionsList()}
        </TabsContent>
      </Tabs>

      <Dialog
        open={Boolean(rejectRevisionId)}
        onOpenChange={(open) => {
          if (!open) {
            setRejectRevisionId(null);
            setRejectReason("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject submission</DialogTitle>
            <DialogDescription>
              Tell the contributor what needs to change before this piece can
              move forward.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rejectReason">Reason</Label>
            <Textarea
              id="rejectReason"
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              rows={4}
              placeholder="Share the editorial reason for rejection"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setRejectRevisionId(null);
                setRejectReason("");
              }}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleQuickReject}>
              Reject submission
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(approveRevisionId)}
        title="Approve this submission?"
        description="The piece will move to approved and can then be published to the public magazine."
        confirmLabel="Approve"
        loading={approving}
        onOpenChange={(open) => {
          if (!open) setApproveRevisionId(null);
        }}
        onConfirm={handleQuickApprove}
      />
    </div>
  );
};

export default SubmissionsPage;
