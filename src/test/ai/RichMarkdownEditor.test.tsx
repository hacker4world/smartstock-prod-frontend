import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { RichMarkdownEditor } from "@/components/ai/RichMarkdownEditor";

function ControlledEditor({ initialValue = "" }: { initialValue?: string }) {
  const [value, setValue] = useState(initialValue);
  return (
    <TooltipProvider>
      <RichMarkdownEditor value={value} onChange={setValue} />
    </TooltipProvider>
  );
}

describe("RichMarkdownEditor", () => {
  it("renders toolbar, editor, live preview, and counts", () => {
    render(<ControlledEditor initialValue="# Bonjour" />);

    expect(screen.getByRole("textbox")).toHaveValue("# Bonjour");
    expect(screen.getByRole("heading", { name: "Bonjour" })).toBeInTheDocument();
    expect(screen.getByText("2 mots")).toBeInTheDocument();
  });

  it("wraps selected text in bold via the toolbar button", () => {
    render(<ControlledEditor initialValue="stock critique" />);
    const textarea = screen.getByRole("textbox") as HTMLTextAreaElement;

    textarea.setSelectionRange(0, 5);
    fireEvent.click(screen.getByRole("button", { name: "Gras" }));

    expect(textarea.value).toBe("**stock** critique");
  });

  it("switches between Écrire, Partagé, and Aperçu modes", () => {
    render(<ControlledEditor initialValue="**Important**" />);

    fireEvent.click(screen.getByRole("button", { name: "Aperçu" }));
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText("Important")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Écrire" }));
    expect(screen.getByRole("textbox")).toHaveValue("**Important**");
  });

  it("inserts a heading and supports undo", () => {
    render(<ControlledEditor initialValue="Analyse" />);
    const textarea = screen.getByRole("textbox") as HTMLTextAreaElement;

    textarea.setSelectionRange(0, 7);
    fireEvent.click(screen.getByRole("button", { name: "Titre 2" }));
    expect(textarea.value).toBe("## Analyse");

    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(textarea.value).toBe("Analyse");
  });
});
