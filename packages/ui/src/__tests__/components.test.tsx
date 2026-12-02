import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { Accordion, Badge, Button, DataTable, EmptyState, ErrorState, Tabs, WorkflowVisualization } from "../index";

const wrap = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe("Button", () => {
  it("renders a link when given href and a button otherwise", () => {
    const { rerender } = wrap(<Button href="/contact">Contact</Button>);
    expect(screen.getByRole("link", { name: /contact/i })).toHaveAttribute("href", "/contact");
    rerender(
      <MemoryRouter>
        <Button onClick={() => {}}>Submit</Button>
      </MemoryRouter>,
    );
    expect(screen.getByRole("button", { name: /submit/i })).toBeInTheDocument();
  });

  it("marks itself busy and disables interaction while loading", async () => {
    const onClick = vi.fn();
    wrap(
      <Button loading onClick={onClick}>
        Sending
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("DataTable", () => {
  type Row = { id: string; name: string; amount: number };
  const rows: Row[] = [
    { id: "1", name: "INV-1", amount: 1200 },
    { id: "2", name: "INV-2", amount: 900 },
  ];

  it("renders an accessible table with a caption", () => {
    wrap(<DataTable<Row> caption="Invoices" columns={[{ key: "name", header: "Invoice" }, { key: "amount", header: "Amount", align: "right" }]} rows={rows} />);
    const table = screen.getByRole("table", { name: "Invoices" });
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(screen.getByText("INV-2")).toBeInTheDocument();
  });

  it("shows the empty state when there are no rows", () => {
    wrap(<DataTable<Row> caption="Invoices" columns={[{ key: "name", header: "Invoice" }]} rows={[]} empty={{ title: "No invoices", description: "Upload one to begin." }} />);
    expect(screen.getByText("No invoices")).toBeInTheDocument();
  });

  it("shows an error state with a retry action", async () => {
    const onRetry = vi.fn();
    wrap(<DataTable<Row> caption="Invoices" columns={[{ key: "name", header: "Invoice" }]} rows={undefined} error={new Error("Network down")} onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Network down");
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("exposes pagination controls only when there is more than one page", () => {
    wrap(<DataTable<Row> caption="Invoices" columns={[{ key: "name", header: "Invoice" }]} rows={rows} page={0} totalPages={3} onPageChange={() => {}} />);
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();
  });
});

describe("WorkflowVisualization", () => {
  const steps = [
    { id: "a", label: "Purchase order", short: "PO", detail: "Source of truth", output: [{ label: "Source", value: "ERP" }] },
    { id: "b", label: "Matching engine", short: "Match", detail: "Deterministic comparison", output: [{ label: "Model calls", value: "Zero" }] },
  ];

  it("switches the detail panel when another step is chosen", async () => {
    wrap(<WorkflowVisualization steps={steps} />);
    expect(screen.getByText("Source of truth")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /match/i }));
    await waitFor(() => expect(screen.getByText("Deterministic comparison")).toBeInTheDocument());
  });

  it("marks the active step for assistive technology", async () => {
    wrap(<WorkflowVisualization steps={steps} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveAttribute("aria-current", "step");
    await userEvent.click(buttons[1]);
    expect(buttons[1]).toHaveAttribute("aria-current", "step");
  });
});

describe("Accordion and Tabs", () => {
  it("toggles accordion panels and reports expanded state", async () => {
    wrap(<Accordion items={[{ question: "Is it deterministic?", answer: "Yes, for matching." }, { question: "Who approves?", answer: "A person." }]} />);
    const first = screen.getByRole("button", { name: /deterministic/i });
    expect(first).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(first);
    expect(first).toHaveAttribute("aria-expanded", "false");
  });

  it("exposes tab selection state", async () => {
    const onChange = vi.fn();
    wrap(<Tabs tabs={[{ id: "all", label: "All" }, { id: "open", label: "Open" }]} value="all" onChange={onChange} />);
    expect(screen.getByRole("tab", { name: "All" })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("tab", { name: "Open" }));
    expect(onChange).toHaveBeenCalledWith("open");
  });
});

describe("states", () => {
  it("renders empty and error states with their messages", () => {
    render(<EmptyState title="Nothing here" description="Records will appear." />);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
  });

  it("renders a badge with its tone", () => {
    render(<Badge tone="error">Exception</Badge>);
    expect(screen.getByText("Exception").className).toContain("text-error");
  });

  it("renders an error state", () => {
    render(<ErrorState description="Could not load" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load");
  });
});
