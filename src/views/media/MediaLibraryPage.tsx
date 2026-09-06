import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/admin/PageHeader";

const MediaLibraryPage = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Media Library"
        subtitle="Upload, organize, and manage magazine assets in one place."
      />

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base font-semibold">
            Coming soon
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          The media library is being prepared. Check back shortly to manage
          images, documents, and other assets.
        </CardContent>
      </Card>
    </div>
  );
};

export default MediaLibraryPage;
