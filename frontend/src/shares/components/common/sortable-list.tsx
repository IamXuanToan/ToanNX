"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import React, { useId, useMemo } from "react";

import { SortableItem } from "./sortable-item";

/**
 * Di chuyển phần tử trong mảng từ vị trí cũ sang vị trí mới.
 *
 * @param list - Mảng nguồn.
 * @param startIndex - Vị trí ban đầu.
 * @param endIndex - Vị trí đích.
 * @returns Mảng mới đã được sắp xếp lại.
 */
export function reorderArray<T>(list: T[], startIndex: number, endIndex: number): T[] {
  if (startIndex === endIndex) return list;
  if (startIndex < 0 || endIndex < 0 || startIndex >= list.length || endIndex >= list.length) {
    return list;
  }
  const result = Array.from(list);
  const [removed] = result.splice(startIndex, 1);
  if (removed === undefined) return list;
  result.splice(endIndex, 0, removed);
  return result;
}

/**
 * Dữ liệu gồm `index`, `isDragging`, `isOver`, `isFirst`, `isLast`, `moveUp`, `moveDown`, `dragHandleProps`, dùng trong phần xử lý tương ứng của module.
 */
export interface SortableRenderState {
  index: number;
  isDragging: boolean;
  isOver: boolean;
  isFirst: boolean;
  isLast: boolean;
  moveUp: () => void;
  moveDown: () => void;
  dragHandleProps: {
    ref?: (element: HTMLElement | null) => void;
    className?: string;
    "aria-label"?: string;
    role?: string;
    tabIndex?: number;
    [key: string]: unknown;
  };
}

/**
 * Hợp đồng dữ liệu và callback cấu hình cho bảng dữ liệu.
 */
export interface SortableListProps<T> {
  items: T[];
  onReorder: (newItems: T[]) => void;
  keyExtractor?: (item: T, index: number) => string;
  renderItem: (item: T, state: SortableRenderState) => React.ReactNode;
  disabled?: boolean;
  className?: string;
  itemClassName?: string;
  dragHandlePosition?: "left" | "right" | "custom";
}

/**
 * Danh sách kéo thả sắp xếp thứ tự (Drag and Drop Reorderable List) chuẩn hóa dùng chung toàn hệ thống.
 * Sử dụng thư viện @dnd-kit chuyên dụng với thuật toán rectSortingStrategy hỗ trợ mượt mà cả danh sách dọc,
 * danh sách ngang và dạng lưới (grid / flex-wrap).
 * Tối ưu cảm ứng trên thiết bị di động với PointerSensor khoảng cách 5px tránh chạm nhầm,
 * hỗ trợ trợ năng bàn phím (KeyboardSensor).
 *
 * @param props - Dữ liệu và callback của component, gồm `items`, `onReorder`, `keyExtractor` = (item: T,
 * index: number) =>
 * (item as { id?: string })?.id ?? `sortable-item-${index}`, `renderItem`, `disabled` = false, `className` = "space-y-2", `itemClassName`, `dragHandlePosition` = "left".
 * @param props.items - Danh sách phần tử nguồn cần hiển thị hoặc xử lý.
 * @param props.onReorder - Callback cho tương tác `onReorder`, do component cha cung cấp.
 * @param props.keyExtractor - Callback `keyExtractor` của caller; tham số và kiểu kết quả theo hợp đồng đã khai báo. Mặc định `(item: T, index: number) =>
 * (item as { id?: string })?.id ?? `sortable-item-${index}``.
 * @param props.renderItem - Callback `renderItem` của caller; tham số và kiểu kết quả theo hợp đồng đã khai báo.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @param props.className - Các class giao diện bổ sung từ nơi sử dụng. Mặc định `"space-y-2"`.
 * @param props.itemClassName - Các class bổ sung cho phần `item` của giao diện.
 * @param props.dragHandlePosition - Vị trí tay nắm kéo hoặc chế độ caller tự cung cấp tay nắm. Mặc định `"left"`.
 * @returns Cây React hiển thị bảng dữ liệu theo dữ liệu và trạng thái hiện tại.
 */
export function SortableList<T>({
  items,
  onReorder,
  keyExtractor = (item: T, index: number) =>
    (item as { id?: string })?.id ?? `sortable-item-${index}`,
  renderItem,
  disabled = false,
  className = "space-y-2",
  itemClassName,
  dragHandlePosition = "left",
}: SortableListProps<T>) {
  const dndId = useId();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const itemIds = useMemo(() => {
    return items.map((item, index) => {
      const key = keyExtractor(item, index);
      return key ? String(key) : `sortable-item-${index}`;
    });
  }, [items, keyExtractor]);

  /**
   * Lưu thay đổi vị trí phần tử trong danh sách sắp xếp.
   *
   * @param from - Vị trí hoặc mốc bắt đầu của khoảng cần xét.
   * @param to - Vị trí hoặc mốc kết thúc của khoảng cần xét.
   */
  const handleMove = (from: number, to: number) => {
    if (disabled || from < 0 || to < 0 || from >= items.length || to >= items.length) return;
    const reordered = reorderArray(items, from, to);
    onReorder(reordered);
  };

  /**
   * Xử lý sự kiện `drag-end` trong thao tác tương tác của bảng dữ liệu.
   *
   * @param event - Sự kiện tương tác cần xử lý.
   */
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || disabled) return;

    const oldIndex = itemIds.indexOf(String(active.id));
    const newIndex = itemIds.indexOf(String(over.id));

    if (oldIndex !== -1 && newIndex !== -1) {
      const reordered = arrayMove(items, oldIndex, newIndex);
      onReorder(reordered);
    }
  };

  return (
    <DndContext
      id={dndId}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={itemIds} strategy={rectSortingStrategy}>
        <div className={className}>
          {items.map((item, index) => {
            const id = itemIds[index] ?? `sortable-item-${index}`;
            const isFirst = index === 0;
            const isLast = index === items.length - 1;

            return (
              <SortableItem
                key={id}
                id={id}
                item={item}
                index={index}
                isFirst={isFirst}
                isLast={isLast}
                disabled={disabled}
                dragHandlePosition={dragHandlePosition}
                itemClassName={itemClassName}
                onMove={handleMove}
                renderItem={renderItem}
              />
            );
          })}
        </div>
      </SortableContext>
    </DndContext>
  );
}
