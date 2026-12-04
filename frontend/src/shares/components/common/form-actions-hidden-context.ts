"use client";

import { createContext } from "react";

/** Form nhúng có thanh thao tác riêng (ví dụ ✓/× của dòng danh mục) không lặp nút cuối form. */
export const FormActionsHiddenContext = createContext(false);
