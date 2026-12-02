import { EmptyState, PageHeader, SectionCard, Badge } from "@ratvic/ui";

export default function Cms() {
  return (
    <div>
      <PageHeader
        eyebrow="CMS"
        title="Content"
        description="Articles, pages and publication state for ratvic.com."
        actions={<Badge tone="warning">Read-only in this build</Badge>}
      />
      <SectionCard title="Article authoring" description="API implemented, editor not yet built">
        <EmptyState
          title="The CMS API exists; the authoring screen does not"
          description="POST /api/v1/cms/articles and POST /api/v1/cms/articles/{id}/publish are implemented server-side with an admin check. The rich-text editor and media library are not part of this release, so no drafting screen is shown here."
        />
      </SectionCard>
    </div>
  );
}
