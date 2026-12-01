
"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";

type RichTextEditorProps = {
  value: string;
  onChange: (value: string) => void;
  onUploadImage: (file: File) => Promise<string>;
};

// Nút công cụ dùng chung cho thanh định dạng.
function ToolbarButton({
  label,
  active = false,
  disabled = false,
  onClick,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-semibold transition ${
        active
          ? "bg-red-100 text-red-700"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      } disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {label}
    </button>
  );
}

// Tạo nhóm nút định dạng cho thanh công cụ.
function EditorToolbar({
  editor,
  onSelectImage,
}: {
  editor: Editor;
  onSelectImage: () => void;
}) {
  // Chèn hoặc cập nhật liên kết tại vùng văn bản đang chọn.
  function handleLink() {
    const previousUrl = editor.getAttributes("link").href as
      | string
      | undefined;

    const url = window.prompt(
      "Nhập đường dẫn liên kết:",
      previousUrl || "https://",
    );

    if (url === null) return;

    if (!url.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: url.trim() })
      .run();
  }

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 p-2">
      <ToolbarButton
        label="B"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      />

      <ToolbarButton
        label="I"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      />

      <ToolbarButton
        label="U"
        active={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      />

      <div className="mx-1 h-6 w-px bg-slate-300" />

      <ToolbarButton
        label="H2"
        active={editor.isActive("heading", { level: 2 })}
        onClick={() =>
          editor.chain().focus().toggleHeading({ level: 2 }).run()
        }
      />

      <ToolbarButton
        label="H3"
        active={editor.isActive("heading", { level: 3 })}
        onClick={() =>
          editor.chain().focus().toggleHeading({ level: 3 }).run()
        }
      />

      <div className="mx-1 h-6 w-px bg-slate-300" />

      <ToolbarButton
        label="• Danh sách"
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />

      <ToolbarButton
        label="1. Danh sách"
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      />

      <div className="mx-1 h-6 w-px bg-slate-300" />

      <ToolbarButton
        label="←"
        active={editor.isActive({ textAlign: "left" })}
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
      />

      <ToolbarButton
        label="↔"
        active={editor.isActive({ textAlign: "center" })}
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
      />

      <ToolbarButton
        label="→"
        active={editor.isActive({ textAlign: "right" })}
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
      />

      <div className="mx-1 h-6 w-px bg-slate-300" />

      <ToolbarButton
        label="Liên kết"
        active={editor.isActive("link")}
        onClick={handleLink}
      />

      <ToolbarButton
        label="Ảnh +"
        onClick={onSelectImage}
      />

      <div className="ml-auto">
        <ToolbarButton
          label="Xóa định dạng"
          onClick={() =>
            editor.chain().focus().clearNodes().unsetAllMarks().run()
          }
        />
      </div>
    </div>
  );
}

export default function RichTextEditor({
  value,
  onChange,
  onUploadImage,
}: RichTextEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      Image.configure({
        inline: false,
        allowBase64: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          target: "_blank",
          rel: "noopener noreferrer",
          class: "text-red-600 underline underline-offset-2",
        },
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Placeholder.configure({
        placeholder: "Bắt đầu viết nội dung bài viết tại đây...",
      }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class:
          "prose prose-slate max-w-none min-h-[350px] px-4 py-5 text-sm leading-8 focus:outline-none sm:min-h-[450px] sm:px-6 sm:py-6",
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  // Đồng bộ nội dung khi chuyển giữa các bài viết hoặc tải dữ liệu mới.
  useEffect(() => {
    if (!editor) return;

    const currentContent = editor.getHTML();

    if (value !== currentContent) {
      editor.commands.setContent(value || "", {
        emitUpdate: false,
      });
    }
  }, [editor, value]);

  // Lưu vị trí con trỏ trước khi mở hộp thoại chọn ảnh.
    function handleSelectImage() {
        if (!editor) return;

        editorRef.current = editor;
        fileInputRef.current?.click();
    }

  // Tải ảnh lên Backend và chèn ảnh vào vị trí con trỏ.
  async function handleImageUpload(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];

    if (!file || !editor) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!allowedTypes.includes(file.type)) {
      setUploadError("Chỉ chấp nhận ảnh JPEG, PNG, WebP hoặc GIF.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Ảnh không được vượt quá 5 MB.");
      event.target.value = "";
      return;
    }

    setIsUploading(true);
    setUploadError("");

    try {
        const imageUrl = await onUploadImage(file);
        const activeEditor = editorRef.current;

        if (!activeEditor) return;

        activeEditor
        .chain()
        .focus()
        .setImage({ src: imageUrl, alt: file.name })
        .run();
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : "Không thể tải ảnh lên.",
      );
    } finally {
      setIsUploading(false);
      event.target.value = "";
    }
  }

  if (!editor) {
    return (
      <div className="flex min-h-[350px] items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-500">
        Đang khởi tạo trình soạn thảo...
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm">
      <EditorToolbar
        editor={editor}
        onSelectImage={handleSelectImage}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleImageUpload}
        disabled={isUploading}
        className="hidden"
      />

      {isUploading && (
        <div className="border-b border-blue-100 bg-blue-50 px-4 py-2 text-sm text-blue-700">
          Đang tải ảnh lên máy chủ...
        </div>
      )}

      {uploadError && (
        <div className="border-b border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700">
          {uploadError}
        </div>
      )}

      <EditorContent editor={editor} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
        <span>Hỗ trợ văn bản, hình ảnh và liên kết</span>
        <span>{isUploading ? "Đang tải ảnh..." : "Nội dung được lưu dưới dạng HTML"}</span>
      </div>
    </div>
  );
}
