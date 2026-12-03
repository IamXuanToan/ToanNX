import { mergeAttributes, Node } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";

import { MergeFieldBadgeView } from "./merge-field-badge-view";

/**
 * Tiptap inline Node đại diện cho trường trộn biến `{{fieldKey}}` trong mẫu email.
 * Hiển thị dưới dạng badge đẹp khi soạn thảo, xuất ra `<span data-merge-field="...">` và text `{{fieldKey}}`.
 */
export const MergeFieldNode = Node.create({
  name: "mergeField",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  /**
   * Khai báo thuộc tính cùng mặc định và cách chuyển đổi của node Tiptap.
   *
   * @returns Bản đồ thuộc tính node cùng mặc định và cách đọc/ghi HTML.
   */
  addAttributes() {
    return {
      fieldKey: {
        default: "",
        /**
         * Khai báo các phần tử HTML được nhận diện khi đọc nội dung vào Tiptap.
         *
         * @param element - Phần tử DOM cần đo, đọc thuộc tính hoặc gắn tương tác.
         * @returns Các quy tắc nhận diện thẻ HTML và cách đọc thuộc tính của node.
         */
        parseHTML: (element) => element.getAttribute("data-merge-field") || "",
        /**
         * Dựng biểu diễn HTML của node Tiptap từ thuộc tính hiện tại.
         *
         * @param attributes - Các thuộc tính của node editor cần kiểm tra hoặc biểu diễn.
         * @returns Cấu trúc HTML hoặc DOMOutputSpec để editor kết xuất node.
         */
        renderHTML: (attributes) => ({
          "data-merge-field": String(attributes.fieldKey || ""),
        }),
      },
      label: {
        default: "",
        /**
         * Khai báo các phần tử HTML được nhận diện khi đọc nội dung vào Tiptap.
         *
         * @param element - Phần tử DOM cần đo, đọc thuộc tính hoặc gắn tương tác.
         * @returns Các quy tắc nhận diện thẻ HTML và cách đọc thuộc tính của node.
         */
        parseHTML: (element) => element.getAttribute("data-merge-label") || "",
        /**
         * Dựng biểu diễn HTML của node Tiptap từ thuộc tính hiện tại.
         *
         * @param attributes - Các thuộc tính của node editor cần kiểm tra hoặc biểu diễn.
         * @returns Cấu trúc HTML hoặc DOMOutputSpec để editor kết xuất node.
         */
        renderHTML: (attributes) =>
          attributes.label ? { "data-merge-label": String(attributes.label) } : {},
      },
    };
  },

  /**
   * Khai báo các phần tử HTML được nhận diện khi đọc nội dung vào Tiptap.
   *
   * @returns Các quy tắc nhận diện thẻ HTML và cách đọc thuộc tính của node.
   */
  parseHTML() {
    return [{ tag: "span[data-merge-field]" }];
  },

  /**
   * Dựng biểu diễn HTML của node Tiptap từ thuộc tính hiện tại.
   *
   * @param options - Các tham số của thao tác, gồm `node`, `HTMLAttributes`.
   * @param options.node - Node nội dung hiện tại cần đọc hoặc chuyển đổi.
   * @param options.HTMLAttributes - Các thuộc tính HTML do Tiptap cung cấp để ghép vào DOM của node.
   * @returns Cấu trúc HTML hoặc DOMOutputSpec để editor kết xuất node.
   */
  renderHTML({ node, HTMLAttributes }) {
    const fieldKey = String(node.attrs.fieldKey || "");
    return [
      "span",
      mergeAttributes(HTMLAttributes, {
        class:
          "inline-flex items-center rounded-md border border-primary/25 bg-primary/10 px-1.5 py-0.5 font-mono text-xs font-medium text-primary mx-0.5",
      }),
      `{{${fieldKey}}}`,
    ];
  },

  /**
   * Kết xuất văn bản nguồn theo các quy tắc định dạng hiện tại.
   *
   * @param options - Các tham số của thao tác, gồm `node`.
   * @param options.node - Node nội dung hiện tại cần đọc hoặc chuyển đổi.
   * @returns Placeholder dạng `{{fieldKey}}`; fieldKey trống tạo `{{}}`.
   */
  renderText({ node }) {
    return `{{${String(node.attrs.fieldKey || "")}}}`;
  },

  /**
   * Đăng ký cách kết xuất giao diện tương tác của node Tiptap.
   *
   * @returns Bộ dựng NodeView cho node editor tương ứng.
   */
  addNodeView() {
    return ReactNodeViewRenderer(MergeFieldBadgeView);
  },
});
