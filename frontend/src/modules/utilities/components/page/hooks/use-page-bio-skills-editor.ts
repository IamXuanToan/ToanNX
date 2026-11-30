"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { BioSkill } from "../../../types/page.types";

/**
 * Quản lý nháp thêm/sửa kỹ năng, kiểm tên và trả focus sau mỗi thao tác.
 *
 * @param options - Danh sách kỹ năng, callback cập nhật và trạng thái khóa của form cha.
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
  const setAddName = useCallback((element: HTMLInputElement | null) => {
    addNameRef.current = element;
  }, []);
  const setEditName = useCallback((element: HTMLInputElement | null) => {
    editNameRef.current = element;
  }, []);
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
  const startEdit = (skill: BioSkill) => {
    if (disabled) return;
    setEditing({ ...skill });
    setInvalidEdit(false);
  };
  const cancelEdit = () => {
    if (disabled || !editing) return;
    returnFocusId.current = editing.id;
    setEditing(null);
    setInvalidEdit(false);
  };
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
  const remove = (id: string) => {
    if (disabled) return;
    onChange(skills.filter((skill) => skill.id !== id));
    if (editing?.id === id) setEditing(null);
    addNameRef.current?.focus();
  };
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
