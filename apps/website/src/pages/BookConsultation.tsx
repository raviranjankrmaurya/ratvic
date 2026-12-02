import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarCheck, CheckCircle2, Clock3, ShieldCheck, Video } from "lucide-react";
import { Button, Checkbox, Container, Eyebrow, Field, FormAlert, Input, PrimaryButton, Section, Select, Textarea } from "@ratvic/ui";
import type { ConsultationInput } from "@ratvic/validation";
import { consultationSchema } from "@ratvic/validation";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { site } from "@/content/site";
import { publicApi, ApiError } from "@/lib/public-api";

const today = new Date().toISOString().slice(0, 10);

const agenda = [
  { icon: Clock3, title: "00–10 min", body: "Your process, as it runs today — including where it breaks." },
  { icon: Video, title: "10–30 min", body: "We walk the reconciliation workspace against your description." },
  { icon: ShieldCheck, title: "30–40 min", body: "What would be automated, what stays human, and the controls involved." },
  { icon: CalendarCheck, title: "40–45 min", body: "Options and next steps, in writing, within two working days." },
];

export default function BookConsultation() {
  usePageMeta({
    title: "Book a consultation",
    description:
      "Book a 45-minute working session with RATVIC: your documents, your process, and an honest assessment of what governed automation would involve.",
    path: "/book-consultation",
  });

  const [status, setStatus] = useState<"idle" | "success">("idle");
  const [reference, setReference] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ConsultationInput>({
    resolver: zodResolver(consultationSchema),
    mode: "onBlur",
    defaultValues: { preferredTime: "11:00", teamSize: "51-200", focus: "invoice-reconciliation" },
  });

  const onSubmit = async (values: ConsultationInput) => {
    setServerError(null);
    try {
      const res = await publicApi.requestConsultation(values);
      setReference(res.reference);
      setStatus("success");
      reset();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, message]) =>
            setError(field as keyof ConsultationInput, { type: "server", message }),
          );
        }
        setServerError(err.message);
      } else {
        setServerError(`We could not submit the request. Please email ${site.email}.`);
      }
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Book a consultation"
        title="Forty-five minutes, your process, no slide deck."
        intro="We run a working session, not a pitch. Bring one real example — a document set, a workflow, an integration problem — and we will walk through how it would be built and governed."
        breadcrumb={[{ label: "Book a consultation" }]}
        compact
      />

      <Section>
        <Container>
          <div className="grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:items-start">
            <div>
              {status === "success" ? (
                <div className="rounded-lg border border-success/30 bg-success/5 p-8">
                  <CheckCircle2 className="size-6 text-success" aria-hidden />
                  <h2 className="mt-4 text-display-sm text-ink">Request received.</h2>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-secondary">
                    Your reference is <span className="font-mono text-ink">{reference}</span>. We will confirm a slot by
                    email within one working day, with a calendar invitation and a short pre-read.
                  </p>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-muted">
                    No preparation is required beyond the example you want to discuss. If you have a sample document
                    that is safe to share, bring it; if not, describe it.
                  </p>
                  <Button variant="secondary" className="mt-6" onClick={() => setStatus("idle")}>
                    Book another session
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Full name" htmlFor="c-name" required error={errors.name?.message}>
                      <Input id="c-name" autoComplete="name" invalid={Boolean(errors.name)} {...register("name")} />
                    </Field>
                    <Field label="Work email" htmlFor="c-email" required error={errors.email?.message}>
                      <Input id="c-email" type="email" autoComplete="email" invalid={Boolean(errors.email)} {...register("email")} />
                    </Field>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Company" htmlFor="c-company" required error={errors.company?.message}>
                      <Input id="c-company" autoComplete="organization" invalid={Boolean(errors.company)} {...register("company")} />
                    </Field>
                    <Field label="Your role" htmlFor="c-role" hint="Optional" error={errors.role?.message}>
                      <Input id="c-role" autoComplete="organization-title" {...register("role")} />
                    </Field>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Organisation size" htmlFor="c-size" required error={errors.teamSize?.message}>
                      <Select id="c-size" invalid={Boolean(errors.teamSize)} {...register("teamSize")}>
                        <option value="1-50">1–50 people</option>
                        <option value="51-200">51–200 people</option>
                        <option value="201-1000">201–1,000 people</option>
                        <option value="1000+">1,000+ people</option>
                      </Select>
                    </Field>
                    <Field label="Primary topic" htmlFor="c-focus" required error={errors.focus?.message}>
                      <Select id="c-focus" invalid={Boolean(errors.focus)} {...register("focus")}>
                        <option value="invoice-reconciliation">Invoice & PO reconciliation</option>
                        <option value="document-intelligence">Document intelligence</option>
                        <option value="process-automation">Process automation</option>
                        <option value="ai-agents">AI agents</option>
                        <option value="integration">Systems integration</option>
                        <option value="governance">AI governance</option>
                      </Select>
                    </Field>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Preferred date" htmlFor="c-date" required error={errors.preferredDate?.message} hint="We confirm by email — this is a preference, not a booking.">
                      <Input id="c-date" type="date" min={today} invalid={Boolean(errors.preferredDate)} {...register("preferredDate")} />
                    </Field>
                    <Field label="Preferred time (IST)" htmlFor="c-time" required error={errors.preferredTime?.message}>
                      <Select id="c-time" invalid={Boolean(errors.preferredTime)} {...register("preferredTime")}>
                        <option value="09:30">09:30 IST</option>
                        <option value="11:00">11:00 IST</option>
                        <option value="14:00">14:00 IST</option>
                        <option value="16:00">16:00 IST</option>
                      </Select>
                    </Field>
                  </div>
                  <Field
                    label="What would you like to cover?"
                    htmlFor="c-context"
                    required
                    error={errors.context?.message}
                    hint="One or two sentences is enough — the process, the volume, and what goes wrong today."
                  >
                    <Textarea id="c-context" invalid={Boolean(errors.context)} placeholder="We reconcile ~900 invoices a month against POs in SAP. Around 18% end up in a spreadsheet for manual matching…" {...register("context")} />
                  </Field>
                  <Checkbox
                    id="c-consent"
                    error={errors.consent?.message}
                    label={
                      <>
                        I agree to RATVIC contacting me about this session and storing these details per the{" "}
                        <a href="/privacy" className="text-accent hover:underline">
                          privacy policy
                        </a>
                        .
                      </>
                    }
                    {...register("consent")}
                  />

                  {serverError ? <FormAlert tone="error">{serverError}</FormAlert> : null}

                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <PrimaryButton type="submit" size="lg" loading={isSubmitting} disabled={isSubmitting}>
                      {isSubmitting ? "Requesting…" : "Request this session"}
                    </PrimaryButton>
                    <p className="text-xs text-ink-muted">No cost, no obligation, no follow-up sequence.</p>
                  </div>
                </form>
              )}
            </div>

            <aside className="space-y-6">
              <div className="rounded-lg border border-line bg-surface p-7">
                <Eyebrow>The session</Eyebrow>
                <ol className="mt-5 space-y-5">
                  {agenda.map((item) => (
                    <li key={item.title} className="flex gap-4">
                      <span className="grid size-8 shrink-0 place-items-center rounded-sm border border-line text-accent">
                        <item.icon className="size-4" aria-hidden />
                      </span>
                      <span>
                        <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">{item.title}</span>
                        <span className="mt-1 block text-sm leading-relaxed text-ink-secondary">{item.body}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="rounded-lg border border-line bg-surface p-7">
                <Eyebrow>What you leave with</Eyebrow>
                <ul className="mt-4 space-y-2.5 text-sm text-ink-secondary">
                  <li>A written summary of the process as we understood it.</li>
                  <li>An honest view of what is automatable and what is not.</li>
                  <li>An indicative scope, sequence and cost band.</li>
                  <li>No obligation to continue.</li>
                </ul>
              </div>
            </aside>
          </div>
        </Container>
      </Section>
    </>
  );
}
