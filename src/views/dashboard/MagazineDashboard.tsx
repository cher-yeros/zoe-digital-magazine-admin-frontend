import { useEffect, useMemo } from "react";
import { useQuery } from "@apollo/client/react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  IconArticle,
  IconEye,
  IconHeart,
  IconMessage,
  IconUsers,
  IconMail,
  IconTrendingUp,
  IconCalendar,
  IconFileText,
  IconClockHour4,
  IconPencil,
} from "@tabler/icons-react";
import { Card, CardContent, CardHeader } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import {
  GET_ANALYTICS_OVERVIEW,
  GET_ARTICLES,
  GET_TOP_ARTICLES,
  GET_SUBMISSIONS,
  GET_CONTRIBUTOR_STATS,
} from "../../graphql/magazine-operations";
import type {
  GetArticlesResult,
  GetSubmissionsResult,
  MagazineAnalyticsResult,
} from "../../types/magazine-graphql";
import type {
  AnalyticsOverview,
  Article,
} from "../../redux/slices/magazineSlice";
import {
  setAnalyticsOverview,
  setAnalyticsLoading,
  setSubmissions,
} from "../../redux/slices/magazineSlice";
import type { RootState } from "../../redux/store";
import PageSkeleton from "../../components/ui/page-skeleton";
import { badgeClassFor, statusBadgeClass } from "../../lib/status-colors";
import { ADMIN_BRAND } from "../../lib/brand";
import { parseMetadata } from "../../lib/slug";

const PENDING_STATUSES = new Set(["submitted", "in_review", "pending"]);

const MagazineDashboard = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { analyticsOverview, submissions } = useSelector(
    (state: RootState) => state.magazine,
  );
  const { user } = useSelector((state: RootState) => state.auth);
  const roleName =
    user?.role && typeof user.role === "object"
      ? (user.role as { name?: string }).name
      : (user?.role as string | undefined);
  const isContributor = roleName === "contributor";

  const last30Days = useMemo(
    () => new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    [],
  );
  const last7Days = useMemo(
    () => new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    [],
  );
  const submissionsVariables = useMemo(
    () => ({
      status: "submitted",
      pagination: { limit: 5 },
    }),
    [],
  );
  const myArticlesVariables = useMemo(
    () => ({
      pagination: { limit: 50 },
    }),
    [],
  );

  const { data: analyticsData, loading: analyticsQueryLoading } =
    useQuery<MagazineAnalyticsResult>(GET_ANALYTICS_OVERVIEW, {
      variables: { since: last30Days },
      fetchPolicy: "cache-and-network",
      skip: isContributor,
    });

  const { data: topArticlesData } = useQuery<MagazineAnalyticsResult>(
    GET_TOP_ARTICLES,
    {
      variables: {
        since: last7Days,
        metric: "views",
        limit: 5,
      },
      skip: isContributor,
    },
  );

  const { data: submissionsData } = useQuery<GetSubmissionsResult>(
    GET_SUBMISSIONS,
    {
      variables: submissionsVariables,
      skip: isContributor,
    },
  );

  const { data: contributorStatsData } = useQuery<MagazineAnalyticsResult>(
    GET_CONTRIBUTOR_STATS,
    {
      variables: { since: last30Days },
      skip: isContributor,
    },
  );

  const { data: myArticlesData, loading: myArticlesLoading } =
    useQuery<GetArticlesResult>(GET_ARTICLES, {
      variables: myArticlesVariables,
      fetchPolicy: "cache-and-network",
      skip: !isContributor,
    });

  const { data: recentArticlesData } = useQuery<GetArticlesResult>(GET_ARTICLES, {
    variables: { pagination: { limit: 8 } },
    fetchPolicy: "cache-and-network",
    skip: isContributor,
  });

  const myArticles = useMemo(
    () => (myArticlesData?.articles?.data as Article[] | undefined) || [],
    [myArticlesData],
  );

  const recentArticles = useMemo(
    () =>
      (recentArticlesData?.articles?.data as Article[] | undefined) || [],
    [recentArticlesData],
  );

  const draftArticles = useMemo(
    () =>
      myArticles.filter(
        (article) =>
          (article.current_revision?.status || "draft").toLowerCase() ===
          "draft",
      ),
    [myArticles],
  );

  const pendingArticles = useMemo(
    () =>
      myArticles.filter((article) =>
        PENDING_STATUSES.has(
          (article.current_revision?.status || "").toLowerCase(),
        ),
      ),
    [myArticles],
  );

  const publishedCount = useMemo(
    () =>
      myArticles.filter(
        (article) =>
          (article.current_revision?.status || "").toLowerCase() ===
          "published",
      ).length,
    [myArticles],
  );

  useEffect(() => {
    if (analyticsData?.analyticsOverview) {
      dispatch(
        setAnalyticsOverview(
          analyticsData.analyticsOverview as AnalyticsOverview,
        ),
      );
      dispatch(setAnalyticsLoading(false));
    }
  }, [analyticsData, dispatch]);

  useEffect(() => {
    if (submissionsData?.submissions?.data) {
      dispatch(setSubmissions(submissionsData.submissions.data as Article[]));
    }
  }, [submissionsData, dispatch]);

  useEffect(() => {
    if (!isContributor) {
      dispatch(setAnalyticsLoading(analyticsQueryLoading));
    }
  }, [analyticsQueryLoading, dispatch, isContributor]);

  if (
    (isContributor && myArticlesLoading && myArticles.length === 0) ||
    (!isContributor && analyticsQueryLoading && !analyticsOverview)
  ) {
    return <PageSkeleton variant="dashboard" showHeader={false} />;
  }

  const stats = analyticsOverview || {
    total_articles: 0,
    total_published: 0,
    total_views: 0,
    total_likes: 0,
    total_comments: 0,
    total_subscribers: 0,
  };

  type StatCard = {
    title: string;
    value: string | number;
    icon: typeof IconArticle;
    color: string;
    bgColor: string;
    onClick?: () => void;
  };

  const staffStatCards: StatCard[] = [
    {
      title: "Total Articles",
      value: stats.total_articles,
      icon: IconArticle,
      color: "text-primary",
      bgColor: "bg-accent",
      onClick: () => navigate("/admin/articles"),
    },
    {
      title: "Published",
      value: stats.total_published,
      icon: IconCalendar,
      color: "text-[var(--brand-navy)]",
      bgColor: "bg-accent",
      onClick: () => navigate("/admin/articles?status=published"),
    },
    {
      title: "Total Views",
      value: stats.total_views.toLocaleString(),
      icon: IconEye,
      color: "text-secondary-foreground",
      bgColor: "bg-[color-mix(in_srgb,var(--spark-gold),white_85%)]",
    },
    {
      title: "Total Likes",
      value: stats.total_likes.toLocaleString(),
      icon: IconHeart,
      color: "text-destructive",
      bgColor: "bg-rose-100 dark:bg-rose-950/40",
    },
    {
      title: "Comments",
      value: stats.total_comments.toLocaleString(),
      icon: IconMessage,
      color: "text-amber-600",
      bgColor: "bg-amber-100 dark:bg-amber-950/40",
      onClick: () => navigate("/admin/comments"),
    },
    {
      title: "Subscribers",
      value: stats.total_subscribers.toLocaleString(),
      icon: IconMail,
      color: "text-[var(--brand-navy-light)]",
      bgColor: "bg-accent",
      onClick: () => navigate("/admin/subscriptions"),
    },
  ];

  const contributorStatCards: StatCard[] = [
    {
      title: "Drafts",
      value: draftArticles.length,
      icon: IconPencil,
      color: "text-muted-foreground",
      bgColor: "bg-muted",
      onClick: () => navigate("/admin/articles?status=draft"),
    },
    {
      title: "Pending Review",
      value: pendingArticles.length,
      icon: IconClockHour4,
      color: "text-amber-700",
      bgColor: "bg-amber-100 dark:bg-amber-950/40",
      onClick: () => navigate("/admin/articles?status=submitted"),
    },
    {
      title: "Published",
      value: publishedCount,
      icon: IconCalendar,
      color: "text-[var(--brand-navy)]",
      bgColor: "bg-accent",
      onClick: () => navigate("/admin/articles?status=published"),
    },
    {
      title: "My Articles",
      value: myArticles.length,
      icon: IconFileText,
      color: "text-primary",
      bgColor: "bg-accent",
      onClick: () => navigate("/admin/articles"),
    },
  ];

  const formatStatus = (status?: string) =>
    (status || "draft").replace(/_/g, " ");

  const renderArticleHighlight = (article: Article) => {
    const status = article.current_revision?.status || "draft";
    return (
      <div
        key={article.id}
        className="flex cursor-pointer items-start justify-between gap-4 rounded-lg p-3 hover:bg-muted/50"
        onClick={() => navigate(`/admin/articles/${article.id}/edit`)}
      >
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-1 font-semibold">
            {article.current_revision?.title || "Untitled"}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
            {article.current_revision?.excerpt ||
              `Updated ${new Date(article.updated_at).toLocaleDateString()}`}
          </p>
        </div>
        <Badge className={badgeClassFor(statusBadgeClass, status)}>
          {formatStatus(status)}
        </Badge>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl bg-brand-gradient p-6 text-white shadow-brand-lg sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">
          {ADMIN_BRAND.name}
        </p>
        <h1 className="font-heading mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Welcome back, {user?.display_name || "User"}
        </h1>
        <p className="mt-2 max-w-xl text-sm text-white/80">
          {isContributor
            ? "Track your drafts and pending submissions, then keep writing."
            : "Publish መልሕቅ pieces, review submissions, and keep the public magazine current."}
        </p>
        {!isContributor ? (
          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              className="bg-[var(--spark-gold)] text-[var(--brand-navy)] hover:bg-[var(--spark-gold-light)]"
              onClick={() => navigate("/admin/articles/new")}
            >
              New article
            </Button>
            <Button
              variant="outline"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              onClick={() => window.open(ADMIN_BRAND.publicSiteUrl, "_blank")}
            >
              Open public site
            </Button>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {(isContributor ? contributorStatCards : staffStatCards).map((stat) => (
          <Card
            key={stat.title}
            className={`transition-transform hover:-translate-y-0.5 ${
              stat.onClick ? "cursor-pointer" : ""
            }`}
            role={stat.onClick ? "button" : undefined}
            onClick={stat.onClick}
          >
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="mb-1 text-sm text-muted-foreground">
                    {stat.title}
                  </p>
                  <p className="font-heading text-3xl font-bold tracking-tight">
                    {stat.value}
                  </p>
                </div>
                <div className={`rounded-lg p-3 ${stat.bgColor}`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {isContributor ? (
          <>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Draft Highlights</h2>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/admin/articles?status=draft")}
                  >
                    View All
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {draftArticles.length === 0 ? (
                  <div className="space-y-4 py-4 text-center">
                    <p className="text-muted-foreground">No drafts yet</p>
                    <Button onClick={() => navigate("/admin/articles/new")}>
                      <IconPencil className="mr-2 h-4 w-4" />
                      Start a Draft
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {draftArticles.slice(0, 5).map(renderArticleHighlight)}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Pending Highlights</h2>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/admin/articles?status=submitted")}
                  >
                    View All
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {pendingArticles.length === 0 ? (
                  <p className="py-8 text-center text-muted-foreground">
                    Nothing waiting for review
                  </p>
                ) : (
                  <div className="space-y-2">
                    {pendingArticles.slice(0, 5).map(renderArticleHighlight)}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-xl font-semibold">Quick Actions</h2>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => navigate("/admin/articles/new")}
                  >
                    <IconArticle className="mr-2 h-4 w-4" />
                    Create New Article
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => navigate("/admin/articles")}
                  >
                    <IconFileText className="mr-2 h-4 w-4" />
                    Browse My Articles
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => navigate("/admin/categories")}
                  >
                    <IconCalendar className="mr-2 h-4 w-4" />
                    Manage Sections
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Recent articles</h2>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/admin/articles")}
                  >
                    View all
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {recentArticles.length === 0 ? (
                  <p className="py-8 text-center text-muted-foreground">
                    No articles yet
                  </p>
                ) : (
                  <div className="space-y-2">
                    {recentArticles.slice(0, 6).map((article) => {
                      const metadata = parseMetadata(article.metadata);
                      const authorLabel =
                        typeof metadata.author_label === "string"
                          ? metadata.author_label
                          : article.author?.display_name;
                      return (
                        <button
                          key={article.id}
                          type="button"
                          className="flex w-full items-start justify-between gap-4 rounded-lg p-3 text-left hover:bg-muted/50"
                          onClick={() =>
                            navigate(`/admin/articles/${article.id}/edit`)
                          }
                        >
                          <div className="min-w-0 flex-1">
                            <h3 className="line-clamp-1 font-semibold">
                              {article.current_revision?.title || "Untitled"}
                            </h3>
                            <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
                              {authorLabel || "Unknown author"}
                            </p>
                          </div>
                          <Badge
                            className={badgeClassFor(
                              statusBadgeClass,
                              article.current_revision?.status || "draft",
                            )}
                          >
                            {formatStatus(article.current_revision?.status)}
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Pending Submissions</h2>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/admin/submissions")}
                  >
                    View All
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {submissions.length === 0 ? (
                  <p className="py-8 text-center text-muted-foreground">
                    No pending submissions
                  </p>
                ) : (
                  <div className="space-y-4">
                    {submissions.slice(0, 5).map((article) => (
                      <div
                        key={article.id}
                        className="flex cursor-pointer items-start justify-between gap-4 rounded-lg p-3 hover:bg-muted/50"
                        onClick={() =>
                          navigate(`/admin/articles/${article.id}/edit`)
                        }
                      >
                        <div className="flex-1">
                          <h3 className="line-clamp-1 font-semibold">
                            {article.current_revision?.title || "Untitled"}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            By{" "}
                            {article.is_anonymous
                              ? "Anonymous"
                              : article.author?.display_name}
                            {article.is_anonymous &&
                            article.author?.display_name
                              ? ` (${article.author.display_name})`
                              : ""}
                          </p>
                        </div>
                        <Badge className="bg-primary text-primary-foreground">
                          New
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">
                    Top Articles (7 days)
                  </h2>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/admin/articles?status=published")}
                  >
                    View published
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {!topArticlesData?.topArticles ||
                topArticlesData.topArticles.length === 0 ? (
                  <p className="py-8 text-center text-muted-foreground">
                    No data available
                  </p>
                ) : (
                  <div className="space-y-4">
                    {topArticlesData.topArticles.map(
                      (item: any, index: number) => (
                        <div
                          key={item.article.id}
                          className="flex cursor-pointer items-start gap-4 rounded-lg p-3 hover:bg-muted/50"
                          onClick={() =>
                            navigate(`/admin/articles/${item.article.id}/edit`)
                          }
                        >
                          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground">
                            {index + 1}
                          </div>
                          <div className="flex-1">
                            <h3 className="line-clamp-1 font-semibold">
                              {item.article.current_revision?.title}
                            </h3>
                            <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <IconEye className="h-3 w-3" />
                                {item.views.toLocaleString()}
                              </span>
                              <span className="flex items-center gap-1">
                                <IconHeart className="h-3 w-3" />
                                {item.likes.toLocaleString()}
                              </span>
                              <span className="flex items-center gap-1">
                                <IconMessage className="h-3 w-3" />
                                {item.comments.toLocaleString()}
                              </span>
                            </div>
                          </div>
                          <IconTrendingUp className="h-5 w-5 text-primary" />
                        </div>
                      ),
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {contributorStatsData?.contributorStats && (
              <Card>
                <CardHeader>
                  <h2 className="text-xl font-semibold">
                    Top Contributors (30 days)
                  </h2>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {contributorStatsData.contributorStats
                      .slice(0, 5)
                      .map((stat: any) => (
                        <div
                          key={stat.user.id}
                          className="flex items-center justify-between rounded-lg p-3 hover:bg-muted/50"
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                              {stat.user.avatar_url ? (
                                <img
                                  src={stat.user.avatar_url}
                                  alt={stat.user.display_name}
                                  className="h-10 w-10 rounded-full object-cover"
                                />
                              ) : (
                                <span className="font-semibold">
                                  {stat.user.display_name
                                    .charAt(0)
                                    .toUpperCase()}
                                </span>
                              )}
                            </div>
                            <div>
                              <p className="font-semibold">
                                {stat.user.display_name}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {stat.total_published} published
                              </p>
                            </div>
                          </div>
                          <div className="text-right text-sm">
                            <p className="font-semibold">
                              {stat.total_views.toLocaleString()} views
                            </p>
                            <p className="text-muted-foreground">
                              {stat.total_likes.toLocaleString()} likes
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <h2 className="text-xl font-semibold">Quick Actions</h2>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {["editor", "administrator"].includes(roleName || "") && (
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => navigate("/admin/articles/new")}
                    >
                      <IconArticle className="mr-2 h-4 w-4" />
                      Create New Article
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => navigate("/admin/issues")}
                  >
                    <IconCalendar className="mr-2 h-4 w-4" />
                    Manage Issues
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => navigate("/admin/submissions")}
                  >
                    <IconEye className="mr-2 h-4 w-4" />
                    Review Submissions
                  </Button>
                  {roleName === "administrator" && (
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => navigate("/admin/users")}
                    >
                      <IconUsers className="mr-2 h-4 w-4" />
                      Manage Users
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => navigate("/admin/categories")}
                  >
                    <IconCalendar className="mr-2 h-4 w-4" />
                    Manage Sections
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default MagazineDashboard;
