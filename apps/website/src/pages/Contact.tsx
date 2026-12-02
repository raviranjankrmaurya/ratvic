import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Clock, Mail, MapPin, Phone } from "lucide-react";
import {
  Button,
  Checkbox,
  Container,
  Field,
  FormAlert,
  ImageReveal,
  Input,
  Select,
  Section,
  Textarea,
  Eyebrow,
} from "@ratvic/ui";
import type { ContactInput } from "@ratvic/validation";
import { contactSchema } from "@ratvic/validation";
import { PageHero } from "@/components/PageHero";
import { usePageMeta } from "@/lib/seo";
import { img } from "@/lib/images";
import { site } from "@/content/site";
import { publicApi, ApiError } from "@/lib/public-api";

const interests = [
  { value: "reconciliation", label: "Invoice & PO reconciliation" },
  { value: "documents", label: "Document intelligence" },
  { value: "automation", label: "Business process automation" },
  { value: "ai-agents", label: "AI agent development" },
  { value: "integration", label: "AI integration" },
  { value: "governance", label: "AI governance & operations" },
  { value: "other", label: "Something else" },
] as const;

export default function Contact() {
  usePageMeta({
    title: "Contact",
    description: "Talk to RATVIC about document intelligence, reconciliation, automation or governance. Bengaluru based, working globally.",
    path: "/contact",
  });

  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [serverError, setServerError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    mode: "onBlur",
    defaultValues: { interest: "reconciliation" },
  });

  const onSubmit = async (values: ContactInput) => {
    setServerError(null);
    setStatus("submitting");
    try {
      const res = await publicApi.submitEnquiry(values);
      setReference(res.id.slice(0, 8).toUpperCase());
      setStatus("success");
      reset();
    } catch (err) {
      setStatus("idle");
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, message]) =>
            setError(field as keyof ContactInput, { type: "server", message }),
          );
        }
        setServerError(err.message);
      } else {
        setServerError("Something went wrong. Please email us directly at " + site.email);
      }
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Tell us what is not working."
        intro="A short, specific description of the process is more useful than a requirements document. If we are not the right fit, we will say so."
        breadcrumb={[{ label: "Contact" }]}
        compact
      />

      <Section>
        <Container>
          <div className="grid gap-14 lg:grid-cols-[1.15fr_1fr] lg:items-start">
            <div>
              {status === "success" ? (
                <div className="rounded-lg border border-success/30 bg-success/5 p-8">
                  <CheckCircle2 className="size-6 text-success" aria-hidden />
                  <h2 className="mt-4 text-display-sm text-ink">Enquiry received.</h2>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-secondary">
                    Your reference is <span className="font-mono text-ink">{reference}</span>. A member of the team will
                    reply within one working day. If it is urgent, call{" "}
                    <a className="text-accent hover:underline" href={`tel:${site.phone.replace(/\s/g, "")}`}>
                      {site.phone}
                    </a>
                    .
                  </p>
                  <Button variant="secondary" className="mt-6" onClick={() => setStatus("idle")}>
                    Send another enquiry
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Full name" htmlFor="name" required error={errors.name?.message}>
                      <Input id="name" autoComplete="name" invalid={Boolean(errors.name)} placeholder="Priya Raman" {...register("name")} />
                    </Field>
                    <Field label="Work email" htmlFor="email" required error={errors.email?.message}>
                      <Input id="email" type="email" autoComplete="email" invalid={Boolean(errors.email)} placeholder="priya@company.com" {...register("email")} />
                    </Field>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Company" htmlFor="company" required error={errors.company?.message}>
                      <Input id="company" autoComplete="organization" invalid={Boolean(errors.company)} placeholder="Company name" {...register("company")} />
                    </Field>
                    <Field label="Role" htmlFor="role" hint="Optional" error={errors.role?.message}>
                      <Input id="role" autoComplete="organization-title" placeholder="Head of Finance Operations" {...register("role")} />
                    </Field>
                  </div>
                  <Field label="What would you like to discuss?" htmlFor="interest" required error={errors.interest?.message}>
                    <Select id="interest" invalid={Boolean(errors.interest)} {...register("interest")}>
                      {interests.map((i) => (
                        <option key={i.value} value={i.value}>
                          {i.label}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field
                    label="Context"
                    htmlFor="message"
                    required
                    error={errors.message?.message}
                    hint="Which process, roughly how many documents a month, and what happens today when something does not match."
                  >
                    <Textarea id="message" invalid={Boolean(errors.message)} placeholder="We process around 900 vendor invoices a month…" {...register("message")} />
                  </Field>
                  <Checkbox
                    id="consent"
                    error={errors.consent?.message}
                    label={
                      <>
                        I agree that RATVIC may contact me about this enquiry and store these details as described in the{" "}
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
                    <Button type="submit" size="lg" loading={isSubmitting || status === "submitting"} disabled={isSubmitting}>
                      {isSubmitting ? "Sending…" : "Send enquiry"}
                    </Button>
                    <p className="text-xs text-ink-muted">We reply within one working day. No newsletter, no sequence.</p>
                  </div>
                </form>
              )}
            </div>

            <aside className="space-y-6">
              <div className="rounded-lg border border-line bg-surface p-7">
                <Eyebrow>Direct</Eyebrow>
                <ul className="mt-5 space-y-4 text-sm">
                  <li className="flex items-start gap-3">
                    <Mail className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                    <span>
                      <a href={`mailto:${site.email}`} className="text-ink hover:text-accent">
                        {site.email}
                      </a>
                      <span className="mt-0.5 block text-xs text-ink-muted">General enquiries</span>
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Mail className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                    <span>
                      <a href={`mailto:${site.salesEmail}`} className="text-ink hover:text-accent">
                        {site.salesEmail}
                      </a>
                      <span className="mt-0.5 block text-xs text-ink-muted">New engagements</span>
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Phone className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                    <span>
                      <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="font-mono text-[13px] text-ink hover:text-accent">
                        {site.phone}
                      </a>
                      <span className="mt-0.5 block text-xs text-ink-muted">{site.hours}</span>
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                    <span className="text-ink-secondary">{site.address}</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Clock className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                    <span className="text-ink-secondary">Working sessions available across IST, CET and EST business hours.</span>
                  </li>
                </ul>
              </div>
              <ImageReveal {...img("meeting-room", 1600)} className="aspect-[4/3] rounded-lg border border-line" sizes="(min-width: 1024px) 40vw, 100vw" />
            </aside>
          </div>
        </Container>
      </Section>
    </>
  );
}
