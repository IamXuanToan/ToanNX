"use client";

import { useEditor, useEditorState } from "@tiptap/react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";

import { createTiptapPlaceholderExtension } from "../tiptap-editor-extensions";
import type { TiptapBasicEditorProps, TiptapDocument } from "../tiptap-editor.types";
import { createBasicExtensions } from "../tiptap-extensions";

const EMPTY_BASIC_DOC: TiptapDocument = { type: "doc", content: [{ type: "paragraph" }] };

/**
 * Hook khởi tạo cho `TiptapBasicEditor` (bộ cơ bản cho ô Mô tả: chỉ hỗ trợ in đậm, in nghiêng).
 *
 * Thuộc tính `options["aria-invalid"]`: Trạng thái giá trị không hợp lệ để công cụ hỗ trợ nhận diện lỗi.
 *
 * Thuộc tính `options["aria-describedby"]`: ID các phần tử mô tả hoặc lỗi liên quan tới control.
 *
 * @param options - Các tham số của thao tác, gồm `value`, `onChange`, `onBlur`, `disabled`, `label`, `id`,
 * `placeholder`, `allowUnderline` = false, `contentClassName`, `"aria-invalid"`, `"aria-describedby"`.
 * @param options.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param options.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param options.onBlur - Callback: chuyển tiếp trạng thái mất focus của editor cho biểu mẫu.
 * @param options.disabled - Cờ khóa tương tác của control.
 * @param options.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param options.id - Khóa chính bản ghi cần thao tác.
 * @param options.placeholder - Nội dung gợi ý khi control chưa có giá trị.
 * @param options.allowUnderline - Tùy chọn mở rộng thêm gạch chân nếu thực sự cần (mặc định false: chỉ đậm/nghiêng). Mặc định `false`.
 * @param options.contentClassName - Các class bổ sung cho phần `content` của giao diện.
 * @returns Trạng thái và các thao tác trình soạn thảo, gồm `editor`, `active`, `charCount`.
 */
export function useTiptapBasicEditor({
  value,
  onChange,
  onBlur,
  disabled,
  label,
  id,
  placeholder,
  allowUnderline = false,
  contentClassName,
  "aria-invalid": invalid,
  "aria-describedby": descriptionId,
}: TiptapBasicEditorProps) {
  const t = useTranslations("common.editor");
  const [charCount, setCharCount] = useState(0);
  const callbacksRef = useRef({ onChange, onBlur });

  useEffect(() => {
    callbacksRef.current = { onChange, onBlur };
  }, [onChange, onBlur]);

  const effectivePlaceholder = placeholder ?? t("basicPlaceholder");
  const extensions = useMemo(
    () => [
      ...createBasicExtensions({ allowUnderline }),
      createTiptapPlaceholderExtension(effectivePlaceholder),
    ],
    [allowUnderline, effectivePlaceholder],
  );

  const editor = useEditor(
    {
      extensions,
      content: value ?? EMPTY_BASIC_DOC,
      immediatelyRender: false,
      editable: !disabled,
      /**
       * Đồng bộ trạng thái khi editor được khởi tạo.
       *
       * @param options - Các tham số của thao tác, gồm `editor`.
       * @param options.editor - Instance Tiptap editor phát sinh sự kiện hoặc đang được chọn trạng thái.
       */
      onCreate: ({ editor: current }) => setCharCount(current.getText().length),
      /**
       * Đồng bộ nội dung hoặc thống kê khi tài liệu editor thay đổi.
       *
       * @param options - Các tham số của thao tác, gồm `editor`.
       * @param options.editor - Instance Tiptap editor phát sinh sự kiện hoặc đang được chọn trạng thái.
       */
      onUpdate: ({ editor: current }) => {
        setCharCount(current.getText().length);
        callbacksRef.current.onChange(current.getJSON());
      },
      /**
       * Chuyển tiếp trạng thái mất focus của editor cho biểu mẫu.
       */
      onBlur: () => callbacksRef.current.onBlur?.(),
      editorProps: {
        attributes: {
          role: "textbox",
          "aria-multiline": "true",
          "aria-label": label,
          class:
            `outline-none min-h-24 p-3 text-sm leading-relaxed [&_p]:my-1 ` +
            `[&_.is-tiptap-empty]:before:pointer-events-none [&_.is-tiptap-empty]:before:float-left [&_.is-tiptap-empty]:before:h-0 [&_.is-tiptap-empty]:before:text-muted-foreground/55 [&_.is-tiptap-empty]:before:content-[attr(data-placeholder)] ${contentClassName ?? ""}`,
        },
      },
    },
    [extensions],
  );

  useEffect(() => {
    if (!editor || !value) return;
    if (JSON.stringify(editor.getJSON()) !== JSON.stringify(value)) {
      editor.commands.setContent(value, { emitUpdate: false });
      queueMicrotask(() => setCharCount(editor.getText().length));
    }
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) return;
    editor.setOptions({
      editorProps: {
        ...editor.options.editorProps,
        attributes: {
          ...editor.options.editorProps.attributes,
          id: id ?? "",
          "aria-label": label,
          "aria-invalid": String(Boolean(invalid)),
          "aria-describedby": descriptionId ?? "",
        },
      },
    });
  }, [editor, id, label, invalid, descriptionId]);

  const active = useEditorState({
    editor,
    /**
     * Chọn phần trạng thái editor cần theo dõi để cập nhật toolbar.
     *
     * @param options - Các tham số của thao tác, gồm `editor`.
     * @param options.editor - Đối tượng editor Tiptap hiện tại.
     * @returns Object trạng thái bold/italic/underline và khả năng undo/redo của editor; các cờ false khi chưa có editor.
     */
    selector: ({ editor: current }) => ({
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      underline: current?.isActive("underline") ?? false,
      canUndo: current?.can().undo() ?? false,
      canRedo: current?.can().redo() ?? false,
    }),
  });

  return { editor, active, charCount };
}
