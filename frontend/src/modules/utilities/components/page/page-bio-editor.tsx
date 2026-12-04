"use client";

import { getSyncedNow } from "@/shares/lib/server-time";

import {
  Briefcase,
  ExternalLink,
  Eye,
  EyeOff,
  FolderGit2,
  Globe,
  Link2,
  Mail,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";

import { Link } from "@/i18n/navigation";
import { AppTooltip } from "@/shares/components/common/app-tooltip";
import { SortableList } from "@/shares/components/common/sortable-list";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shares/components/ui/card";
import { Checkbox } from "@/shares/components/ui/checkbox";
import { Input } from "@/shares/components/ui/input";
import { Label } from "@/shares/components/ui/label";
import { Textarea } from "@/shares/components/ui/textarea";
import { toSafeHttpUrl } from "@/shares/lib/safe-url";

import type { BioContentConfig, BioExperience, BioProject } from "../../types/page.types";
import { PageBioSkillsEditor } from "./page-bio-skills-editor";
import { BioLinkIcon } from "./bio-link-icon";

/**
 * Trình biên tập nội dung trang Hồ sơ năng lực (Bio & Portfolio):
 * Hỗ trợ quản lý thông tin cá nhân, mạng xã hội, mốc kinh nghiệm, kỹ năng và dự án nổi bật.
 *
 * @param props - Cấu hình Bio hiện tại, hàm cập nhật và cờ vô hiệu hóa.
 * @param props.config - Cấu hình của biểu đồ hoặc phần giao diện hiện tại.
 * @param props.onChange - Callback nhận giá trị mới do người dùng chọn hoặc nhập.
 * @param props.disabled - Cờ khóa tương tác của control. Mặc định `false`.
 * @returns Giao diện chỉnh sửa Bio đã được nội địa hóa đa ngôn ngữ (i18n).
 */
export function PageBioEditor({
  config,
  onChange,
  disabled = false,
}: {
  config: BioContentConfig;
  onChange: (updated: BioContentConfig) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("utilities.customPages.pages.bioEditor");

  const id = useId();
  const tTable = useTranslations("common.table");
  const profile = config.profile ?? { displayName: "", headline: "", bioText: "" };
  const experiences = config.experiences ?? [];
  const skills = config.skills ?? [];
  const projects = config.projects ?? [];

  // State thêm mốc kinh nghiệm mới
  const [newExp, setNewExp] = useState<Omit<BioExperience, "id">>({
    company: "",
    role: "",
    period: "",
    description: "",
  });
  const [showAddExp, setShowAddExp] = useState(false);

  // State sửa mốc kinh nghiệm
  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [editingExp, setEditingExp] = useState<BioExperience | null>(null);

  // State thêm dự án mới
  const [newProject, setNewProject] = useState<Omit<BioProject, "id">>({
    title: "",
    description: "",
    url: "",
    tags: [],
  });
  const [newProjectTag, setNewProjectTag] = useState("");
  const [showAddProject, setShowAddProject] = useState(false);

  // State sửa dự án
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<BioProject | null>(null);
  const [editingProjectTag, setEditingProjectTag] = useState("");

  /**
   * Cập nhật thông tin hồ sơ cho trang tùy chỉnh.
   *
   * @param field - Tên hoặc metadata trường đang được xử lý.
   * @param value - Giá trị đang được kiểm tra, chuyển đổi hoặc chọn.
   */
  const updateProfile = (field: keyof typeof profile, value: string) => {
    onChange({
      ...config,
      profile: {
        ...profile,
        [field]: value,
      },
    });
  };

  /**
   * Thêm mục kinh nghiệm vào nội dung hồ sơ.
   */
  const handleAddExperience = () => {
    if (!newExp.company.trim() || !newExp.role.trim()) return;
    const item: BioExperience = {
      ...newExp,
      id: "exp-" + getSyncedNow().getTime(),
    };
    onChange({
      ...config,
      experiences: [item, ...experiences],
    });
    setNewExp({ company: "", role: "", period: "", description: "" });
    setShowAddExp(false);
  };

  /**
   * Xóa mục kinh nghiệm được chọn khỏi nội dung hồ sơ.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   */
  const handleRemoveExperience = (id: string) => {
    onChange({
      ...config,
      experiences: experiences.filter((e) => e.id !== id),
    });
    if (editingExpId === id) {
      setEditingExpId(null);
      setEditingExp(null);
    }
  };

  /**
   * Bắt đầu chỉnh sửa kinh nghiệm cho trang tùy chỉnh.
   *
   * @param exp - Mục kinh nghiệm đang được chỉnh sửa.
   */
  const startEditExperience = (exp: BioExperience) => {
    setEditingExpId(exp.id);
    setEditingExp({ ...exp });
  };

  /**
   * Lưu thay đổi của mục kinh nghiệm đang chỉnh sửa.
   */
  const handleUpdateExperience = () => {
    if (!editingExp || !editingExp.company.trim() || !editingExp.role.trim()) return;
    onChange({
      ...config,
      experiences: experiences.map((e) => (e.id === editingExp.id ? editingExp : e)),
    });
    setEditingExpId(null);
    setEditingExp(null);
  };

  /**
   * Thêm mục dự án vào nội dung hồ sơ.
   */
  const handleAddProject = () => {
    if (!newProject.title.trim()) return;
    const tags = newProjectTag
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const item: BioProject = {
      ...newProject,
      tags,
      id: "proj-" + getSyncedNow().getTime(),
    };
    onChange({
      ...config,
      projects: [item, ...projects],
    });
    setNewProject({ title: "", description: "", url: "", tags: [] });
    setNewProjectTag("");
    setShowAddProject(false);
  };

  /**
   * Xóa mục dự án được chọn khỏi nội dung hồ sơ.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   */
  const handleRemoveProject = (id: string) => {
    onChange({
      ...config,
      projects: projects.filter((p) => p.id !== id),
    });
    if (editingProjectId === id) {
      setEditingProjectId(null);
      setEditingProject(null);
      setEditingProjectTag("");
    }
  };

  /**
   * Bắt đầu chỉnh sửa dự án cho trang tùy chỉnh.
   *
   * @param proj - Mục dự án đang được chỉnh sửa.
   */
  const startEditProject = (proj: BioProject) => {
    setEditingProjectId(proj.id);
    setEditingProject({ ...proj });
    setEditingProjectTag(proj.tags?.join(", ") ?? "");
  };

  /**
   * Lưu thay đổi của mục dự án đang chỉnh sửa.
   */
  const handleUpdateProject = () => {
    if (!editingProject || !editingProject.title.trim()) return;
    const tags = editingProjectTag
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const updated: BioProject = {
      ...editingProject,
      tags,
    };
    onChange({
      ...config,
      projects: projects.map((p) => (p.id === updated.id ? updated : p)),
    });
    setEditingProjectId(null);
    setEditingProject(null);
    setEditingProjectTag("");
  };

  const links = (config.links ?? []) as Array<{
    id: string;
    title: string;
    url: string;
    description?: string;
    iconUrl?: string;
    highlight?: boolean;
    sortOrder: number;
    isVisible: boolean;
  }>;

  // State thêm link mới
  const [newLink, setNewLink] = useState({
    title: "",
    url: "",
    description: "",
    iconUrl: "",
    highlight: false,
  });
  const [showAddLink, setShowAddLink] = useState(false);

  // State sửa link
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editingLink, setEditingLink] = useState<{
    id: string;
    title: string;
    url: string;
    description?: string;
    iconUrl?: string;
    highlight?: boolean;
    sortOrder: number;
    isVisible: boolean;
  } | null>(null);

  /**
   * Thêm liên kết mới vào danh sách nội dung.
   */
  const handleAddLink = () => {
    if (!newLink.title.trim() || !newLink.url.trim()) return;
    const item = {
      id: "link-" + getSyncedNow().getTime(),
      title: newLink.title.trim(),
      url: newLink.url.trim(),
      description: newLink.description.trim() || undefined,
      iconUrl: newLink.iconUrl.trim() || undefined,
      highlight: newLink.highlight,
      sortOrder: links.length + 1,
      isVisible: true,
    };
    onChange({
      ...config,
      links: [...links, item],
    });
    setNewLink({ title: "", url: "", description: "", iconUrl: "", highlight: false });
    setShowAddLink(false);
  };

  /**
   * Xóa liên kết được chọn khỏi danh sách nội dung.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   */
  const handleRemoveLink = (id: string) => {
    onChange({
      ...config,
      links: links.filter((l) => l.id !== id),
    });
    if (editingLinkId === id) {
      setEditingLinkId(null);
      setEditingLink(null);
    }
  };

  /**
   * Bắt đầu chỉnh sửa liên kết cho trang tùy chỉnh.
   *
   * @param l - Thành phần độ sáng L của màu HSL.
   */
  const startEditLink = (l: (typeof links)[number]) => {
    setEditingLinkId(l.id);
    setEditingLink({ ...l });
  };

  /**
   * Lưu thay đổi của liên kết đang chỉnh sửa.
   */
  const handleUpdateLink = () => {
    if (!editingLink || !editingLink.title.trim() || !editingLink.url.trim()) return;
    onChange({
      ...config,
      links: links.map((l) => (l.id === editingLink.id ? editingLink : l)),
    });
    setEditingLinkId(null);
    setEditingLink(null);
  };

  /**
   * Đổi trạng thái hiển thị của liên kết trong nội dung công khai.
   *
   * @param id - Khóa chính bản ghi cần thao tác.
   */
  const handleToggleLinkVisibility = (id: string) => {
    onChange({
      ...config,
      links: links.map((l) => (l.id === id ? { ...l, isVisible: !l.isVisible } : l)),
    });
  };

  /**
   * Lưu thứ tự mới của các mục kinh nghiệm.
   *
   * @param newExperiences - Danh sách mục kinh nghiệm theo thứ tự mới.
   */
  const handleReorderExperiences = (newExperiences: typeof experiences) => {
    onChange({
      ...config,
      experiences: newExperiences,
    });
  };

  /**
   * Lưu thứ tự mới của các mục dự án.
   *
   * @param newProjects - Danh sách dự án theo thứ tự mới.
   */
  const handleReorderProjects = (newProjects: typeof projects) => {
    onChange({
      ...config,
      projects: newProjects,
    });
  };

  /**
   * Lưu thứ tự mới của các liên kết.
   *
   * @param newLinks - Danh sách liên kết theo thứ tự mới.
   */
  const handleReorderLinks = (newLinks: typeof links) => {
    const updated = newLinks.map((item, idx) => ({
      ...item,
      sortOrder: idx,
    }));
    onChange({
      ...config,
      links: updated,
    });
  };

  return (
    <div className="@container space-y-6">
      {/* 1. Thông tin cá nhân & Chức danh */}
      <Card className="border-border bg-card rounded-xl border shadow-2xs">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <User className="text-primary size-4" />
            <span>{t("personalInfoTitle")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 @lg:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-field-1`} className="text-sm font-medium">
                {t("displayName")}
              </Label>
              <Input
                id={`${id}-field-1`}
                placeholder={t("displayNamePlaceholder")}
                value={profile.displayName}
                onChange={(e) => updateProfile("displayName", e.target.value)}
                disabled={disabled}
                className="h-10 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-field-2`} className="text-sm font-medium">
                {t("headline")}
              </Label>
              <Input
                id={`${id}-field-2`}
                placeholder={t("headlinePlaceholder")}
                value={profile.headline ?? ""}
                onChange={(e) => updateProfile("headline", e.target.value)}
                disabled={disabled}
                className="h-10 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${id}-field-3`} className="text-sm font-medium">
              {t("bioText")}
            </Label>
            <Textarea
              id={`${id}-field-3`}
              rows={3}
              placeholder={t("bioTextPlaceholder")}
              value={profile.bioText}
              onChange={(e) => updateProfile("bioText", e.target.value)}
              disabled={disabled}
              className="text-sm"
            />
          </div>

          <div className="grid gap-4 @2xl:grid-cols-3">
            <div className="space-y-1.5">
              <Label
                htmlFor={`${id}-field-4`}
                className="flex items-center gap-1.5 text-sm font-medium"
              >
                <MapPin className="text-muted-foreground size-3" />
                <span>{t("location")}</span>
              </Label>
              <Input
                id={`${id}-field-4`}
                placeholder={t("locationPlaceholder")}
                value={profile.location ?? ""}
                onChange={(e) => updateProfile("location", e.target.value)}
                disabled={disabled}
                className="h-10 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor={`${id}-field-5`}
                className="flex items-center gap-1.5 text-sm font-medium"
              >
                <Mail className="text-muted-foreground size-3" />
                <span>{t("email")}</span>
              </Label>
              <Input
                id={`${id}-field-5`}
                type="email"
                placeholder={t("emailPlaceholder")}
                value={profile.email ?? ""}
                onChange={(e) => updateProfile("email", e.target.value)}
                disabled={disabled}
                className="h-10 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor={`${id}-field-6`}
                className="flex items-center gap-1.5 text-sm font-medium"
              >
                <Globe className="text-muted-foreground size-3" />
                <span>{t("website")}</span>
              </Label>
              <Input
                id={`${id}-field-6`}
                placeholder={t("websitePlaceholder")}
                value={profile.website ?? ""}
                onChange={(e) => updateProfile("website", e.target.value)}
                disabled={disabled}
                className="h-10 text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Kinh nghiệm làm việc (Experience) */}
      <Card className="border-border bg-card rounded-xl border shadow-2xs">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Briefcase className="text-primary size-4" />
            <span>{t("experiencesTitle", { count: experiences.length })}</span>
          </CardTitle>
          {!showAddExp ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAddExp(true)}
              disabled={disabled}
              className="h-10 gap-1.5 text-sm font-medium"
            >
              <Plus className="size-3.5" />
              <span>{t("addExperience")}</span>
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3">
          {showAddExp ? (
            <div className="border-primary/20 bg-primary/5 space-y-3 rounded-xl border p-4">
              <div className="grid gap-3 @2xl:grid-cols-3">
                <div className="space-y-1">
                  <Label
                    htmlFor={`${id}-field-7`}
                    className="flex items-center gap-1 text-sm font-medium"
                  >
                    <span>{t("company")}</span>
                    <span aria-hidden className="text-destructive text-sm leading-none font-medium">
                      *
                    </span>
                  </Label>
                  <Input
                    id={`${id}-field-7`}
                    placeholder={t("companyPlaceholder")}
                    value={newExp.company}
                    onChange={(e) => setNewExp({ ...newExp, company: e.target.value })}
                    className="h-10 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor={`${id}-field-8`}
                    className="flex items-center gap-1 text-sm font-medium"
                  >
                    <span>{t("role")}</span>
                    <span aria-hidden className="text-destructive text-sm leading-none font-medium">
                      *
                    </span>
                  </Label>
                  <Input
                    id={`${id}-field-8`}
                    placeholder={t("rolePlaceholder")}
                    value={newExp.role}
                    onChange={(e) => setNewExp({ ...newExp, role: e.target.value })}
                    className="h-10 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${id}-field-9`} className="text-sm">
                    {t("period")}
                  </Label>
                  <Input
                    id={`${id}-field-9`}
                    placeholder={t("periodPlaceholder")}
                    value={newExp.period}
                    onChange={(e) => setNewExp({ ...newExp, period: e.target.value })}
                    className="h-10 text-sm"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`${id}-field-10`} className="text-sm">
                  {t("expDescription")}
                </Label>
                <Textarea
                  id={`${id}-field-10`}
                  rows={2}
                  placeholder={t("expDescriptionPlaceholder")}
                  value={newExp.description}
                  onChange={(e) => setNewExp({ ...newExp, description: e.target.value })}
                  className="text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddExp(false)}
                  className="h-10 text-sm"
                >
                  {t("cancel")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddExperience}
                  className="h-10 text-sm"
                >
                  {t("saveExperience")}
                </Button>
              </div>
            </div>
          ) : null}

          {experiences.length === 0 && !showAddExp ? (
            <p className="text-muted-foreground py-4 text-center text-sm">
              {t("emptyExperiences")}
            </p>
          ) : (
            <SortableList
              items={experiences}
              onReorder={handleReorderExperiences}
              disabled={disabled}
              dragHandlePosition="left"
              className="divide-border divide-y"
              renderItem={(exp) =>
                editingExpId === exp.id && editingExp ? (
                  <div
                    key={exp.id}
                    className="border-primary/30 bg-primary/5 my-2 space-y-3 rounded-xl border p-4"
                  >
                    <div className="grid gap-3 @2xl:grid-cols-3">
                      <div className="space-y-1">
                        <Label
                          htmlFor={`${id}-field-11`}
                          className="flex items-center gap-1 text-sm font-medium"
                        >
                          <span>{t("company")}</span>
                          <span
                            aria-hidden
                            className="text-destructive text-sm leading-none font-medium"
                          >
                            *
                          </span>
                        </Label>
                        <Input
                          id={`${id}-field-11`}
                          placeholder={t("companyPlaceholder")}
                          value={editingExp.company}
                          onChange={(e) =>
                            setEditingExp({ ...editingExp, company: e.target.value })
                          }
                          className="h-10 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label
                          htmlFor={`${id}-field-12`}
                          className="flex items-center gap-1 text-sm font-medium"
                        >
                          <span>{t("role")}</span>
                          <span
                            aria-hidden
                            className="text-destructive text-sm leading-none font-medium"
                          >
                            *
                          </span>
                        </Label>
                        <Input
                          id={`${id}-field-12`}
                          placeholder={t("rolePlaceholder")}
                          value={editingExp.role}
                          onChange={(e) => setEditingExp({ ...editingExp, role: e.target.value })}
                          className="h-10 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${id}-field-13`} className="text-sm">
                          {t("period")}
                        </Label>
                        <Input
                          id={`${id}-field-13`}
                          placeholder={t("periodPlaceholder")}
                          value={editingExp.period}
                          onChange={(e) => setEditingExp({ ...editingExp, period: e.target.value })}
                          className="h-10 text-sm"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${id}-field-14`} className="text-sm">
                        {t("expDescription")}
                      </Label>
                      <Textarea
                        id={`${id}-field-14`}
                        rows={2}
                        placeholder={t("expDescriptionPlaceholder")}
                        value={editingExp.description ?? ""}
                        onChange={(e) =>
                          setEditingExp({ ...editingExp, description: e.target.value })
                        }
                        className="text-sm"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingExpId(null);
                          setEditingExp(null);
                        }}
                        className="h-10 text-sm"
                      >
                        {t("cancel")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleUpdateExperience}
                        className="h-10 text-sm"
                      >
                        {t("updateExperience")}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div key={exp.id} className="flex min-w-0 flex-wrap items-start gap-2 py-3">
                    <div className="min-w-0 flex-1 basis-28">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-foreground text-sm font-semibold">{exp.role}</span>
                        <span className="text-muted-foreground text-sm">{t("at")}</span>
                        <span className="text-primary text-sm font-medium">{exp.company}</span>
                        {exp.period ? (
                          <Badge variant="secondary" className="px-2 py-0 text-xs">
                            {exp.period}
                          </Badge>
                        ) : null}
                      </div>
                      {exp.description ? (
                        <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">
                          {exp.description}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <AppTooltip content={t("editExperience")}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => startEditExperience(exp)}
                          disabled={disabled}
                          className="size-10 shrink-0"
                        >
                          <Pencil className="size-3" />
                          <span className="sr-only">{t("editExperience")}</span>
                        </Button>
                      </AppTooltip>
                      <AppTooltip content={tTable("delete")}>
                        <Button
                          aria-label={tTable("delete")}
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleRemoveExperience(exp.id)}
                          disabled={disabled}
                          className="text-muted-foreground hover:text-destructive size-10"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </AppTooltip>
                    </div>
                  </div>
                )
              }
            />
          )}
        </CardContent>
      </Card>

      <PageBioSkillsEditor
        skills={skills}
        disabled={disabled}
        onChange={(nextSkills) => onChange({ ...config, skills: nextSkills })}
      />

      {/* 4. Dự án tiêu biểu (Projects) */}
      <Card className="border-border bg-card rounded-xl border shadow-2xs">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <FolderGit2 className="text-primary size-4" />
            <span>{t("projectsTitle", { count: projects.length })}</span>
          </CardTitle>
          {!showAddProject ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAddProject(true)}
              disabled={disabled}
              className="h-10 gap-1.5 text-sm font-medium"
            >
              <Plus className="size-3.5" />
              <span>{t("addProject")}</span>
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3">
          {showAddProject ? (
            <div className="border-primary/20 bg-primary/5 space-y-3 rounded-xl border p-4">
              <div className="grid gap-3 @lg:grid-cols-2">
                <div className="space-y-1">
                  <Label
                    htmlFor={`${id}-field-15`}
                    className="flex items-center gap-1 text-sm font-medium"
                  >
                    <span>{t("projectTitle")}</span>
                    <span aria-hidden className="text-destructive text-sm leading-none font-medium">
                      *
                    </span>
                  </Label>
                  <Input
                    id={`${id}-field-15`}
                    placeholder={t("projectTitlePlaceholder")}
                    value={newProject.title}
                    onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
                    className="h-10 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${id}-field-16`} className="text-sm">
                    {t("projectUrl")}
                  </Label>
                  <Input
                    id={`${id}-field-16`}
                    placeholder={t("projectUrlPlaceholder")}
                    value={newProject.url ?? ""}
                    onChange={(e) => setNewProject({ ...newProject, url: e.target.value })}
                    className="h-10 text-sm"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`${id}-field-17`} className="text-sm">
                  {t("projectDescription")}
                </Label>
                <Textarea
                  id={`${id}-field-17`}
                  rows={2}
                  placeholder={t("projectDescriptionPlaceholder")}
                  value={newProject.description}
                  onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                  className="text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`${id}-field-18`} className="text-sm">
                  {t("projectTags")}
                </Label>
                <Input
                  id={`${id}-field-18`}
                  placeholder={t("projectTagsPlaceholder")}
                  value={newProjectTag}
                  onChange={(e) => setNewProjectTag(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddProject(false)}
                  className="h-10 text-sm"
                >
                  {t("cancel")}
                </Button>
                <Button type="button" size="sm" onClick={handleAddProject} className="h-10 text-sm">
                  {t("saveProject")}
                </Button>
              </div>
            </div>
          ) : null}

          {projects.length === 0 && !showAddProject ? (
            <p className="text-muted-foreground py-4 text-center text-sm">{t("emptyProjects")}</p>
          ) : (
            <SortableList
              items={projects}
              onReorder={handleReorderProjects}
              disabled={disabled}
              dragHandlePosition="left"
              className="divide-border divide-y"
              renderItem={(proj) =>
                editingProjectId === proj.id && editingProject ? (
                  <div
                    key={proj.id}
                    className="border-primary/30 bg-primary/5 my-2 space-y-3 rounded-xl border p-4"
                  >
                    <div className="grid gap-3 @lg:grid-cols-2">
                      <div className="space-y-1">
                        <Label
                          htmlFor={`${id}-field-19`}
                          className="flex items-center gap-1 text-sm font-medium"
                        >
                          <span>{t("projectTitle")}</span>
                          <span
                            aria-hidden
                            className="text-destructive text-sm leading-none font-medium"
                          >
                            *
                          </span>
                        </Label>
                        <Input
                          id={`${id}-field-19`}
                          placeholder={t("projectTitlePlaceholder")}
                          value={editingProject.title}
                          onChange={(e) =>
                            setEditingProject({ ...editingProject, title: e.target.value })
                          }
                          className="h-10 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`${id}-field-20`} className="text-sm">
                          {t("projectUrl")}
                        </Label>
                        <Input
                          id={`${id}-field-20`}
                          placeholder={t("projectUrlPlaceholder")}
                          value={editingProject.url ?? ""}
                          onChange={(e) =>
                            setEditingProject({ ...editingProject, url: e.target.value })
                          }
                          className="h-10 text-sm"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${id}-field-21`} className="text-sm">
                        {t("projectDescription")}
                      </Label>
                      <Textarea
                        id={`${id}-field-21`}
                        rows={2}
                        placeholder={t("projectDescriptionPlaceholder")}
                        value={editingProject.description ?? ""}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            description: e.target.value,
                          })
                        }
                        className="text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${id}-field-22`} className="text-sm">
                        {t("projectTags")}
                      </Label>
                      <Input
                        id={`${id}-field-22`}
                        placeholder={t("projectTagsPlaceholder")}
                        value={editingProjectTag}
                        onChange={(e) => setEditingProjectTag(e.target.value)}
                        className="h-10 text-sm"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingProjectId(null);
                          setEditingProject(null);
                          setEditingProjectTag("");
                        }}
                        className="h-10 text-sm"
                      >
                        {t("cancel")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleUpdateProject}
                        className="h-10 text-sm"
                      >
                        {t("updateProject")}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div key={proj.id} className="flex min-w-0 flex-wrap items-start gap-2 py-3">
                    <div className="min-w-0 flex-1 basis-28">
                      <div className="flex items-center gap-2">
                        <span className="text-foreground text-sm font-semibold">{proj.title}</span>
                        {toSafeHttpUrl(proj.url, { allowRelative: false }) ? (
                          <Button
                            asChild
                            variant="ghost"
                            size="icon-xs"
                            className="text-primary size-10 p-0"
                          >
                            <Link
                              aria-label={t("projectUrl")}
                              href={toSafeHttpUrl(proj.url, { allowRelative: false }) as never}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="size-3" />
                            </Link>
                          </Button>
                        ) : null}
                      </div>
                      {proj.description ? (
                        <p className="text-muted-foreground mt-0.5 line-clamp-2 text-sm">
                          {proj.description}
                        </p>
                      ) : null}
                      {proj.tags && proj.tags.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {proj.tags.map((tg) => (
                            <span
                              key={tg}
                              className="bg-muted text-muted-foreground rounded-md px-1.5 py-0.5 text-xs"
                            >
                              {tg}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <AppTooltip content={t("editProject")}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => startEditProject(proj)}
                          disabled={disabled}
                          className="size-10 shrink-0"
                        >
                          <Pencil className="size-3" />
                          <span className="sr-only">{t("editProject")}</span>
                        </Button>
                      </AppTooltip>
                      <AppTooltip content={tTable("delete")}>
                        <Button
                          aria-label={tTable("delete")}
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleRemoveProject(proj.id)}
                          disabled={disabled}
                          className="text-muted-foreground hover:text-destructive size-10"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </AppTooltip>
                    </div>
                  </div>
                )
              }
            />
          )}
        </CardContent>
      </Card>

      {/* 5. Liên kết nổi bật & Mạng xã hội (Links) */}
      <Card className="border-border bg-card rounded-xl border shadow-2xs">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Link2 className="text-primary size-4" />
            <span>{t("linksTitle", { count: links.length })}</span>
          </CardTitle>
          {!showAddLink ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAddLink(true)}
              disabled={disabled}
              className="h-10 gap-1.5 text-sm font-medium"
            >
              <Plus className="size-3.5" />
              <span>{t("addLink")}</span>
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3">
          {showAddLink ? (
            <div className="border-primary/20 bg-primary/5 space-y-3 rounded-xl border p-4">
              <div className="grid gap-3 @lg:grid-cols-2">
                <div className="space-y-1">
                  <Label
                    htmlFor={`${id}-field-23`}
                    className="flex items-center gap-1 text-sm font-medium"
                  >
                    <span>{t("linkTitle")}</span>
                    <span aria-hidden className="text-destructive text-sm leading-none font-medium">
                      *
                    </span>
                  </Label>
                  <Input
                    id={`${id}-field-23`}
                    placeholder={t("linkTitlePlaceholder")}
                    value={newLink.title}
                    onChange={(e) => setNewLink({ ...newLink, title: e.target.value })}
                    className="h-10 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor={`${id}-field-24`}
                    className="flex items-center gap-1 text-sm font-medium"
                  >
                    <span>{t("linkUrl")}</span>
                    <span aria-hidden className="text-destructive text-sm leading-none font-medium">
                      *
                    </span>
                  </Label>
                  <Input
                    id={`${id}-field-24`}
                    placeholder={t("linkUrlPlaceholder")}
                    value={newLink.url}
                    onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
                    className="h-10 text-sm"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`${id}-field-25`} className="text-sm">
                  {t("linkDescription")}
                </Label>
                <Input
                  id={`${id}-field-25`}
                  placeholder={t("linkDescriptionPlaceholder")}
                  value={newLink.description}
                  onChange={(e) => setNewLink({ ...newLink, description: e.target.value })}
                  className="h-10 text-sm"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor={`${id}-new-link-icon`} className="text-sm">
                    {t("linkIcon")}
                  </Label>
                  <span className="text-muted-foreground text-xs">{t("autoIconHint")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="border-border bg-card flex size-8 shrink-0 items-center justify-center rounded-lg border p-1 shadow-2xs">
                    <BioLinkIcon
                      url={newLink.url}
                      title={newLink.title}
                      iconUrl={newLink.iconUrl}
                      size={20}
                      className="size-5"
                    />
                  </div>
                  <Input
                    id={`${id}-new-link-icon`}
                    placeholder={t("linkIconPlaceholder")}
                    value={newLink.iconUrl}
                    onChange={(e) => setNewLink({ ...newLink, iconUrl: e.target.value })}
                    className="h-10 flex-1 text-sm"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="bio-add-link-highlight"
                    checked={newLink.highlight}
                    onCheckedChange={(checked) =>
                      setNewLink({ ...newLink, highlight: Boolean(checked) })
                    }
                  />
                  <Label
                    htmlFor="bio-add-link-highlight"
                    className="flex cursor-pointer items-center gap-1 text-sm font-medium"
                  >
                    <Sparkles className="size-3 text-amber-500" />
                    <span>{t("linkHighlight")}</span>
                  </Label>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAddLink(false)}
                    className="h-10 text-sm"
                  >
                    {t("cancel")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddLink}
                    disabled={!newLink.title.trim() || !newLink.url.trim()}
                    className="h-10 text-sm"
                  >
                    {t("saveLink")}
                  </Button>
                </div>
              </div>
            </div>
          ) : null}

          {links.length === 0 && !showAddLink ? (
            <p className="text-muted-foreground py-4 text-center text-sm">{t("emptyLinks")}</p>
          ) : (
            <SortableList
              items={links}
              onReorder={handleReorderLinks}
              disabled={disabled}
              dragHandlePosition="left"
              className="divide-border divide-y"
              renderItem={(link) =>
                editingLinkId === link.id && editingLink ? (
                  <div
                    key={link.id}
                    className="border-primary/30 bg-primary/5 my-2 space-y-3 rounded-xl border p-4"
                  >
                    <div className="grid gap-3 @lg:grid-cols-2">
                      <div className="space-y-1">
                        <Label
                          htmlFor={`${id}-field-26`}
                          className="flex items-center gap-1 text-sm font-medium"
                        >
                          <span>{t("linkTitle")}</span>
                          <span
                            aria-hidden
                            className="text-destructive text-sm leading-none font-medium"
                          >
                            *
                          </span>
                        </Label>
                        <Input
                          id={`${id}-field-26`}
                          placeholder={t("linkTitlePlaceholder")}
                          value={editingLink.title}
                          onChange={(e) =>
                            setEditingLink({ ...editingLink, title: e.target.value })
                          }
                          className="h-10 text-sm"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label
                          htmlFor={`${id}-field-27`}
                          className="flex items-center gap-1 text-sm font-medium"
                        >
                          <span>{t("linkUrl")}</span>
                          <span
                            aria-hidden
                            className="text-destructive text-sm leading-none font-medium"
                          >
                            *
                          </span>
                        </Label>
                        <Input
                          id={`${id}-field-27`}
                          placeholder={t("linkUrlPlaceholder")}
                          value={editingLink.url}
                          onChange={(e) => setEditingLink({ ...editingLink, url: e.target.value })}
                          className="h-10 text-sm"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`${id}-field-28`} className="text-sm">
                        {t("linkDescription")}
                      </Label>
                      <Input
                        id={`${id}-field-28`}
                        placeholder={t("linkDescriptionPlaceholder")}
                        value={editingLink.description ?? ""}
                        onChange={(e) =>
                          setEditingLink({ ...editingLink, description: e.target.value })
                        }
                        className="h-10 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <Label htmlFor={`${id}-edit-link-icon`} className="text-sm">
                          {t("linkIcon")}
                        </Label>
                        <span className="text-muted-foreground text-xs">{t("autoIconHint")}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="border-border bg-card flex size-8 shrink-0 items-center justify-center rounded-lg border p-1 shadow-2xs">
                          <BioLinkIcon
                            url={editingLink.url}
                            title={editingLink.title}
                            iconUrl={editingLink.iconUrl}
                            size={20}
                            className="size-5"
                          />
                        </div>
                        <Input
                          id={`${id}-edit-link-icon`}
                          placeholder={t("linkIconPlaceholder")}
                          value={editingLink.iconUrl ?? ""}
                          onChange={(e) =>
                            setEditingLink({ ...editingLink, iconUrl: e.target.value })
                          }
                          className="h-10 flex-1 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id={`bio-edit-link-highlight-${editingLink.id}`}
                          checked={Boolean(editingLink.highlight)}
                          onCheckedChange={(checked) =>
                            setEditingLink({ ...editingLink, highlight: Boolean(checked) })
                          }
                        />
                        <Label
                          htmlFor={`bio-edit-link-highlight-${editingLink.id}`}
                          className="flex cursor-pointer items-center gap-1 text-sm font-medium"
                        >
                          <Sparkles className="size-3 text-amber-500" />
                          <span>{t("linkHighlight")}</span>
                        </Label>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingLinkId(null);
                            setEditingLink(null);
                          }}
                          className="h-10 text-sm"
                        >
                          {t("cancel")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleUpdateLink}
                          disabled={!editingLink.title.trim() || !editingLink.url.trim()}
                          className="h-10 text-sm"
                        >
                          {t("updateLink")}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div key={link.id} className="flex min-w-0 flex-wrap items-start gap-2 py-3">
                    <div className="flex min-w-0 items-start gap-3 pr-4">
                      <div className="border-border bg-muted/40 mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border p-1 shadow-2xs">
                        <BioLinkIcon
                          url={link.url}
                          title={link.title}
                          iconUrl={link.iconUrl}
                          size={20}
                          className="size-5"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-foreground text-sm font-semibold">
                            {link.title}
                          </span>
                          {link.highlight ? (
                            <Badge
                              variant="outline"
                              className="gap-1 border-amber-500/40 bg-amber-500/10 px-1.5 py-0 text-xs text-amber-600 dark:text-amber-400"
                            >
                              <Sparkles className="size-2.5" />
                              <span>{t("highlightBadge")}</span>
                            </Badge>
                          ) : null}
                          {toSafeHttpUrl(link.url, { allowRelative: false }) ? (
                            <Button
                              asChild
                              variant="ghost"
                              size="icon-xs"
                              className="text-primary size-10 p-0"
                            >
                              <Link
                                aria-label={t("linkUrl")}
                                href={toSafeHttpUrl(link.url, { allowRelative: false }) as never}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink className="size-3" />
                              </Link>
                            </Button>
                          ) : null}
                        </div>
                        {link.description ? (
                          <p className="text-muted-foreground mt-0.5 line-clamp-1 text-sm">
                            {link.description}
                          </p>
                        ) : null}
                        <p className="text-muted-foreground/80 mt-0.5 truncate font-mono text-xs">
                          {link.url}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <AppTooltip content={link.isVisible ? t("visible") : t("hidden")}>
                        <span className="inline-flex">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={link.isVisible ? t("visible") : t("hidden")}
                            onClick={() => handleToggleLinkVisibility(link.id)}
                            disabled={disabled}
                            className="text-muted-foreground hover:text-foreground size-10"
                          >
                            {link.isVisible ? (
                              <Eye className="size-3.5" />
                            ) : (
                              <EyeOff className="text-muted-foreground/50 size-3.5" />
                            )}
                          </Button>
                        </span>
                      </AppTooltip>
                      <AppTooltip content={t("editLink")}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => startEditLink(link)}
                          disabled={disabled}
                          className="size-10 shrink-0"
                        >
                          <Pencil className="size-3" />
                          <span className="sr-only">{t("editLink")}</span>
                        </Button>
                      </AppTooltip>
                      <AppTooltip content={tTable("delete")}>
                        <Button
                          aria-label={tTable("delete")}
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleRemoveLink(link.id)}
                          disabled={disabled}
                          className="text-muted-foreground hover:text-destructive size-10"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </AppTooltip>
                    </div>
                  </div>
                )
              }
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
