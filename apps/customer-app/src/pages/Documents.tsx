import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Upload } from "lucide-react";
import { Button, DataTable, Field, PageHeader, SectionCard, Select, useToast } from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import type { DocumentView } from "@ratvic/types";
import { useAuth } from "@/lib/auth";

const kinds: DocumentView["kind"][] = ["INVOICE", "PURCHASE_ORDER", "GOODS_RECEIPT", "BILL_OF_LADING", "PACKING_LIST", "CONTRACT", "OTHER"];

export default function Documents() {
  const [kind, setKind] = useState<DocumentView["kind"]>("INVOICE");
  const [page, setPage] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { push } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const documents = useQuery({ queryKey: ["documents", page], queryFn: () => api.listDocuments({ page, size: 10 }) });

  const upload = useMutation({
    mutationFn: (file: File) => api.uploadDocument(file, kind),
    onSuccess: (doc) => {
      void queryClient.invalidateQueries({ queryKey: ["documents"] });
      push({ tone: "success", title: "Document stored", description: `${doc.fileName} was stored and hashed.` });
      if (inputRef.current) inputRef.current.value = "";
    },
    onError: (error) =>
      push({ tone: "error", title: "Upload failed", description: error instanceof Error ? error.message : "Try again." }),
  });

  const canUpload = user?.role !== "VIEWER";

  return (
    <div>
      <PageHeader
        eyebrow="Documents"
        title="Document store"
        description="Originals are stored immutably with a SHA-256 fingerprint. Metadata is tenant-scoped; downloads are authorised per request."
      />

      <SectionCard title="Upload a document" description="PDF, PNG, JPEG or WebP · up to 20 MB">
        <div className="grid gap-4 sm:grid-cols-[1fr_200px_auto] sm:items-end">
          <Field label="File" htmlFor="doc-file" required>
            <input
              id="doc-file"
              ref={inputRef}
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              disabled={!canUpload}
              className="w-full rounded-sm border border-line bg-bg px-3 py-2 text-[13px] text-ink-secondary file:mr-3 file:rounded-sm file:border-0 file:bg-surface-elevated file:px-2.5 file:py-1 file:text-xs file:text-ink"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) upload.mutate(file);
              }}
            />
          </Field>
          <Field label="Document type" htmlFor="doc-kind">
            <Select id="doc-kind" value={kind} onChange={(event) => setKind(event.target.value as DocumentView["kind"])}>
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {k.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
          </Field>
          <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={!canUpload} loading={upload.isPending} icon={<Upload className="size-4" aria-hidden />}>
            Choose file
          </Button>
        </div>
        {!canUpload ? <p className="mt-3 text-xs text-ink-muted">Viewers cannot upload. The API rejects uploads below the Analyst role.</p> : null}
      </SectionCard>

      <div className="mt-6">
        <DataTable
          caption="Stored documents"
          columns={[
            {
              key: "fileName",
              header: "File",
              render: (row) => (
                <span className="flex items-center gap-2 text-ink">
                  <FileText className="size-3.5 text-ink-muted" aria-hidden />
                  {row.fileName}
                </span>
              ),
            },
            { key: "kind", header: "Type", render: (row) => row.kind.replaceAll("_", " ") },
            { key: "sizeBytes", header: "Size", align: "right", render: (row) => `${Math.round(row.sizeBytes / 1024)} KB` },
            { key: "uploadedAt", header: "Uploaded", align: "right", render: (row) => new Date(row.uploadedAt).toLocaleDateString("en-IN") },
          ]}
          rows={documents.data?.items}
          loading={documents.isLoading}
          error={documents.error}
          onRetry={() => documents.refetch()}
          empty={{ title: "No documents yet", description: "Upload an invoice or purchase order to begin reconciliation." }}
          page={documents.data?.page}
          totalPages={documents.data?.totalPages}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
