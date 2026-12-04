"use client";

import { cn } from "cn";
import { Check, GripVertical, Pencil, Plus, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { SortableList } from "@/shares/components/common/sortable-list";
import { Button } from "@/shares/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shares/components/ui/card";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";

import type { BioSkill } from "../../types/page.types";
import { usePageBioSkillsEditor } from "./hooks/use-page-bio-skills-editor";

/**
 * Danh sách kỹ năng với form thêm và sửa tại từng dòng, hỗ trợ phím Enter/Escape và kéo thả.
 *
 * @param props - Kỹ năng đang có, callback cập nhật nháp form cha và trạng thái chỉ xem.
 * @param props.skills - Các mục kỹ năng trong trang hồ sơ.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @returns Card kỹ năng có thể thao tác trên desktop/mobile.
 */
export function PageBioSkillsEditor({
  skills,
  onChange,
  disabled = false,
}: {
  skills: BioSkill[];
  onChange: (skills: BioSkill[]) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("utilities.customPages.pages.bioEditor");
  const tCommon = useTranslations("common.actions");
  const tTable = useTranslations("common.table");
  const id = useId();
  const {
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
  } = usePageBioSkillsEditor({ skills, onChange, disabled });
  return (
    <Card className="@container rounded-xl shadow-none">
      <CardHeader>
        <CardTitle>{t("skillsTitle", { count: skills.length })}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!disabled ? (
          <div
            className="grid items-end gap-3 @sm:grid-cols-2 @lg:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)_auto]"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add();
              }
            }}
          >
            <div className="space-y-2">
              <Label htmlFor={`${id}-name`}>{t("skillName")}</Label>
              <Input
                id={`${id}-name`}
                ref={setAddName}
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-invalid={invalidName || undefined}
                aria-describedby={invalidName ? `${id}-name-error` : undefined}
                placeholder={t("skillNamePlaceholder")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${id}-level`}>{t("skillLevel")}</Label>
              <Input
                id={`${id}-level`}
                value={level}
                onChange={(event) => setLevel(event.target.value)}
                placeholder={t("skillLevelPlaceholder")}
              />
            </div>
            <Button type="button" className="@sm:col-span-2 @lg:col-span-1" onClick={add}>
              <Plus aria-hidden="true" />
              {t("addSkill")}
            </Button>
            {invalidName ? (
              <p
                id={`${id}-name-error`}
                role="alert"
                className="text-destructive col-span-full text-sm"
              >
                {t("skillNameRequired")}
              </p>
            ) : null}
          </div>
        ) : null}
        {skills.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t("emptySkills")}</p>
        ) : (
          <SortableList
            items={skills}
            onReorder={reorder}
            disabled={disabled || Boolean(editing)}
            dragHandlePosition="custom"
            className="space-y-2"
            renderItem={(skill, sortable) => {
              const isEditing = editing?.id === skill.id;
              return (
                <div
                  className={cn(
                    "border-border flex min-w-0 items-start gap-2 rounded-xl border p-3",
                    isEditing && "border-primary/40 bg-primary/5",
                  )}
                  onKeyDown={(event) => {
                    if (!isEditing) return;
                    if (event.key === "Enter") {
                      event.preventDefault();
                      saveEdit();
                    }
                    if (event.key === "Escape") {
                      event.preventDefault();
                      event.stopPropagation();
                      cancelEdit();
                    }
                  }}
                >
                  {!disabled ? (
                    <Button
                      {...sortable.dragHandleProps}
                      type="button"
                      variant="ghost"
                      className="size-10 shrink-0 touch-none p-0"
                      disabled={Boolean(editing)}
                    >
                      <GripVertical aria-hidden="true" />
                    </Button>
                  ) : null}
                  {isEditing && editing ? (
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="grid gap-3 @lg:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor={`${id}-edit-name`}>{t("skillName")}</Label>
                          <Input
                            id={`${id}-edit-name`}
                            ref={setEditName}
                            value={editing.name}
                            disabled={disabled}
                            onChange={(event) =>
                              setEditing({ ...editing!, name: event.target.value })
                            }
                            aria-invalid={invalidEdit || undefined}
                            aria-describedby={invalidEdit ? `${id}-edit-error` : undefined}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`${id}-edit-level`}>{t("skillLevel")}</Label>
                          <Input
                            id={`${id}-edit-level`}
                            value={editing.level ?? ""}
                            disabled={disabled}
                            onChange={(event) =>
                              setEditing({ ...editing!, level: event.target.value })
                            }
                          />
                        </div>
                      </div>
                      {invalidEdit ? (
                        <p
                          id={`${id}-edit-error`}
                          role="alert"
                          className="text-destructive text-sm"
                        >
                          {t("skillNameRequired")}
                        </p>
                      ) : null}
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={disabled}
                          onClick={cancelEdit}
                        >
                          <X aria-hidden="true" />
                          {tCommon("cancel")}
                        </Button>
                        <Button type="button" disabled={disabled} onClick={saveEdit}>
                          <Check aria-hidden="true" />
                          {t("updateSkill")}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1 self-center">
                        <p className="text-sm font-medium wrap-anywhere">{skill.name}</p>
                        {skill.level ? (
                          <p className="text-muted-foreground text-sm wrap-anywhere">
                            {skill.level}
                          </p>
                        ) : null}
                      </div>
                      {!disabled ? (
                        <div className="flex shrink-0 gap-1">
                          <AppTooltip content={t("editSkill")}>
                            <Button
                              type="button"
                              ref={(element) => registerEditButton(skill.id, element)}
                              variant="ghost"
                              size="icon"
                              aria-label={`${t("editSkill")}: ${skill.name}`}
                              onClick={() => startEdit(skill)}
                            >
                              <Pencil aria-hidden="true" />
                            </Button>
                          </AppTooltip>
                          <AppTooltip content={tTable("delete")}>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`${tTable("delete")}: ${skill.name}`}
                              onClick={() => remove(skill.id)}
                            >
                              <Trash2 aria-hidden="true" />
                            </Button>
                          </AppTooltip>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              );
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
