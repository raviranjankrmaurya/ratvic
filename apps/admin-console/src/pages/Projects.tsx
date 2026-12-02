import { EmptyState, PageHeader, SectionCard, Badge } from "@ratvic/ui";

export default function Projects() {
  return (
    <div>
      <PageHeader
        eyebrow="Projects"
        title="Delivery projects"
        description="Implementation projects for customer organisations: scope, phase and acceptance criteria."
        actions={<Badge tone="warning">Module not enabled in this build</Badge>}
      />
      <SectionCard title="No projects recorded" description="The projects module is scoped but not implemented">
        <EmptyState
          title="Project tracking is not part of this build"
          description="Delivery projects are currently tracked outside the platform. The module has a defined schema (organisation, phase, scope, acceptance criteria, owner) but no screens or endpoints ship in this release — so this page reports that rather than showing a mock board."
        />
      </SectionCard>
    </div>
  );
}
