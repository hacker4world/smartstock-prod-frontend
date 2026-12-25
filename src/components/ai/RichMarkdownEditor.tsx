import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Bold,
  Code,
  Columns2,
  Eye,
  FileCode2,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Maximize2,
  Minimize2,
  Minus,
  PenLine,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  Undo2,
} from "lucide-react";
import { MarkdownMessage } from "@/components/ai/MarkdownMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type EditorMode = "write" | "split" | "preview";

interface SelectionState {
  start: number;
  end: number;
}

interface RichMarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  name?: string;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  minHeightClassName?: string;
  defaultMode?: EditorMode;
}

function ToolbarButton({
  label,
  shortcut,
  onClick,
  disabled,
  active,
  children,
}: {
  label: string;
  shortcut?: string;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none",
            "hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40",
            "disabled:pointer-events-none disabled:opacity-40",
            active && "bg-primary/10 text-primary hover:bg-primary/15",
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6} className="text-xs">
        <span>{label}</span>
        {shortcut ? (
          <span className="ml-1.5 rounded bg-muted px-1 py-0.5 font-mono text-[10px] text-muted-foreground">
            {shortcut}
          </span>
        ) : null}
      </TooltipContent>
    </Tooltip>
  );
}

function ToolbarDivider() {
  return <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border/80" />;
}

/**
 * Generates a Markdown GFM table with the given number of data rows and columns.
 */
function buildMarkdownTable(cols: number, rows: number): string {
  const safeCols = Math.max(2, Math.min(8, cols));
  const safeRows = Math.max(1, Math.min(10, rows));
  const header = `| ${Array.from({ length: safeCols }, (_, i) => `Colonne ${i + 1}`).join(" | ")} |`;
  const divider = `| ${Array.from({ length: safeCols }, () => "---").join(" | ")} |`;
  const body = Array.from(
    { length: safeRows },
    (_, r) =>
      `| ${Array.from({ length: safeCols }, (_, c) => `Valeur ${r + 1}.${c + 1}`).join(" | ")} |`,
  ).join("\n");
  return `${header}\n${divider}\n${body}`;
}

const DEFAULT_PLACEHOLDER =
  "# Objectif\nDécrivez les étapes, règles et formats de réponse attendus...\n\n- Utilisez la barre d'outils ou les raccourcis clavier\n- Prévisualisez le rendu Markdown en direct";

export function RichMarkdownEditor({
  value,
  onChange,
  onBlur,
  name,
  id,
  placeholder = DEFAULT_PLACEHOLDER,
  disabled = false,
  minHeightClassName = "min-h-[380px]",
  defaultMode = "split",
}: RichMarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingSelectionRef = useRef<SelectionState | null>(null);

  const [mode, setMode] = useState<EditorMode>(defaultMode);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Undo/redo stack for toolbar actions and programmatic edits.
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [redoStack, setRedoStack] = useState<string[]>([]);

  // Link insertion popover state.
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkLabel, setLinkLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("https://");

  // Table insertion popover state.
  const [tableOpen, setTableOpen] = useState(false);
  const [tableCols, setTableCols] = useState(3);
  const [tableRows, setTableRows] = useState(2);

  // Restore focus & selection range after a programmatic edit.
  useEffect(() => {
    const sel = pendingSelectionRef.current;
    const el = textareaRef.current;
    if (!sel || !el || mode === "preview") return;
    el.focus();
    el.setSelectionRange(sel.start, sel.end);
    pendingSelectionRef.current = null;
  }, [value, mode]);

  // Allow Escape to exit fullscreen mode.
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen]);

  const commitChange = useCallback(
    (nextValue: string, selection?: SelectionState) => {
      if (nextValue === value) return;
      setUndoStack((prev) => [...prev.slice(-49), value]);
      setRedoStack([]);
      if (selection) {
        pendingSelectionRef.current = selection;
      }
      onChange(nextValue);
    },
    [value, onChange],
  );

  const ensureEditableMode = useCallback(() => {
    if (mode === "preview") {
      setMode("split");
    }
  }, [mode]);

  const getSelection = useCallback((): SelectionState => {
    const el = textareaRef.current;
    if (!el) return { start: value.length, end: value.length };
    return {
      start: el.selectionStart ?? value.length,
      end: el.selectionEnd ?? value.length,
    };
  }, [value.length]);

  const wrapSelection = useCallback(
    (prefix: string, suffix: string, fallbackText: string) => {
      if (disabled) return;
      ensureEditableMode();
      const { start, end } = getSelection();
      const selected = value.slice(start, end);
      const inner = selected || fallbackText;
      const next =
        value.slice(0, start) + prefix + inner + suffix + value.slice(end);
      const nextStart = start + prefix.length;
      const nextEnd = nextStart + inner.length;
      commitChange(next, { start: nextStart, end: nextEnd });
    },
    [disabled, ensureEditableMode, getSelection, value, commitChange],
  );

  const prefixLines = useCallback(
    (getPrefix: (line: string, index: number) => string) => {
      if (disabled) return;
      ensureEditableMode();
      const { start, end } = getSelection();
      const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      const nextBreak = value.indexOf("\n", end);
      const lineEnd = nextBreak === -1 ? value.length : nextBreak;

      const block = value.slice(lineStart, lineEnd);
      const lines = block.split("\n");
      const transformed = lines
        .map((line, index) => `${getPrefix(line, index)}${line}`)
        .join("\n");

      const next = value.slice(0, lineStart) + transformed + value.slice(lineEnd);
      commitChange(next, {
        start: lineStart,
        end: lineStart + transformed.length,
      });
    },
    [disabled, ensureEditableMode, getSelection, value, commitChange],
  );

  const toggleHeading = useCallback(
    (level: 1 | 2 | 3) => {
      if (disabled) return;
      ensureEditableMode();
      const marker = `${"#".repeat(level)} `;
      const { start, end } = getSelection();
      const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      const nextBreak = value.indexOf("\n", end);
      const lineEnd = nextBreak === -1 ? value.length : nextBreak;
      const block = value.slice(lineStart, lineEnd);
      const lines = block.split("\n");

      const transformed = lines
        .map((line) => {
          const stripped = line.replace(/^#{1,6}\s+/, "");
          if (line.startsWith(marker)) {
            return stripped;
          }
          return `${marker}${stripped || "Titre"}`;
        })
        .join("\n");

      const next = value.slice(0, lineStart) + transformed + value.slice(lineEnd);
      commitChange(next, {
        start: lineStart,
        end: lineStart + transformed.length,
      });
    },
    [disabled, ensureEditableMode, getSelection, value, commitChange],
  );

  const insertBlock = useCallback(
    (snippet: string) => {
      if (disabled) return;
      ensureEditableMode();
      const { start, end } = getSelection();
      const before = value.slice(0, start);
      const after = value.slice(end);
      const needsLeadingBreak = before.length > 0 && !before.endsWith("\n\n");
      const leading = needsLeadingBreak
        ? before.endsWith("\n")
          ? "\n"
          : "\n\n"
        : "";
      const needsTrailingBreak = after.length > 0 && !after.startsWith("\n");
      const trailing = needsTrailingBreak ? "\n\n" : "\n";
      const next = `${before}${leading}${snippet}${trailing}${after}`;
      const cursor = before.length + leading.length + snippet.length;
      commitChange(next, { start: cursor, end: cursor });
    },
    [disabled, ensureEditableMode, getSelection, value, commitChange],
  );

  const insertCodeBlock = useCallback(() => {
    if (disabled) return;
    ensureEditableMode();
    const { start, end } = getSelection();
    const selected = value.slice(start, end) || "code ici";
    const snippet = `\`\`\`\n${selected}\n\`\`\``;
    const before = value.slice(0, start);
    const after = value.slice(end);
    const leading =
      before.length > 0 && !before.endsWith("\n") ? "\n\n" : "";
    const trailing =
      after.length > 0 && !after.startsWith("\n") ? "\n\n" : "";
    const next = `${before}${leading}${snippet}${trailing}${after}`;
    const innerStart = before.length + leading.length + 4;
    commitChange(next, { start: innerStart, end: innerStart + selected.length });
  }, [disabled, ensureEditableMode, getSelection, value, commitChange]);

  const handleUndo = useCallback(() => {
    if (disabled || undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev.slice(-49), value]);
    onChange(previous);
  }, [disabled, undoStack, value, onChange]);

  const handleRedo = useCallback(() => {
    if (disabled || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [...prev.slice(-49), value]);
    onChange(next);
  }, [disabled, redoStack, value, onChange]);

  const handleOpenLinkPopover = (open: boolean) => {
    setLinkOpen(open);
    if (open) {
      const { start, end } = getSelection();
      const selected = value.slice(start, end).trim();
      setLinkLabel(selected);
      setLinkUrl("https://");
    }
  };

  const handleInsertLink = () => {
    const cleanUrl = linkUrl.trim();
    if (!cleanUrl) return;
    const label = linkLabel.trim() || cleanUrl;
    const markdown = `[${label}](${cleanUrl})`;
    ensureEditableMode();
    const { start, end } = getSelection();
    const next = value.slice(0, start) + markdown + value.slice(end);
    const cursor = start + markdown.length;
    commitChange(next, { start: cursor, end: cursor });
    setLinkOpen(false);
  };

  const handleInsertTable = () => {
    const table = buildMarkdownTable(tableCols, tableRows);
    insertBlock(table);
    setTableOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (disabled) return;
    const isMod = event.metaKey || event.ctrlKey;

    if (isMod && event.key.toLowerCase() === "b") {
      event.preventDefault();
      wrapSelection("**", "**", "texte en gras");
      return;
    }
    if (isMod && event.key.toLowerCase() === "i") {
      event.preventDefault();
      wrapSelection("*", "*", "texte en italique");
      return;
    }
    if (isMod && event.key.toLowerCase() === "k") {
      event.preventDefault();
      handleOpenLinkPopover(true);
      return;
    }
    if (isMod && event.key.toLowerCase() === "z" && !event.shiftKey) {
      if (undoStack.length > 0) {
        event.preventDefault();
        handleUndo();
      }
      return;
    }
    if (
      (isMod && event.key.toLowerCase() === "z" && event.shiftKey) ||
      (isMod && event.key.toLowerCase() === "y")
    ) {
      if (redoStack.length > 0) {
        event.preventDefault();
        handleRedo();
      }
      return;
    }

    // Tab indentation
    if (event.key === "Tab") {
      event.preventDefault();
      const { start, end } = getSelection();
      if (event.shiftKey) {
        const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
        const nextBreak = value.indexOf("\n", end);
        const lineEnd = nextBreak === -1 ? value.length : nextBreak;
        const block = value.slice(lineStart, lineEnd);
        const transformed = block
          .split("\n")
          .map((line) => line.replace(/^ {1,2}/, ""))
          .join("\n");
        const next =
          value.slice(0, lineStart) + transformed + value.slice(lineEnd);
        commitChange(next, {
          start: lineStart,
          end: lineStart + transformed.length,
        });
      } else {
        const next = value.slice(0, start) + "  " + value.slice(end);
        commitChange(next, { start: start + 2, end: start + 2 });
      }
      return;
    }

    // Auto-continue lists & blockquotes on Enter
    if (event.key === "Enter" && !isMod && !event.shiftKey) {
      const { start, end } = getSelection();
      if (start !== end) return;
      const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      const currentLine = value.slice(lineStart, start);

      const taskMatch = /^(\s*-\s\[[ xX]\]\s)(.*)$/.exec(currentLine);
      if (taskMatch) {
        event.preventDefault();
        if (!taskMatch[2].trim()) {
          const next = value.slice(0, lineStart) + value.slice(start);
          commitChange(next, { start: lineStart, end: lineStart });
        } else {
          const prefix = `\n${taskMatch[1].replace(/\[[xX]\]/, "[ ]")}`;
          const next = value.slice(0, start) + prefix + value.slice(end);
          const cursor = start + prefix.length;
          commitChange(next, { start: cursor, end: cursor });
        }
        return;
      }

      const bulletMatch = /^(\s*[-*+]\s)(.*)$/.exec(currentLine);
      if (bulletMatch) {
        event.preventDefault();
        if (!bulletMatch[2].trim()) {
          const next = value.slice(0, lineStart) + value.slice(start);
          commitChange(next, { start: lineStart, end: lineStart });
        } else {
          const prefix = `\n${bulletMatch[1]}`;
          const next = value.slice(0, start) + prefix + value.slice(end);
          const cursor = start + prefix.length;
          commitChange(next, { start: cursor, end: cursor });
        }
        return;
      }

      const orderedMatch = /^(\s*)(\d+)(\.\s)(.*)$/.exec(currentLine);
      if (orderedMatch) {
        event.preventDefault();
        if (!orderedMatch[4].trim()) {
          const next = value.slice(0, lineStart) + value.slice(start);
          commitChange(next, { start: lineStart, end: lineStart });
        } else {
          const nextNum = Number(orderedMatch[2]) + 1;
          const prefix = `\n${orderedMatch[1]}${nextNum}${orderedMatch[3]}`;
          const next = value.slice(0, start) + prefix + value.slice(end);
          const cursor = start + prefix.length;
          commitChange(next, { start: cursor, end: cursor });
        }
        return;
      }

      const quoteMatch = /^(\s*>\s)(.*)$/.exec(currentLine);
      if (quoteMatch) {
        event.preventDefault();
        if (!quoteMatch[2].trim()) {
          const next = value.slice(0, lineStart) + value.slice(start);
          commitChange(next, { start: lineStart, end: lineStart });
        } else {
          const prefix = `\n${quoteMatch[1]}`;
          const next = value.slice(0, start) + prefix + value.slice(end);
          const cursor = start + prefix.length;
          commitChange(next, { start: cursor, end: cursor });
        }
      }
    }
  };

  const stats = useMemo(() => {
    const chars = value.length;
    const trimmed = value.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const lines = value ? value.split("\n").length : 0;
    return { chars, words, lines };
  }, [value]);

  const showEditor = mode === "write" || mode === "split";
  const showPreview = mode === "preview" || mode === "split";

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-input bg-background shadow-sm transition-shadow focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/15",
        isFullscreen && "fixed inset-4 z-50 rounded-2xl shadow-2xl",
        disabled && "opacity-70",
      )}
    >
      {/* ── Rich toolbar ──────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-muted/35 px-2.5 py-2">
        <div className="flex flex-wrap items-center gap-0.5">
          {/* History */}
          <ToolbarButton
            label="Annuler"
            shortcut="Ctrl+Z"
            onClick={handleUndo}
            disabled={disabled || undoStack.length === 0}
          >
            <Undo2 className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Rétablir"
            shortcut="Ctrl+Y"
            onClick={handleRedo}
            disabled={disabled || redoStack.length === 0}
          >
            <Redo2 className="h-4 w-4" />
          </ToolbarButton>

          <ToolbarDivider />

          {/* Headings */}
          <ToolbarButton
            label="Titre 1"
            onClick={() => toggleHeading(1)}
            disabled={disabled}
          >
            <Heading1 className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Titre 2"
            onClick={() => toggleHeading(2)}
            disabled={disabled}
          >
            <Heading2 className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Titre 3"
            onClick={() => toggleHeading(3)}
            disabled={disabled}
          >
            <Heading3 className="h-4 w-4" />
          </ToolbarButton>

          <ToolbarDivider />

          {/* Inline formatting */}
          <ToolbarButton
            label="Gras"
            shortcut="Ctrl+B"
            onClick={() => wrapSelection("**", "**", "texte en gras")}
            disabled={disabled}
          >
            <Bold className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Italique"
            shortcut="Ctrl+I"
            onClick={() => wrapSelection("*", "*", "texte en italique")}
            disabled={disabled}
          >
            <Italic className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Barré"
            onClick={() => wrapSelection("~~", "~~", "texte barré")}
            disabled={disabled}
          >
            <Strikethrough className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Code en ligne"
            onClick={() => wrapSelection("`", "`", "code")}
            disabled={disabled}
          >
            <Code className="h-4 w-4" />
          </ToolbarButton>

          <ToolbarDivider />

          {/* Lists & blocks */}
          <ToolbarButton
            label="Liste à puces"
            onClick={() => prefixLines(() => "- ")}
            disabled={disabled}
          >
            <List className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Liste numérotée"
            onClick={() => prefixLines((_, index) => `${index + 1}. `)}
            disabled={disabled}
          >
            <ListOrdered className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Liste de tâches"
            onClick={() => prefixLines(() => "- [ ] ")}
            disabled={disabled}
          >
            <ListChecks className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Citation"
            onClick={() => prefixLines(() => "> ")}
            disabled={disabled}
          >
            <Quote className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Bloc de code"
            onClick={insertCodeBlock}
            disabled={disabled}
          >
            <FileCode2 className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label="Séparateur"
            onClick={() => insertBlock("---")}
            disabled={disabled}
          >
            <Minus className="h-4 w-4" />
          </ToolbarButton>

          <ToolbarDivider />

          {/* Link popover */}
          <Popover open={linkOpen} onOpenChange={handleOpenLinkPopover}>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label="Insérer un lien"
                    className={cn(
                      "inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none",
                      "hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40",
                      "disabled:pointer-events-none disabled:opacity-40",
                      linkOpen && "bg-primary/10 text-primary",
                    )}
                  >
                    <Link2 className="h-4 w-4" />
                  </button>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={6} className="text-xs">
                <span>Insérer un lien</span>
                <span className="ml-1.5 rounded bg-muted px-1 py-0.5 font-mono text-[10px] text-muted-foreground">
                  Ctrl+K
                </span>
              </TooltipContent>
            </Tooltip>
            <PopoverContent align="start" className="w-72 space-y-3 p-3">
              <p className="text-xs font-semibold text-foreground">
                Insérer un lien Markdown
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="md-link-label" className="text-xs">
                  Texte affiché
                </Label>
                <Input
                  id="md-link-label"
                  value={linkLabel}
                  onChange={(e) => setLinkLabel(e.target.value)}
                  placeholder="Documentation"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="md-link-url" className="text-xs">
                  URL
                </Label>
                <Input
                  id="md-link-url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://exemple.com"
                  className="h-8 text-xs"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleInsertLink();
                    }
                  }}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setLinkOpen(false)}
                  className="h-7 text-xs"
                >
                  Annuler
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleInsertLink}
                  disabled={!linkUrl.trim()}
                  className="h-7 text-xs"
                >
                  Insérer
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Table popover */}
          <Popover open={tableOpen} onOpenChange={setTableOpen}>
            <Tooltip>
              <TooltipTrigger asChild>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label="Insérer un tableau"
                    className={cn(
                      "inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none",
                      "hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/40",
                      "disabled:pointer-events-none disabled:opacity-40",
                      tableOpen && "bg-primary/10 text-primary",
                    )}
                  >
                    <Table2 className="h-4 w-4" />
                  </button>
                </PopoverTrigger>
              </TooltipTrigger>
              <TooltipContent side="top" sideOffset={6} className="text-xs">
                Insérer un tableau
              </TooltipContent>
            </Tooltip>
            <PopoverContent align="start" className="w-64 space-y-3 p-3">
              <p className="text-xs font-semibold text-foreground">
                Insérer un tableau Markdown
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label htmlFor="md-table-cols" className="text-xs">
                    Colonnes
                  </Label>
                  <Input
                    id="md-table-cols"
                    type="number"
                    min={2}
                    max={8}
                    value={tableCols}
                    onChange={(e) => setTableCols(Number(e.target.value) || 2)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="md-table-rows" className="text-xs">
                    Lignes
                  </Label>
                  <Input
                    id="md-table-rows"
                    type="number"
                    min={1}
                    max={10}
                    value={tableRows}
                    onChange={(e) => setTableRows(Number(e.target.value) || 1)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setTableOpen(false)}
                  className="h-7 text-xs"
                >
                  Annuler
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleInsertTable}
                  className="h-7 text-xs"
                >
                  Insérer
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* View mode switch + fullscreen */}
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg border border-border/70 bg-background p-0.5">
            {(
              [
                { id: "write", label: "Écrire", icon: PenLine },
                { id: "split", label: "Partagé", icon: Columns2 },
                { id: "preview", label: "Aperçu", icon: Eye },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setMode(option.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                  mode === option.id
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <option.icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{option.label}</span>
              </button>
            ))}
          </div>

          <ToolbarButton
            label={isFullscreen ? "Quitter le plein écran" : "Plein écran"}
            shortcut={isFullscreen ? "Esc" : undefined}
            onClick={() => setIsFullscreen((prev) => !prev)}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </ToolbarButton>
        </div>
      </div>

      {/* ── Editor / Preview panes ────────────────────── */}
      <div
        className={cn(
          "grid flex-1",
          mode === "split" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1",
          isFullscreen ? "min-h-0 overflow-hidden" : minHeightClassName,
        )}
      >
        {showEditor && (
          <textarea
            ref={textareaRef}
            id={id}
            name={name}
            value={value}
            disabled={disabled}
            onBlur={onBlur}
            onChange={(event) => commitChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            spellCheck
            className={cn(
              "h-full w-full resize-none bg-background p-4 font-mono text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/60",
              !isFullscreen && minHeightClassName,
              mode === "split" &&
                "border-b border-border/70 lg:border-b-0 lg:border-r",
            )}
          />
        )}

        {showPreview && (
          <div
            className={cn(
              "h-full overflow-auto bg-muted/15 p-5",
              !isFullscreen && minHeightClassName,
            )}
          >
            {value.trim() ? (
              <MarkdownMessage content={value} />
            ) : (
              <p className="text-sm italic text-muted-foreground">
                L'aperçu en direct apparaîtra ici dès que vous saisirez du
                contenu Markdown.
              </p>
            )}
          </div>
        )}
      </div>

      {/* ── Footer status bar ─────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/25 px-3.5 py-2 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-3 tabular-nums">
          <span>
            {stats.words} mot{stats.words !== 1 ? "s" : ""}
          </span>
          <span>
            {stats.chars} caractère{stats.chars !== 1 ? "s" : ""}
          </span>
          <span>
            {stats.lines} ligne{stats.lines !== 1 ? "s" : ""}
          </span>
        </div>
        <span className="font-medium text-muted-foreground/80">
          Markdown GFM pris en charge
        </span>
      </div>
    </div>
  );
}
