import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import {
  assertUploadableImage,
  createLocalImagePreview,
  revokeLocalImagePreview,
  uploadMediaFile,
} from "@/lib/media-upload";
import Heading, { type Level } from "@tiptap/extension-heading";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import { BubbleMenu } from "@tiptap/react/menus";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Heading1,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Pilcrow,
  Quote,
  Redo2,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

type RichTextEditorProps = {
  value: string;
  onChange: (value: string) => void;
  onSave?: () => void;
  onUploadingChange?: (uploading: boolean) => void;
  readOnly?: boolean;
};

function replaceImageSrc(editor: Editor, from: string, to: string) {
  const { state, view } = editor;
  let transaction = state.tr;
  let changed = false;

  state.doc.descendants((node, pos) => {
    if (node.type.name === "image" && node.attrs.src === from) {
      transaction = transaction.setNodeMarkup(pos, undefined, {
        ...node.attrs,
        src: to,
      });
      changed = true;
    }
  });

  if (changed) {
    view.dispatch(transaction);
  }
}

function removeImageSrc(editor: Editor, src: string) {
  const matches: Array<{ pos: number; size: number }> = [];
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === "image" && node.attrs.src === src) {
      matches.push({ pos, size: node.nodeSize });
    }
  });

  if (!matches.length) return;

  let transaction = editor.state.tr;
  for (const match of matches.reverse()) {
    transaction = transaction.delete(match.pos, match.pos + match.size);
  }
  editor.view.dispatch(transaction);
}

function normalizeEditorHtml(html: string) {
  const trimmed = (html || "").trim();
  if (!trimmed || trimmed === "<p></p>" || trimmed === "<p><br></p>") {
    return "";
  }
  return trimmed;
}

function ToolbarButton({
  active,
  disabled,
  onClick,
  title,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground",
        active && "bg-accent text-accent-foreground",
      )}
    >
      {children}
    </Button>
  );
}

export default function RichTextEditor({
  value,
  onChange,
  onUploadingChange,
  readOnly = false,
}: RichTextEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const applyingExternalValue = useRef(false);
  const hydrated = useRef(false);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: [
      StarterKit.configure({
        heading: false,
        bulletList: {
          keepMarks: true,
          keepAttributes: false,
        },
        orderedList: {
          keepMarks: true,
          keepAttributes: false,
        },
      }),
      Heading.configure({
        levels: [1, 2, 3, 4],
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "article-link",
        },
      }),
      Image.configure({
        allowBase64: false,
        HTMLAttributes: {
          class: "article-image",
        },
      }),
      Placeholder.configure({
        placeholder: "ጽሑፉን እዚህ ይጻፉ… / Start writing your article…",
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class: "article-editor-content",
      },
    },
    onUpdate: ({ editor: current }) => {
      if (!hydrated.current || applyingExternalValue.current) return;
      onChange(current.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  useEffect(() => {
    if (!editor) return;
    const next = value || "";
    const current = editor.getHTML();
    if (normalizeEditorHtml(next) === normalizeEditorHtml(current)) {
      hydrated.current = true;
      return;
    }

    // Keep in-progress typing, but always restore loaded article HTML
    // if the editor is still empty after the parent value arrives.
    if (hydrated.current && editor.isFocused && normalizeEditorHtml(current)) {
      return;
    }

    applyingExternalValue.current = true;
    editor.commands.setContent(next, { emitUpdate: false });
    applyingExternalValue.current = false;
    hydrated.current = true;
  }, [editor, value]);

  useEffect(() => {
    onUploadingChange?.(uploading);
  }, [onUploadingChange, uploading]);

  if (!editor) {
    return (
      <div className="article-editor-shell min-h-[320px] animate-pulse bg-muted/40" />
    );
  }

  const headingLabel = editor.isActive("heading", { level: 1 })
    ? "Heading 1"
    : editor.isActive("heading", { level: 2 })
      ? "Heading 2"
      : editor.isActive("heading", { level: 3 })
        ? "Heading 3"
        : editor.isActive("heading", { level: 4 })
          ? "Heading 4"
          : "Paragraph";

  const setHeading = (level: Level | 0) => {
    if (level === 0) {
      editor.chain().focus().setParagraph().run();
      return;
    }
    editor.chain().focus().toggleHeading({ level }).run();
  };

  const setLink = () => {
    const previous = editor.getAttributes("link").href as string | undefined;
    setLinkUrl(previous || "https://");
    setLinkDialogOpen(true);
  };

  const applyLink = () => {
    const url = linkUrl.trim();
    if (!url) {
      editor?.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      editor
        ?.chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: url })
        .run();
    }
    setLinkDialogOpen(false);
  };

  const handleImageSelected = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !editor) return;

    try {
      assertUploadableImage(file);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to upload photo",
      );
      return;
    }

    const localPreview = createLocalImagePreview(file);
    editor
      .chain()
      .focus()
      .setImage({ src: localPreview, alt: file.name })
      .run();
    setUploading(true);
    try {
      const media = await uploadMediaFile(file);
      replaceImageSrc(editor, localPreview, media.url);
      onChange(editor.getHTML());
      toast.success("Photo added to article");
    } catch (error) {
      removeImageSrc(editor, localPreview);
      onChange(editor.getHTML());
      toast.error(
        error instanceof Error ? error.message : "Failed to upload photo",
      );
    } finally {
      revokeLocalImagePreview(localPreview);
      setUploading(false);
    }
  };

  return (
    <div className="article-editor-shell">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        onChange={handleImageSelected}
      />

      {!readOnly && (
        <div className="article-editor-toolbar">
          <div className="flex items-center gap-0.5">
            <ToolbarButton
              title="Undo"
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
            >
              <Undo2 size={16} />
            </ToolbarButton>
            <ToolbarButton
              title="Redo"
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
            >
              <Redo2 size={16} />
            </ToolbarButton>
          </div>

          <Separator orientation="vertical" className="mx-1 h-6" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-1 px-2 text-muted-foreground hover:text-foreground"
              >
                {editor.isActive("heading") ? (
                  <Heading1 size={15} />
                ) : (
                  <Pilcrow size={15} />
                )}
                <span className="text-xs font-medium">{headingLabel}</span>
                <ChevronDown size={14} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-[10rem]">
              <DropdownMenuItem onClick={() => setHeading(0)}>
                Paragraph
              </DropdownMenuItem>
              {([1, 2, 3, 4] as Level[]).map((level) => (
                <DropdownMenuItem
                  key={level}
                  onClick={() => setHeading(level)}
                  className={cn(
                    editor.isActive("heading", { level }) && "bg-accent",
                  )}
                >
                  Heading {level}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Separator orientation="vertical" className="mx-1 h-6" />

          <div className="flex items-center gap-0.5">
            <ToolbarButton
              title="Bold"
              active={editor.isActive("bold")}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <Bold size={16} />
            </ToolbarButton>
            <ToolbarButton
              title="Italic"
              active={editor.isActive("italic")}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <Italic size={16} />
            </ToolbarButton>
            <ToolbarButton
              title="Underline"
              active={editor.isActive("underline")}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
            >
              <UnderlineIcon size={16} />
            </ToolbarButton>
          </div>

          <Separator orientation="vertical" className="mx-1 h-6" />

          <div className="flex items-center gap-0.5">
            <ToolbarButton
              title="Bullet list"
              active={editor.isActive("bulletList")}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              <List size={16} />
            </ToolbarButton>
            <ToolbarButton
              title="Numbered list"
              active={editor.isActive("orderedList")}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered size={16} />
            </ToolbarButton>
            <ToolbarButton
              title="Quote"
              active={editor.isActive("blockquote")}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
              <Quote size={16} />
            </ToolbarButton>
          </div>

          <Separator orientation="vertical" className="mx-1 h-6" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                title="Align"
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
              >
                <AlignLeft size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem
                onClick={() =>
                  editor.chain().focus().setTextAlign("left").run()
                }
              >
                <AlignLeft size={16} className="mr-2" /> Left
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  editor.chain().focus().setTextAlign("center").run()
                }
              >
                <AlignCenter size={16} className="mr-2" /> Center
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  editor.chain().focus().setTextAlign("right").run()
                }
              >
                <AlignRight size={16} className="mr-2" /> Right
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  editor.chain().focus().setTextAlign("justify").run()
                }
              >
                <AlignJustify size={16} className="mr-2" /> Justify
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <ToolbarButton
            title="Add link"
            active={editor.isActive("link")}
            onClick={setLink}
          >
            <LinkIcon size={16} />
          </ToolbarButton>
          <ToolbarButton
            title="Upload photo"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <ImageIcon size={16} />
            )}
          </ToolbarButton>
        </div>
      )}

      {!readOnly && editor && (
        <BubbleMenu
          editor={editor}
          options={{ placement: "top" }}
          className="article-editor-bubble"
        >
          <ToolbarButton
            title="Bold"
            active={editor.isActive("bold")}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Italic"
            active={editor.isActive("italic")}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Underline"
            active={editor.isActive("underline")}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Link"
            active={editor.isActive("link")}
            onClick={setLink}
          >
            <LinkIcon size={15} />
          </ToolbarButton>
        </BubbleMenu>
      )}

      <EditorContent editor={editor} />

      <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Insert link</DialogTitle>
            <DialogDescription>
              Paste a URL, or leave the field empty to remove the current link.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="article-link-url">URL</Label>
            <Input
              id="article-link-url"
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              placeholder="https://"
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  applyLink();
                }
              }}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setLinkDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={applyLink}>
              Apply link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
