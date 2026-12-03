"use client";

import { PublicPageAvatar } from "./public-page-avatar";
import { PublicPageFooter } from "./public-page-footer";

import { ArrowUpRight, Briefcase, FolderGit2, GraduationCap } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Link } from "@/i18n/navigation";
import { Badge } from "@/shares/components/ui/badge";
import { Button } from "@/shares/components/ui/button";
import { toSafeHttpUrl, toSafeImageSrc } from "@/shares/lib/safe-url";

import { useResolvedPageTheme } from "../../hooks/use-resolved-page-theme";
import type { BioSkill, PublicPage } from "../../types/page.types";
import { BioLinkIcon, getLinkPlatformIcon } from "./bio-link-icon";
import { BioProfileContacts } from "./bio-profile-contacts";
import { PageBackgroundLayer } from "./page-background-layer";
import { PageShareButton } from "./page-share-button";

/**
 * Hiển thị trang Hồ sơ năng lực (Bio & Portfolio) theo phong cách Bento Grid hiện đại,
 * tối ưu trải nghiệm trực quan, nhận diện mạng xã hội thông minh và hiệu ứng tương tác cao cấp.
 *
 * @param props - Dữ liệu trang công khai.
 * @param props.page - Số trang hoặc bản ghi trang tùy chỉnh đang được xử lý.
 * @returns Giao diện Bio & Portfolio.
 */
export function BioPageRenderer({ page }: { page: PublicPage }) {
  const t = useTranslations("utilities.customPages.bio");
  const config = page.contentConfig as unknown as Record<string, unknown> | undefined;
  const rawProfile = (config?.profile as Record<string, unknown>) ?? {};
  const profile = {
    displayName: String(rawProfile.displayName || rawProfile.display_name || ""),
    headline: String(rawProfile.headline || ""),
    bioText: String(rawProfile.bioText || rawProfile.bio_text || ""),
    avatarUrl: rawProfile.avatarUrl
      ? String(rawProfile.avatarUrl)
      : rawProfile.avatar_url
        ? String(rawProfile.avatar_url)
        : undefined,
    location: rawProfile.location ? String(rawProfile.location) : undefined,
    email: rawProfile.email ? String(rawProfile.email) : undefined,
    website: rawProfile.website ? String(rawProfile.website) : undefined,
  };
  const rawLinks = (config?.links ?? []) as Array<Record<string, unknown>>;
  const links = rawLinks
    .filter((l) => l.isVisible !== false && l.is_visible !== false)
    .map((l) => ({
      id: String(l.id ?? ""),
      url: String(l.url ?? ""),
      title: String(l.title ?? ""),
      description: l.description ? String(l.description) : undefined,
      iconUrl: l.iconUrl ? String(l.iconUrl) : l.icon_url ? String(l.icon_url) : undefined,
      thumbnailUrl: l.thumbnailUrl
        ? String(l.thumbnailUrl)
        : l.thumbnail_url
          ? String(l.thumbnail_url)
          : undefined,
      displayStyle:
        l.displayStyle === "featured" || l.displayStyle === "grid"
          ? (l.displayStyle as "featured" | "grid")
          : l.display_style === "featured" || l.display_style === "grid"
            ? (l.display_style as "featured" | "grid")
            : ("default" as const),
      blockSize:
        l.blockSize === "sm" || l.blockSize === "lg"
          ? (l.blockSize as "sm" | "lg")
          : l.block_size === "sm" || l.block_size === "lg"
            ? (l.block_size as "sm" | "lg")
            : ("md" as const),
      badgeText: l.badgeText
        ? String(l.badgeText)
        : l.badge_text
          ? String(l.badge_text)
          : undefined,
      highlight: Boolean(l.highlight),
      isVisible: true,
    }));
  const rawExperiences = (config?.experiences ?? []) as Array<Record<string, unknown>>;
  const experiences = rawExperiences.map((exp) => ({
    id: String(exp.id ?? ""),
    company: String(exp.company ?? ""),
    role: String(exp.role ?? ""),
    period: String(exp.period ?? ""),
    description: exp.description ? String(exp.description) : undefined,
  }));
  const skills = (config?.skills ?? []) as BioSkill[];
  const rawProjects = (config?.projects ?? []) as Array<Record<string, unknown>>;
  const projects = rawProjects.map((proj) => ({
    id: String(proj.id ?? ""),
    title: String(proj.title ?? ""),
    description: proj.description ? String(proj.description) : undefined,
    url: proj.url ? String(proj.url) : undefined,
    tags: (proj.tags as string[]) ?? [],
  }));
  const {
    pageThemeScope,
    buttonStyle,
    appearance,
    surfaceClass,
    hoverClass,
    entranceClass,
    highlightClass,
    containerWidthClass,
    blockGapClass,
    cardRadiusClass,
    customStyle,
  } = useResolvedPageTheme(page);
  const buttonRadiusClass =
    buttonStyle === "square"
      ? "rounded-none"
      : buttonStyle === "pill"
        ? "rounded-full"
        : cardRadiusClass;

  const coverHeightClass =
    appearance.coverHeight === "sm"
      ? "h-28 @xl:h-40"
      : appearance.coverHeight === "lg"
        ? "h-48 @xl:h-68"
        : "h-36 @xl:h-52";

  const avatarSizeClass =
    appearance.avatarSize === "sm"
      ? "size-20 @xl:size-22"
      : appearance.avatarSize === "lg"
        ? "size-28 @xl:size-32"
        : "size-24 @xl:size-28";

  const avatarShapeClass =
    appearance.avatarShape === "square"
      ? "rounded-xl"
      : appearance.avatarShape === "squircle"
        ? "rounded-3xl"
        : "rounded-full";

  const avatarRingClass =
    appearance.avatarRing === "none"
      ? "ring-0"
      : appearance.avatarRing === "gradient_glow"
        ? "ring-4 ring-primary/50 shadow-[0_0_28px_-4px_var(--primary)]"
        : "ring-4 ring-primary/25 shadow-2xl";

  const displayName = profile.displayName || page.title;

  const safeWebsite = toSafeHttpUrl(profile.website, { allowRelative: false });
  const coverUrl = toSafeImageSrc(
    page.coverUrl ||
      (config?.coverUrl as string) ||
      (config?.cover_url as string) ||
      (rawProfile.coverUrl as string) ||
      (rawProfile.cover_url as string),
  );
  const avatarUrl = toSafeImageSrc(
    page.avatarUrl ||
      profile.avatarUrl ||
      (config?.avatarUrl as string) ||
      (config?.avatar_url as string),
  );
  const contentBlockClass = cn(
    "relative min-w-0 transition-colors",
    surfaceClass,
    cardRadiusClass,
    hoverClass,
    entranceClass,
  );
  const sectionGapClass = {
    compact: "space-y-5",
    normal: "space-y-8",
    relaxed: "space-y-10",
  }[appearance.blockSpacing];
  const gridGapClass = {
    compact: "gap-2.5",
    normal: "gap-3.5",
    relaxed: "gap-5",
  }[appearance.blockSpacing];
  const contacts = (
    <BioProfileContacts
      location={profile.location}
      email={profile.email}
      website={safeWebsite}
      variant={appearance.socialStyle}
      alignStart={appearance.headerLayout === "editorial_left"}
    />
  );

  return (
    <main
      style={customStyle}
      data-page-theme={pageThemeScope}
      className="bg-background text-foreground @container relative flex min-h-full flex-col overflow-x-hidden transition-colors duration-200"
    >
      <PageBackgroundLayer
        appearance={appearance}
        backgroundImageUrl={page.backgroundImageUrl}
        alt={page.title}
      />

      {appearance.showShareButton ? (
        <div className="absolute top-4 right-4 z-30">
          <PageShareButton
            title={displayName}
            url={page.canonicalUrl}
            preview={Boolean(page.preview)}
          />
        </div>
      ) : null}

      {/* 1. Ảnh bìa (Cover Banner) */}
      {coverUrl ? (
        <div className={cn("relative z-10 w-full overflow-hidden", coverHeightClass)}>
          <Image
            src={coverUrl}
            alt={page.title}
            fill
            sizes="100vw"
            priority
            unoptimized
            className="object-cover"
          />
          {appearance.coverFade ? (
            <div className="from-background/80 absolute inset-0 bg-gradient-to-t to-transparent" />
          ) : null}
        </div>
      ) : null}

      <div
        className={cn(
          "relative z-20 mx-auto w-full px-3.5 pt-5 @xl:px-4 @xl:pt-6",
          containerWidthClass,
          sectionGapClass,
        )}
      >
        {/* 2. Profile Header (4 bố cục) */}
        <header
          className={cn(
            "flex flex-col",
            appearance.headerLayout === "editorial_left"
              ? "items-start text-left"
              : "items-center text-center",
            appearance.headerLayout === "hero_card" &&
              cn(
                "p-5 @xl:p-6",
                !coverUrl && appearance.showShareButton && "mt-8",
                surfaceClass,
                cardRadiusClass,
                entranceClass,
                hoverClass,
              ),
            !coverUrl &&
              appearance.showShareButton &&
              appearance.headerLayout === "editorial_left" &&
              "pr-12",
          )}
        >
          {avatarUrl ? (
            <PublicPageAvatar
              className={cn(
                "bg-card relative z-10 mb-4 shrink-0 overflow-visible",
                avatarSizeClass,
                avatarShapeClass,
                avatarRingClass,
                coverUrl && appearance.headerLayout !== "hero_card" && "-mt-16 @xl:-mt-20",
              )}

              src={avatarUrl}
              alt={page.title}
              showBadge={appearance.showVerifiedBadge}
            />
          ) : coverUrl ? null : (
            <div
              className={cn(
                "bg-primary text-primary-foreground relative z-10 mb-4 flex items-center justify-center text-2xl font-black",
                avatarSizeClass,
                avatarShapeClass,
                avatarRingClass,
              )}
            >
              {(displayName || page.title).slice(0, 2).toUpperCase()}
            </div>
          )}

          {appearance.statusPill ? (
            <Badge
              variant="secondary"
              className="bg-primary/15 text-foreground border-primary/25 mb-2 rounded-full border px-3 py-0.5 text-xs font-semibold"
            >
              {appearance.statusPill}
            </Badge>
          ) : null}

          <h1 className="text-2xl font-extrabold tracking-tight @xl:text-3xl">{displayName}</h1>

          {profile.headline ? (
            <div className="bg-primary/10 text-foreground border-primary/20 mt-2 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold shadow-2xs">
              <span>{profile.headline}</span>
            </div>
          ) : null}

          <p
            className={cn(
              "text-muted-foreground mt-2.5 max-w-md text-xs leading-relaxed text-pretty @xl:text-sm",
              appearance.headerLayout === "editorial_left" ? "text-left" : "mx-auto",
            )}
          >
            {profile.bioText || page.description}
          </p>

          {appearance.socialPosition === "top" ? contacts : null}
        </header>

        {/* 3. Danh sách liên kết đa kiểu (Classic, Thumbnail, Featured, Grid 2 cột, Bento, Compact Pills) */}
        {links.length > 0 ? (
          <section
            className={cn(
              appearance.linkLayout === "grid_2col" || appearance.linkLayout === "bento_grid"
                ? cn("grid grid-cols-1 @xl:grid-cols-2", gridGapClass)
                : appearance.linkLayout === "compact_pills"
                  ? cn("flex flex-wrap justify-center", gridGapClass)
                  : cn("flex flex-col", blockGapClass),
            )}
          >
            {links.map((link, idx) => {
              const safeLinkUrl = toSafeHttpUrl(link.url, { allowRelative: false });
              if (!safeLinkUrl) return null;
              const platform = getLinkPlatformIcon(safeLinkUrl, link.title);
              const effectiveLayout =
                link.displayStyle === "featured"
                  ? "featured_hero"
                  : link.displayStyle === "grid"
                    ? "grid_2col"
                    : appearance.linkLayout;
              const safeThumb = toSafeImageSrc(link.thumbnailUrl);
              const spanFull =
                (appearance.linkLayout === "bento_grid" && link.blockSize === "lg") ||
                effectiveLayout === "featured_hero";
              const enterStyle =
                appearance.entranceAnimation !== "none"
                  ? { ["--enter-delay" as string]: `${Math.min(idx * 45, 450)}ms` }
                  : undefined;

              if (effectiveLayout === "compact_pills") {
                return (
                  <Link
                    key={link.id}
                    href={safeLinkUrl as never}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-page-block="link"
                    style={enterStyle}
                    className={cn(
                      "inline-flex h-auto items-center rounded-full px-4 py-2.5 text-sm font-medium",
                      surfaceClass,
                      hoverClass,
                      entranceClass,
                      link.highlight && highlightClass,
                    )}
                  >
                    <BioLinkIcon
                      url={link.url}
                      title={link.title}
                      iconUrl={link.iconUrl}
                      size={18}
                      className="mr-2 size-4 shrink-0 object-contain"
                    />
                    <span>{link.title}</span>
                  </Link>
                );
              }

              if (
                effectiveLayout === "featured_hero" ||
                (effectiveLayout === "thumbnail_card" && safeThumb)
              ) {
                return (
                  <Link
                    key={link.id}
                    data-page-block="link"
                    href={safeLinkUrl as never}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={enterStyle}
                    className={cn(
                      "group relative flex overflow-hidden transition-colors",
                      effectiveLayout === "featured_hero"
                        ? "flex-col"
                        : "flex-row items-center gap-3 p-3",
                      spanFull && "@xl:col-span-2",
                      surfaceClass,
                      cardRadiusClass,
                      hoverClass,
                      entranceClass,
                      link.highlight &&
                        cn("ring-primary/50 border-primary/50 ring-2", highlightClass),
                    )}
                  >
                    {safeThumb ? (
                      <div
                        className={cn(
                          "bg-muted relative shrink-0 overflow-hidden",
                          effectiveLayout === "featured_hero"
                            ? "aspect-[16/9] w-full"
                            : "size-16 rounded-xl @xl:size-20",
                        )}
                      >
                        <Image
                          src={safeThumb}
                          alt={link.title}
                          fill
                          unoptimized
                          className="object-cover transition-transform duration-300"
                        />
                        {link.badgeText ? (
                          <Badge className="bg-primary text-primary-foreground absolute top-2.5 left-2.5 text-xs">
                            {link.badgeText}
                          </Badge>
                        ) : null}
                      </div>
                    ) : null}
                    <div
                      className={cn(
                        "flex min-w-0 flex-1 items-center justify-between gap-3",
                        effectiveLayout === "featured_hero" && "p-4",
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-foreground group-hover:text-foreground line-clamp-2 text-sm font-semibold transition-colors">
                            {link.title}
                          </span>
                          {!safeThumb && link.badgeText ? (
                            <Badge variant="secondary" className="shrink-0 text-xs">
                              {link.badgeText}
                            </Badge>
                          ) : null}
                        </div>
                        {link.description ? (
                          <p className="text-muted-foreground mt-1 line-clamp-2 text-xs leading-relaxed">
                            {link.description}
                          </p>
                        ) : null}
                      </div>
                      <div className="bg-muted/60 group-hover:bg-primary/15 flex size-8 shrink-0 items-center justify-center rounded-full transition-colors">
                        <ArrowUpRight className="text-muted-foreground group-hover:text-foreground size-4" />
                      </div>
                    </div>
                  </Link>
                );
              }

              const isGridCard =
                (effectiveLayout === "grid_2col" || appearance.linkLayout === "bento_grid") &&
                !spanFull;

              return (
                <Link
                  key={link.id}
                  data-page-block="link"
                  href={safeLinkUrl as never}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={enterStyle}
                  className={cn(
                    "group relative flex h-auto w-full font-normal whitespace-normal",
                    isGridCard
                      ? "flex-col items-stretch justify-between gap-2.5 p-3.5 text-left"
                      : cn(
                          "items-center justify-between p-3 @xl:p-3.5",
                          appearance.buttonTextAlign === "center" ? "text-center" : "text-left",
                        ),
                    spanFull && "@xl:col-span-2",
                    surfaceClass,
                    isGridCard ? cardRadiusClass : buttonRadiusClass,
                    hoverClass,
                    entranceClass,
                    link.highlight &&
                      cn("ring-primary/45 border-primary/45 ring-2", highlightClass),
                  )}
                >
                  {isGridCard ? (
                    <>
                      <div className="flex w-full items-center justify-between gap-2">
                        <div
                          className={cn(
                            "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl p-2 transition-transform duration-200",
                            platform.bg,
                          )}
                        >
                          <BioLinkIcon
                            url={link.url}
                            title={link.title}
                            iconUrl={link.iconUrl}
                            size={22}
                            className="size-5.5 object-contain"
                          />
                        </div>
                        <div className="bg-muted/50 group-hover:bg-primary/10 flex size-7 shrink-0 items-center justify-center rounded-full transition-colors">
                          <ArrowUpRight className="text-muted-foreground group-hover:text-foreground size-3.5 transition-transform" />
                        </div>
                      </div>
                      <div className="w-full min-w-0">
                        <div className="text-foreground group-hover:text-foreground line-clamp-2 text-sm leading-snug font-semibold transition-colors">
                          {link.title}
                        </div>
                        {link.description ? (
                          <div className="text-muted-foreground mt-1 line-clamp-2 text-xs leading-relaxed">
                            {link.description}
                          </div>
                        ) : null}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex min-w-0 flex-1 items-center gap-3 pr-2 @xl:gap-3.5">
                        <div
                          className={cn(
                            "flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl p-2 transition-transform duration-200 @xl:size-11 @xl:p-2.5",
                            platform.bg,
                          )}
                        >
                          <BioLinkIcon
                            url={link.url}
                            title={link.title}
                            iconUrl={link.iconUrl}
                            size={24}
                            className="size-6 object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-foreground group-hover:text-foreground line-clamp-2 text-sm leading-snug font-semibold transition-colors">
                            {link.title}
                          </div>
                          {link.description ? (
                            <div className="text-muted-foreground mt-0.5 line-clamp-2 text-xs leading-relaxed">
                              {link.description}
                            </div>
                          ) : null}
                        </div>
                      </div>
                      <div className="bg-muted/50 group-hover:bg-primary/10 flex size-8 shrink-0 items-center justify-center rounded-full transition-colors">
                        <ArrowUpRight className="text-muted-foreground group-hover:text-foreground size-4 transition-transform" />
                      </div>
                    </>
                  )}
                </Link>
              );
            })}
          </section>
        ) : null}

        {/* 4. Kinh nghiệm làm việc (Timeline style) */}
        {experiences.length > 0 ? (
          <section className="space-y-4">
            <div className="border-border/80 flex items-center gap-2 border-b pb-2.5">
              <div className="bg-primary/10 text-primary flex size-6 items-center justify-center rounded-lg">
                <Briefcase className="size-3.5" />
              </div>
              <h2 className="text-foreground text-xs font-bold tracking-wider uppercase">
                {t("experiences")}
              </h2>
            </div>
            <div className={blockGapClass}>
              {experiences.map((exp) => (
                <div
                  key={exp.id}
                  data-page-block="experience"
                  className={cn(contentBlockClass, "p-4")}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-foreground text-sm font-bold">{exp.role}</span>
                    {exp.period ? (
                      <Badge
                        variant="secondary"
                        className="rounded-lg px-2 py-0.5 text-xs font-semibold"
                      >
                        {exp.period}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="text-foreground mt-1 text-xs font-semibold">{exp.company}</div>
                  {exp.description ? (
                    <p className="text-muted-foreground mt-2 text-xs leading-relaxed">
                      {exp.description}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* 5. Kỹ năng chuyên môn (Skill Cloud) */}
        {skills.length > 0 ? (
          <section className="space-y-4">
            <div className="border-border/80 flex items-center gap-2 border-b pb-2.5">
              <div className="bg-primary/10 text-primary flex size-6 items-center justify-center rounded-lg">
                <GraduationCap className="size-3.5" />
              </div>
              <h2 className="text-foreground text-xs font-bold tracking-wider uppercase">
                {t("skills")}
              </h2>
            </div>
            <div className={cn("grid grid-cols-1 @xl:grid-cols-2", gridGapClass)}>
              {skills.map((skill) => (
                <div
                  key={skill.id}
                  data-page-block="skill"
                  className={cn(
                    contentBlockClass,
                    "flex flex-wrap items-center gap-x-2 gap-y-1 p-3 text-sm",
                  )}
                >
                  <span className="bg-primary size-1.5 shrink-0 rounded-full" aria-hidden="true" />
                  <span className="text-foreground min-w-0 flex-1 font-medium wrap-anywhere">
                    {skill.name}
                  </span>
                  {skill.level ? (
                    <span className="text-muted-foreground text-xs wrap-anywhere">
                      {skill.level}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* 6. Dự án tiêu biểu (Bento Cards) */}
        {projects.length > 0 ? (
          <section className="space-y-4">
            <div className="border-border/80 flex items-center gap-2 border-b pb-2.5">
              <div className="bg-primary/10 text-primary flex size-6 items-center justify-center rounded-lg">
                <FolderGit2 className="size-3.5" />
              </div>
              <h2 className="text-foreground text-xs font-bold tracking-wider uppercase">
                {t("projects")}
              </h2>
            </div>
            <div className={blockGapClass}>
              {projects.map((proj) => {
                const safeProjUrl = toSafeHttpUrl(proj.url, { allowRelative: false });
                return (
                  <div
                    key={proj.id}
                    data-page-block="project"
                    className={cn(contentBlockClass, "group p-4")}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-foreground group-hover:text-foreground text-sm font-bold text-balance transition-colors">
                        {proj.title}
                      </h3>
                      {safeProjUrl ? (
                        <Button
                          asChild
                          variant="ghost"
                          size="icon-xs"
                          className="text-primary bg-primary/5 hover:bg-primary/15 size-10 rounded-full"
                        >
                          <Link
                            href={safeProjUrl as never}
                            aria-label={t("openProject", { title: proj.title })}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ArrowUpRight className="size-4" />
                          </Link>
                        </Button>
                      ) : null}
                    </div>
                    {proj.description ? (
                      <p className="text-muted-foreground mt-1.5 text-xs leading-relaxed">
                        {proj.description}
                      </p>
                    ) : null}
                    {proj.tags && proj.tags.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {proj.tags.map((tg) => (
                          <span
                            key={tg}
                            className="bg-muted/70 text-muted-foreground border-border/50 rounded-md border px-2 py-0.5 text-xs font-medium"
                          >
                            {tg}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}
        {appearance.socialPosition === "bottom" ? contacts : null}
      </div>
      <PublicPageFooter variant={appearance.footerStyle} />
    </main>
  );
}
