import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import {
  Badge, Button, DataTable, Field, Input, Modal, PageHeader, RoleGate, Select, useToast,
} from "@ratvic/ui";
import { api } from "@ratvic/api-client";
import type { MemberView, Role } from "@ratvic/types";
import { useAuth } from "@/lib/auth";

const roles: Role[] = ["ADMIN", "APPROVER", "ANALYST", "VIEWER"];

export default function Users() {
  const { user } = useAuth();
  const { push } = useToast();
  const queryClient = useQueryClient();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [form, setForm] = useState({ email: "", fullName: "", role: "ANALYST" as Role });

  const members = useQuery({ queryKey: ["members"], queryFn: () => api.listMembers() });

  const invite = useMutation({
    mutationFn: () => api.inviteMember(form.email, form.fullName || form.email, form.role),
    onSuccess: (member) => {
      void queryClient.invalidateQueries({ queryKey: ["members"] });
      push({ tone: "success", title: "Invitation created", description: `${member.email} was added as ${member.role}.` });
      setInviteOpen(false);
      setForm({ email: "", fullName: "", role: "ANALYST" });
    },
    onError: (error) => push({ tone: "error", title: "Invitation failed", description: error instanceof Error ? error.message : "Try again." }),
  });

  const changeRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) => api.changeMemberRole(id, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["members"] });
      push({ tone: "success", title: "Role updated" });
    },
    onError: (error) => push({ tone: "error", title: "Could not change role", description: error instanceof Error ? error.message : "Try again." }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.removeMember(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["members"] });
      push({ tone: "success", title: "Membership disabled" });
    },
    onError: (error) => push({ tone: "error", title: "Could not disable", description: error instanceof Error ? error.message : "Try again." }),
  });

  const isAdmin = user?.role === "OWNER" || user?.role === "ADMIN";

  return (
    <div>
      <PageHeader
        eyebrow="User management"
        title="Members and roles"
        description="Roles are enforced by the API on every request. Invitations create a membership; the invitee sets their own password."
        actions={
          isAdmin ? (
            <Button size="sm" onClick={() => setInviteOpen(true)} icon={<UserPlus className="size-3.5" aria-hidden />}>
              Invite member
            </Button>
          ) : undefined
        }
      />

      <RoleGate allowed={["OWNER", "ADMIN", "APPROVER", "ANALYST", "VIEWER"]} role={user?.role ?? "VIEWER"}>
        <DataTable
          caption="Organisation members"
          columns={[
            { key: "fullName", header: "Name", render: (row: MemberView) => <span className="text-ink">{row.fullName}{row.you ? " (you)" : ""}</span> },
            { key: "email", header: "Email" },
            {
              key: "role",
              header: "Role",
              render: (row: MemberView) =>
                isAdmin && !row.you && row.role !== "OWNER" ? (
                  <Select
                    aria-label={`Role for ${row.fullName}`}
                    value={row.role}
                    onChange={(event) => changeRole.mutate({ id: row.id, role: event.target.value as Role })}
                    className="h-8 w-36 py-1 text-xs"
                  >
                    {roles.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </Select>
                ) : (
                  <Badge tone="accent">{row.role}</Badge>
                ),
            },
            { key: "status", header: "Status", render: (row: MemberView) => <Badge tone={row.status === "ACTIVE" ? "success" : "warning"}>{row.status}</Badge> },
            {
              key: "actions",
              header: "",
              align: "right",
              render: (row: MemberView) =>
                isAdmin && !row.you ? (
                  <Button variant="ghost" size="sm" onClick={() => remove.mutate(row.id)}>
                    Disable
                  </Button>
                ) : null,
            },
          ]}
          rows={members.data}
          loading={members.isLoading}
          error={members.error}
          onRetry={() => members.refetch()}
          empty={{ title: "No members", description: "Invite a colleague to give them access." }}
        />
      </RoleGate>

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite a member"
        description="They will receive an email to set their password."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setInviteOpen(false)}>Cancel</Button>
            <Button size="sm" loading={invite.isPending} onClick={() => invite.mutate()}>Send invitation</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Work email" htmlFor="invite-email" required>
            <Input id="invite-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Full name" htmlFor="invite-name">
            <Input id="invite-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </Field>
          <Field label="Role" htmlFor="invite-role" required hint="Ownership cannot be granted by invitation.">
            <Select id="invite-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              {roles.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </Select>
          </Field>
        </div>
      </Modal>
    </div>
  );
}
