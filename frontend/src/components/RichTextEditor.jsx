import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

const EMPTY_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export default function RichTextEditor({
  value,
  onChange,
  editable = true,
  resetKey = 0,
}) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: value || EMPTY_DOC,
    editable,
    onUpdate: ({ editor: instance }) => {
      if (editable && onChange) {
        onChange(instance.getJSON());
      }
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(editable);
  }, [editor, editable]);

  useEffect(() => {
    if (!editor) return;
    if (!editable) {
      editor.commands.setContent(value || EMPTY_DOC, { emitUpdate: false });
    }
  }, [editor, editable, value]);

  useEffect(() => {
    if (!editor || !editable || resetKey === 0) return;
    editor.commands.setContent(value || EMPTY_DOC, { emitUpdate: false });
  }, [editor, editable, resetKey, value]);

  if (!editor) return null;

  return (
    <div
      style={{
        border: editable ? "1px solid #cbd5e1" : "none",
        padding: editable ? 12 : 0,
      }}
    >
      {editable && (
        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            marginBottom: 10,
          }}
        >
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            Bold
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            Italic
          </button>
          <button
            type="button"
            onClick={() =>
              editor.chain().focus().toggleHeading({ level: 2 }).run()
            }
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          >
            Code Block
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            List
          </button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
