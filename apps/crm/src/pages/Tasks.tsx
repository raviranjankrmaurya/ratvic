import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { Button, DataTable, Field, Input, PageHeader, SectionCard, useToast } from "@ratvic/ui";
import { api } from "@ratvic/api-client";

export default function Tasks() {
  const [title, setTitle] = useState("");
  const [page, setPage] = useState(0);
  const { push } = useToast();
  const queryClient = useQueryClient();

  const tasks = useQuery({ queryKey: ["crm", "tasks", page], queryFn: () => api.listTasks({ page, size: 10 }) });

  const create = useMutation({
    mutationFn: () => api.createTask({ title }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "tasks"] });
      push({ tone: "success", title: "Task created" });
      setTitle("");
    },
    onError: (error) => push({ tone: "error", title: "Could not create task", description: error instanceof Error ? error.message : "Try again." }),
  });

  const complete = useMutation({
    mutationFn: (id: string) => api.completeTask(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "tasks"] });
      push({ tone: "success", title: "Task completed" });
    },
    onError: (error) => push({ tone: "error", title: "Could not complete task", description: error instanceof Error ? error.message : "Try again." }),
  });

  return (
    <div>
      <PageHeader eyebrow="Tasks" title="Open tasks" description="Assigned to you, newest first. Completing a task writes an audit entry." />

      <SectionCard title="Add a task">
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Task" htmlFor="task-title" required>
            <Input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Send the reconciliation pre-read" />
          </Field>
          <Button size="sm" loading={create.isPending} onClick={() => create.mutate()} disabled={title.trim().length < 3}>
            Add task
          </Button>
        </div>
      </SectionCard>

      <div className="mt-6">
        <DataTable
          caption="Open tasks"
          columns={[
            { key: "title", header: "Task", render: (row) => <span className="text-ink">{row.title}</span> },
            { key: "dueAt", header: "Due", align: "right", render: (row) => (row.dueAt ? new Date(row.dueAt).toLocaleDateString("en-IN") : "—") },
            {
              key: "actions",
              header: "",
              align: "right",
              render: (row) => (
                <Button size="sm" variant="secondary" onClick={() => complete.mutate(row.id)} icon={<Check className="size-3.5" aria-hidden />}>
                  Complete
                </Button>
              ),
            },
          ]}
          rows={tasks.data?.items}
          loading={tasks.isLoading}
          error={tasks.error}
          onRetry={() => tasks.refetch()}
          empty={{ title: "No open tasks", description: "Add a task to keep the follow-up honest." }}
          page={tasks.data?.page}
          totalPages={tasks.data?.totalPages}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
