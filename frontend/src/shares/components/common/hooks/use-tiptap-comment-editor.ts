"use client";

import { useEditor, useEditorState } from "@tiptap/react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { createTiptapPlaceholderExtension } from "../tiptap-editor-extensions";
import type { TiptapCommentEditorProps, TiptapDocument } from "../tiptap-editor.types";
import { createCommentExtensions } from "../tiptap-extensions";
import { isAllowedLink } from "./use-tiptap-toolbar";

const EMPTY_COMMENT_DOC: TiptapDocument = { type: "doc", content: [{ type: "paragraph" }] };

/**
 * Hook quản lý `TiptapCommentEditor` (bộ chuyên dụng cho bình luận): hỗ trợ phím tắt `Ctrl/Cmd+Enter`
 * để gửi nhanh, kiểm tra rỗng/vượt độ dài và tự làm sạch khung nhập sau khi gửi.
 *
 * Thuộc tính `options["aria-invalid"]`: Trạng thái giá trị không hợp lệ để công cụ hỗ trợ nhận diện lỗi.
 *
 * Thuộc tính `options["aria-describedby"]`: ID các phần tử mô tả hoặc lỗi liên quan tới control.
 *
 * @param options - Các tham số của thao tác, gồm `value`, `onChange`, `onSubmit`, `disabled`,
 * `isSubmitting` = false, `label`, `id`, `placeholder`, `maxLength`, `clearOnSubmit` = true,
 * `contentClassName`, `"aria-invalid"`, `"aria-describedby"`.
 * @param options.value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
 * @param options.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param options.onSubmit - Callback nhận dữ liệu đã kiểm tra khi người dùng gửi biểu mẫu.
 * @param options.disabled - Cờ khóa tương tác của control.
 * @param options.isSubmitting - Cờ biểu mẫu đang gửi dữ liệu. Mặc định `false`.
 * @param options.label - Nhãn hiển thị của trường hoặc thao tác.
 * @param options.id - Khóa chính bản ghi cần thao tác.
 * @param options.placeholder - Nội dung gợi ý khi control chưa có giá trị.
 * @param options.maxLength - Số ký tự tối đa control cho phép nhập.
 * @param options.clearOnSubmit - Tự xóa trắng sau khi gửi thành công (mặc định true khi dùng làm ô bình luận mới). Mặc định `true`.
 * @param options.contentClassName - Các class bổ sung cho phần `content` của giao diện.
 * @returns Trạng thái và các thao tác trình soạn thảo, gồm `editor`, `active`, `textLength`, `isEmpty`,
 * `overLimit`, `linkError`, `clearLinkError`, `setLink`, `handleSubmit`.
 */
export function useTiptapCommentEditor({
  value,
  onChange,
  onSubmit,
  disabled,
  isSubmitting = false,
  label,
  id,
  placeholder,
  maxLength,
  clearOnSubmit = true,
  contentClassName,
  "aria-invalid": invalid,
  "aria-describedby": descriptionId,
}: TiptapCommentEditorProps) {
  const t = useTranslations("common.editor");
  const [textLength, setTextLength] = useState(0);
  const [linkError, setLinkError] = useState("");
  const effectivePlaceholder = placeholder ?? t("commentPlaceholder");

  const extensions = useMemo(
    () => [...createCommentExtensions(), createTiptapPlaceholderExtension(effectivePlaceholder)],
    [effectivePlaceholder],
  );

  const submitRef = useRef<() => void>(() => {});
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const editor = useEditor(
    {
      extensions,
      content: value ?? EMPTY_COMMENT_DOC,
      immediatelyRender: false,
      editable: !(disabled || isSubmitting),
      /**
       * Đồng bộ trạng thái khi editor được khởi tạo.
       *
       * @param options - Các tham số của thao tác, gồm `editor`.
       * @param options.editor - Instance Tiptap editor phát sinh sự kiện hoặc đang được chọn trạng thái.
       */
      onCreate: ({ editor: current }) => setTextLength(current.getText().trim().length),
      /**
       * Đồng bộ nội dung hoặc thống kê khi tài liệu editor thay đổi.
       *
       * @param options - Các tham số của thao tác, gồm `editor`.
       * @param options.editor - Instance Tiptap editor phát sinh sự kiện hoặc đang được chọn trạng thái.
       */
      onUpdate: ({ editor: current }) => {
        setTextLength(current.getText().trim().length);
        onChangeRef.current?.(current.getJSON());
      },
      editorProps: {
        /**
         * Xử lý phím bấm theo các thao tác bàn phím của control.
         *
         * @param _ - Tham số của callback không được dùng trực tiếp trong nhánh xử lý hiện tại.
         * @param event - Sự kiện tương tác cần xử lý.
         * @returns `true` khi Ctrl/Meta+Enter đã được chặn mặc định và gọi submitRef; phím khác trả `false`.
         */
        handleKeyDown: (_, event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
            event.preventDefault();
            submitRef.current();
            return true;
          }
          return false;
        },
        attributes: {
          role: "textbox",
          "aria-multiline": "true",
          "aria-label": label,
          class:
            `outline-none min-h-20 max-h-60 overflow-y-auto px-3.5 py-2.5 text-sm leading-relaxed ` +
            `[&_p]:my-1 [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ml-5 ` +
            `[&_blockquote]:border-l-2 [&_blockquote]:border-primary/60 [&_blockquote]:pl-3 [&_blockquote]:italic ` +
            `[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_a]:text-primary [&_a]:underline ` +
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
      queueMicrotask(() => setTextLength(editor.getText().trim().length));
    }
  }, [editor, value]);

  useEffect(() => {
    editor?.setEditable(!(disabled || isSubmitting), false);
  }, [editor, disabled, isSubmitting]);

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
     * @returns Các cờ định dạng nội tuyến, liên kết, trích dẫn và danh sách đang bật; false khi editor chưa sẵn sàng.
     */
    selector: ({ editor: current }) => ({
      bold: current?.isActive("bold") ?? false,
      italic: current?.isActive("italic") ?? false,
      strike: current?.isActive("strike") ?? false,
      code: current?.isActive("code") ?? false,
      link: current?.isActive("link") ?? false,
      blockquote: current?.isActive("blockquote") ?? false,
      bulletList: current?.isActive("bulletList") ?? false,
      orderedList: current?.isActive("orderedList") ?? false,
    }),
  });

  const isEmpty = textLength === 0;
  const overLimit = Boolean(maxLength && textLength > maxLength);

  /**
   * Gửi JSON bình luận khi editor sẵn sàng, hợp lệ và chưa bận; xóa nội dung sau khi gửi thành công nếu clearOnSubmit bật.
   * @returns Promise hoàn tất sau callback onSubmit, hoặc ngay khi điều kiện gửi chưa thỏa.
   * @throws {Error} Khi callback onSubmit thất bại; nội dung editor được giữ lại.
   */
  const handleSubmit = useCallback(async () => {
    if (!editor || disabled || isSubmitting || isEmpty || overLimit) return;
    const json = editor.getJSON();
    await onSubmit(json);
    if (clearOnSubmit) {
      editor.commands.setContent(EMPTY_COMMENT_DOC, { emitUpdate: true });
      setTextLength(0);
    }
  }, [editor, disabled, isSubmitting, isEmpty, overLimit, onSubmit, clearOnSubmit]);

  useEffect(() => {
    submitRef.current = () => {
      void handleSubmit();
    };
  }, [handleSubmit]);

  /**
   * Cập nhật liên kết cho trình soạn thảo.
   *
   * @param href - Đường dẫn nội bộ hoặc URL đích của liên kết.
   * @param invalidMessage - Thông báo i18n khi giá trị không hợp lệ.
   * @returns `true` khi xóa liên kết hoặc URL hợp lệ đã được áp dụng; `false` khi chưa có editor hoặc URL bị từ chối, kèm lỗi hiển thị.
   */
  const setLink = (href: string, invalidMessage: string) => {
    if (!editor) return false;
    if (!href) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setLinkError("");
      return true;
    }
    if (!isAllowedLink(href)) {
      setLinkError(invalidMessage);
      return false;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    setLinkError("");
    return true;
  };

  return {
    editor,
    active,
    textLength,
    isEmpty,
    overLimit,
    linkError,
    /**
     * Xóa lỗi URL đang hiển thị trước lần nhập tiếp theo.
     */
    clearLinkError: () => setLinkError(""),
    setLink,
    handleSubmit,
  };
}
