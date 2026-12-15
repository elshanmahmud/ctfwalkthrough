import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { uploadImage } from "../api/client";

const EMPTY_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

const INACTIVE_BTN_CLASS =
  "cursor-pointer rounded-md border border-slate-700 bg-slate-800/90 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-sky-500/50 hover:bg-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50";

const ACTIVE_BTN_CLASS =
  "cursor-pointer rounded-md border border-sky-300 bg-sky-500 px-2.5 py-1 text-xs font-semibold text-slate-950 ring-2 ring-sky-400/50 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-50";

export default function RichTextEditor({
  value,
  onChange,
  editable = true,
  resetKey = 0,
}) {
  const imageInput = useRef(null);
  const latestValueRef = useRef(value);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState("");

  latestValueRef.current = value;

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({ inline: false, allowBase64: false }),
    ],
    content: value || EMPTY_DOC,
    editable,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor: instance }) => {
      if (editable && onChange) {
        onChange(instance.getJSON());
      }
    },
  });

  const toolbarState = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      if (!instance) {
        return {
          bold: false,
          italic: false,
          code: false,
          blockquote: false,
          link: false,
          h2: false,
          h3: false,
          codeBlock: false,
          bulletList: false,
          orderedList: false,
        };
      }
      return {
        bold: instance.isActive("bold"),
        italic: instance.isActive("italic"),
        code: instance.isActive("code"),
        blockquote: instance.isActive("blockquote"),
        link: instance.isActive("link"),
        h2: instance.isActive("heading", { level: 2 }),
        h3: instance.isActive("heading", { level: 3 }),
        codeBlock: instance.isActive("codeBlock"),
        bulletList: instance.isActive("bulletList"),
        orderedList: instance.isActive("orderedList"),
      };
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(editable);
    editor.view.dom.className = editable
      ? "ProseMirror min-h-[240px]"
      : "ProseMirror";
  }, [editor, editable]);

  useEffect(() => {
    if (!editor) return;
    if (!editable) {
      editor.commands.setContent(latestValueRef.current || EMPTY_DOC, {
        emitUpdate: false,
      });
    }
  }, [editor, editable]);

  useEffect(() => {
    if (!editor || resetKey === 0) return;
    editor.commands.setContent(latestValueRef.current || EMPTY_DOC, {
      emitUpdate: false,
    });
  }, [editor, resetKey]);

  if (!editor) return null;

  async function handleImageUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadError("");
    setUploadingImage(true);
    try {
      const image = await uploadImage(file);
      editor.chain().focus().setImage({ src: image.url, alt: file.name }).run();
    } catch (error) {
      setUploadError(error.message);
    } finally {
      setUploadingImage(false);
    }
  }

  function handleEmbedImage() {
    const source = window.prompt("Enter an image URL");
    if (!source) return;
    let url;
    try {
      url = new URL(source.trim(), window.location.origin);
    } catch {
      setUploadError("Enter a valid image URL.");
      return;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      setUploadError("Image URLs must use HTTP or HTTPS.");
      return;
    }
    setUploadError("");
    editor.chain().focus().setImage({ src: url.href }).run();
  }

  function handleLink() {
    const currentHref = editor.getAttributes("link").href || "https://";
    const href = window.prompt("Enter a link URL", currentHref);
    if (href === null) return;
    const chain = editor.chain().focus().extendMarkRange("link");
    if (href.trim()) {
      chain.setLink({ href: href.trim() }).run();
    } else {
      chain.unsetLink().run();
    }
  }

  function renderToggleButton(label, isActive, onClick) {
    return (
      <button
        type="button"
        aria-pressed={Boolean(isActive)}
        data-active={isActive ? "true" : "false"}
        className={isActive ? ACTIVE_BTN_CLASS : INACTIVE_BTN_CLASS}
        onClick={onClick}
      >
        {label}
      </button>
    );
  }

  return (
    <div
      className={
        editable
          ? "rounded-xl border border-slate-800 bg-slate-900/80 p-3.5"
          : "bg-transparent"
      }
    >
      {editable && (
        <div className="mb-3 flex flex-wrap gap-1.5 border-b border-slate-800 pb-3">
          {renderToggleButton("Bold", toolbarState?.bold, () =>
            editor.chain().focus().toggleBold().run(),
          )}
          {renderToggleButton("Italic", toolbarState?.italic, () =>
            editor.chain().focus().toggleItalic().run(),
          )}
          {renderToggleButton("Inline Code", toolbarState?.code, () =>
            editor.chain().focus().toggleCode().run(),
          )}
          {renderToggleButton("Blockquote", toolbarState?.blockquote, () =>
            editor.chain().focus().toggleBlockquote().run(),
          )}
          {renderToggleButton("Link", toolbarState?.link, handleLink)}
          {renderToggleButton("H2", toolbarState?.h2, () =>
            editor.chain().focus().toggleHeading({ level: 2 }).run(),
          )}
          {renderToggleButton("H3", toolbarState?.h3, () =>
            editor.chain().focus().toggleHeading({ level: 3 }).run(),
          )}
          {renderToggleButton("Code Block", toolbarState?.codeBlock, () =>
            editor.chain().focus().toggleCodeBlock().run(),
          )}
          {renderToggleButton("Unordered List", toolbarState?.bulletList, () =>
            editor.chain().focus().toggleBulletList().run(),
          )}
          {renderToggleButton("Ordered List", toolbarState?.orderedList, () =>
            editor.chain().focus().toggleOrderedList().run(),
          )}
          <button
            type="button"
            className={INACTIVE_BTN_CLASS}
            onClick={() => editor.chain().focus().undo().run()}
          >
            Undo
          </button>
          <button
            type="button"
            className={INACTIVE_BTN_CLASS}
            onClick={() => editor.chain().focus().redo().run()}
          >
            Redo
          </button>
          <button
            type="button"
            className={INACTIVE_BTN_CLASS}
            disabled={uploadingImage}
            onClick={() => imageInput.current?.click()}
          >
            {uploadingImage ? "Uploading..." : "Upload Image"}
          </button>
          <button
            type="button"
            className={INACTIVE_BTN_CLASS}
            onClick={handleEmbedImage}
          >
            Embed Image URL
          </button>
          <input
            ref={imageInput}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={handleImageUpload}
            hidden
          />
        </div>
      )}
      {editable && uploadError && (
        <p
          role="alert"
          className="mb-3 rounded-lg border border-rose-500/30 bg-rose-950/40 px-3 py-2 text-xs text-rose-300"
        >
          {uploadError}
        </p>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
