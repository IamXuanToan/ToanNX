"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { BioSkill } from "../../../types/page.types";

/**
 * Quản lý nháp thêm/sửa kỹ năng, kiểm tên và trả focus sau mỗi thao tác.
 *
 * @param options - Danh sách kỹ năng, callback cập nhật và trạng thái khóa của form cha.
 * @param options.skills - Các mục kỹ năng trong trang hồ sơ.
 * @param options.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param options.disabled - Cờ khóa tương tác của control.
 * @returns Nháp, ref ô nhập/nút sửa và handler thêm, sửa, xóa, hủy, sắp xếp.
 */
export function usePageBioSkillsEditor({
  skills,
  onChange,
  disabled,
}: {
  skills: BioSkill[];
  onChange: (skills: BioSkill[]) => void;
  disabled: boolean;
}) {
  const [name, setName] = useState("");
  const [level, setLevel] = useState("");
  const [editing, setEditing] = useState<BioSkill | null>(null);
  const [invalidName, setInvalidName] = useState(false);
  const [invalidEdit, setInvalidEdit] = useState(false);
  const addNameRef = useRef<HTMLInputElement>(null);
  const editNameRef = useRef<HTMLInputElement>(null);
  const editButtons = useRef(new Map<string, HTMLButtonElement>());
  const returnFocusId = useRef<string | null>(null);
  const editingId = editing?.id;
  /**
   * Giữ ref ô tên trong dòng thêm kỹ năng để điều khiển focus.
   * @param element - Input hiện được mount; null khi React gỡ ref.
   */
  const setAddName = useCallback((element: HTMLInputElement | null) => {
    addNameRef.current = element;
  }, []);
  /**
   * Giữ ref ô tên trong dòng sửa kỹ năng để điều khiển focus.
   * @param element - Input hiện được mount; null khi React gỡ ref.
   */
  const setEditName = useCallback((element: HTMLInputElement | null) => {
    editNameRef.current = element;
  }, []);
  /**
   * Lưu ref nút sửa để phục hồi focus sau khi kết thúc chỉnh sửa.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   * @param element - Phần tử DOM cần đo, đọc thuộc tính hoặc gắn tương tác.
   */
  const registerEditButton = (id: string, element: HTMLButtonElement | null) => {
    if (element) editButtons.current.set(id, element);
    else editButtons.current.delete(id);
  };

  useEffect(() => {
    if (editingId) editNameRef.current?.focus();
    else if (returnFocusId.current) {
      editButtons.current.get(returnFocusId.current)?.focus();
      returnFocusId.current = null;
    }
  }, [editingId]);

  /**
   * Thêm phần tử mới vào danh sách đang chỉnh sửa.
   */
  const add = () => {
    if (disabled) return;
    if (!name.trim()) {
      setInvalidName(true);
      addNameRef.current?.focus();
      return;
    }
    onChange([
      ...skills,
      { id: crypto.randomUUID(), name: name.trim(), level: level.trim() || undefined },
    ]);
    setName("");
    setLevel("");
    setInvalidName(false);
    addNameRef.current?.focus();
  };
  /**
   * Chọn bản ghi hiện có làm dữ liệu chỉnh sửa.
   *
   * @param skill - Mục kỹ năng được chọn để chỉnh sửa.
   */
  const startEdit = (skill: BioSkill) => {
    if (disabled) return;
    setEditing({ ...skill });
    setInvalidEdit(false);
  };
  /**
   * Kiểm điều kiện `cancelEdit` trước khi dùng giá trị hoặc cho phép thao tác trang tùy chỉnh.
   */
  const cancelEdit = () => {
    if (disabled || !editing) return;
    returnFocusId.current = editing.id;
    setEditing(null);
    setInvalidEdit(false);
  };
  /**
   * Chốt dữ liệu của phần tử đang chỉnh sửa vào danh sách.
   */
  const saveEdit = () => {
    if (disabled || !editing) return;
    if (!editing.name.trim()) {
      setInvalidEdit(true);
      editNameRef.current?.focus();
      return;
    }
    onChange(
      skills.map((skill) =>
        skill.id === editing.id
          ? {
              ...editing,
              name: editing.name.trim(),
              level: editing.level?.trim() || undefined,
            }
          : skill,
      ),
    );
    cancelEdit();
  };
  /**
   * Yêu cầu xóa bản ghi được chọn qua luồng xác nhận của giao diện.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   */
  const remove = (id: string) => {
    if (disabled) return;
    onChange(skills.filter((skill) => skill.id !== id));
    if (editing?.id === id) setEditing(null);
    addNameRef.current?.focus();
  };
  /**
   * Thay đổi thứ tự các phần tử theo thao tác sắp xếp.
   *
   * @param next - Giá trị kế tiếp cần áp dụng vào trạng thái hiện tại.
   */
  const reorder = (next: BioSkill[]) => {
    if (!disabled && !editing) onChange(next);
  };
  return {
    name,
    setName,
    level,
    setLevel,
    editing,
    setEditing,
    invalidName,
    invalidEdit,
    setAddName,
    setEditName,
    registerEditButton,
    add,
    startEdit,
    cancelEdit,
    saveEdit,
    remove,
    reorder,
  };
}
