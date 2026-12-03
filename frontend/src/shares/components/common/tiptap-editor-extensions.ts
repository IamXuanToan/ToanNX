"use client";

import { type AnyExtension, Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { ReactNodeViewRenderer } from "@tiptap/react";

import { createBaseExtensions, LibraryImage } from "./tiptap-extensions";
import { TiptapImageNodeView } from "./tiptap-image-node-view";

/**
 * Node ảnh mở rộng dành riêng cho môi trường Editor phía Client (gắn NodeView tương tác kéo kích thước
 * và căn lề). Phần `tiptap-extensions.ts` vẫn giữ thuần server-safe để `TiptapContent` chạy được ở SSR.
 */
export const InteractiveLibraryImage = LibraryImage.extend({
  /**
   * Đăng ký cách kết xuất giao diện tương tác của node Tiptap.
   *
   * @returns Bộ dựng NodeView cho node editor tương ứng.
   */
  addNodeView() {
    return ReactNodeViewRenderer(TiptapImageNodeView);
  },
});

/**
 * Extension hiển thị placeholder nhẹ nhàng ở dòng trống đang đặt con trỏ (dùng chung cho Full, Basic,
 * Comment mà không cần cài thêm gói `@tiptap/extension-placeholder`).
 *
 * @param placeholderText - Chuỗi gợi ý hiển thị khi editor chưa có nội dung.
 * @returns Extension Tiptap bổ sung decoration placeholder cho đoạn văn trống.
 */
export function createTiptapPlaceholderExtension(placeholderText: string): AnyExtension {
  return Extension.create({
    name: "tiptapPlaceholder",
    /**
     * Đăng ký plugin ProseMirror của extension editor.
     *
     * @returns Danh sách chứa plugin ProseMirror đánh dấu đoạn văn trống bằng placeholder khi có một đoạn hoặc con trỏ nằm trong đoạn.
     */
    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: new PluginKey("tiptapPlaceholder"),
          props: {
            /**
             * Tính các decoration cần áp dụng cho nội dung editor hiện tại.
             *
             * @param options - Các tham số của thao tác, gồm `doc`, `selection`.
             * @param options.doc - Tài liệu ProseMirror hiện tại cần tính decoration.
             * @param options.selection - Vùng chọn hiện tại, dùng xác định đoạn văn đang có con trỏ.
             * @returns DecorationSet đánh dấu các đoạn văn trống phù hợp vị trí con trỏ; rỗng nếu placeholderText trống.
             */
            decorations: ({ doc, selection }) => {
              if (!placeholderText) return DecorationSet.empty;
              const decorations: Decoration[] = [];
              const { anchor } = selection;
              doc.descendants((node, pos) => {
                const isParagraph = node.type.name === "paragraph";
                const isEmpty = node.content.size === 0;
                const cursorInside = anchor >= pos && anchor <= pos + node.nodeSize;
                if (isParagraph && isEmpty && (doc.childCount === 1 || cursorInside)) {
                  decorations.push(
                    Decoration.node(pos, pos + node.nodeSize, {
                      class: "is-tiptap-empty",
                      "data-placeholder": placeholderText,
                    }),
                  );
                }
              });
              return DecorationSet.create(doc, decorations);
            },
          },
        }),
      ];
    },
  });
}

/**
 * Danh sách extension nền phía Client cho editor có đầy đủ NodeView ảnh tương tác.
 *
 * @returns Các extension nền, thay extension image bằng InteractiveLibraryImage dạng block và không nhận ảnh base64.
 */
export function createEditorBaseExtensions(): AnyExtension[] {
  return createBaseExtensions().map((extension) =>
    extension.name === "image"
      ? InteractiveLibraryImage.configure({ inline: false, allowBase64: false })
      : extension,
  );
}
