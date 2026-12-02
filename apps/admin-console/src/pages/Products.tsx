import { useQuery } from "@tanstack/react-query";
import { Badge, PageHeader, SectionCard } from "@ratvic/ui";
import { adminApi } from "@/lib/admin-api";

export default function Products() {
  const products = useQuery({ queryKey: ["admin", "products"], queryFn: adminApi.products });

  return (
    <div>
      <PageHeader
        eyebrow="Product management"
        title="Product catalogue"
        description="The capabilities this platform ships. Catalogue data is configuration, versioned with the release."
      />
      <div className="grid gap-4 md:grid-cols-2">
        {(products.data ?? []).map((product) => (
          <SectionCard
            key={product.code}
            title={product.name}
            description={product.description}
            actions={<Badge tone={product.status === "GENERAL_AVAILABILITY" ? "success" : product.status === "BETA" ? "warning" : "neutral"}>{product.status.replaceAll("_", " ")}</Badge>}
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">{product.code}</p>
          </SectionCard>
        ))}
      </div>
    </div>
  );
}
