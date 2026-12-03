"use client";

import { getSyncedNow } from "@/shares/lib/server-time";

import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";

import type { UploadedFile } from "@/shares/components/common/image-upload.types";
import { toSafeHttpUrl, toSafeImageSrc } from "@/shares/lib/safe-url";
import { CURRENCY_CODES, DEFAULT_CURRENCY, type MoneyCurrency } from "@/shares/constants/currency";

import { DEFAULT_AFFILIATE_BADGE_COLORS } from "../../../constants/affiliate-badge-colors";
import { QUICK_ADD_MODE, type QuickAddMode } from "../../../constants/page-constants";
import {
  DEFAULT_AFFILIATE_PLATFORMS,
  getAffiliatePlatformPattern,
  matchAffiliatePlatformByUrl,
} from "../../../constants/affiliate-platforms";
import { useFetchPageMetadata } from "../../../hooks/use-fetch-page-metadata";
import { getAffiliateItemKind, type AffiliateItemKind } from "../../../lib/affiliate-item-display";
import { getAffiliateButtonLabel } from "../../../lib/affiliate-button-label";
import type {
  AffiliateItem,
  AffiliatePlatformConfig,
  PageMetadataResult,
  ProductBadgeEffect,
} from "../../../types/page.types";

/**
 * Làm sạch chuỗi URL đầu vào, loại bỏ ký tự thừa do gõ phím tiếng Việt ở đầu (như 'đhttps://...').
 *
 * @param raw - Chuỗi URL người dùng vừa nhập, có thể kèm khoảng trắng hoặc ký tự thừa.
 * @returns URL đã bỏ khoảng trắng và phần ký tự đứng trước tiền tố HTTP nếu có.
 */
export function cleanIncomingUrl(raw: string): string {
  let cleaned = raw.trim();
  const httpIdx = cleaned.search(/https?:\/\//i);
  if (httpIdx > 0) {
    cleaned = cleaned.slice(httpIdx);
  }
  return cleaned;
}

/**
 * Trích xuất tiêu đề gợi ý từ URL slug (Shopee, Lazada, Tiki) nếu website không trả OpenGraph.
 *
 * @param rawUrl - URL dùng để suy ra tiêu đề từ phần slug khi metadata không có tiêu đề.
 * @returns Tiêu đề suy ra từ slug hoặc chuỗi rỗng khi URL không phân tích được.
 */
function extractSlugTitle(rawUrl: string): string {
  try {
    const trimmed = cleanIncomingUrl(rawUrl);
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      return "";
    }
    const urlObj = new URL(trimmed);
    let path = decodeURIComponent(urlObj.pathname).replace(/^\/+|\/+$/g, "");
    if (!path) return "";

    if (path.includes("-i.")) {
      path = path.split("-i.")[0] ?? "";
    }
    path = path.replace(/-[ip]\d+\.html.*/i, "");
    const last = path.split("/").pop() || "";
    const cleaned = last
      .replace(/\.(html|htm|php|asp|aspx)$/i, "")
      .replace(/[-_]+/g, " ")
      .trim();

    return cleaned;
  } catch {
    return "";
  }
}

/**
 * Hook xử lý nhập URL, gọi API trích xuất metadata và chuyển đổi/chỉnh sửa sản phẩm Affiliate.
 *
 * @param options - Cấu hình callback, sản phẩm đang sửa và trạng thái mở của modal thêm nhanh.
 * @param options.onAdd - - Callback khi xác nhận thêm sản phẩm mới.
 * @param options.onSave - - Callback khi lưu chỉnh sửa sản phẩm đã có.
 * @param options.onClose - - Callback đóng modal.
 * @param options.editingItem - - Dữ liệu sản phẩm đang chỉnh sửa (hoặc null nếu thêm mới).
 * @param options.platforms - - Danh sách nơi bán của trang; mặc định dùng danh sách nền tảng có sẵn.
 * @param options.open - - Dialog đang mở; mặc định true cho caller chỉ dùng hook, mở lại khởi tạo nháp mới.
 * @param options.initialMode - - Chế độ cho mỗi lần mở; mặc định tự nhập theo QUICK_ADD_MODE.MANUAL.
 * @returns Trạng thái loading, các trường biểu mẫu và các handler xử lý.
 */
export function useQuickAddModal({
  onAdd,
  onSave,
  onClose,
  editingItem,
  platforms = DEFAULT_AFFILIATE_PLATFORMS,
  open = true,
  initialMode = QUICK_ADD_MODE.MANUAL,
}: {
  onAdd?: (item: AffiliateItem) => void;
  onSave?: (item: AffiliateItem) => void;
  onClose: () => void;
  editingItem?: AffiliateItem | null;
  platforms?: AffiliatePlatformConfig[];
  open?: boolean;
  initialMode?: QuickAddMode;
}) {
  const t = useTranslations("utilities.customPages.quickAdd");
  const [currentMode, setCurrentMode] = useState<QuickAddMode>(initialMode);
  const [prevOpen, setPrevOpen] = useState(open);

  const [itemKind, setItemKind] = useState<AffiliateItemKind>("product");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [metadata, setMetadata] = useState<PageMetadataResult | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [buttonLabelOverride, setButtonLabel] = useState<string | null>(null);
  const buttonLabelRef = useRef<HTMLInputElement>(null);
  const [openInNewTab, setOpenInNewTab] = useState(true);
  const [isVisible, setIsVisible] = useState(true);
  const [imageUrl, setImageUrl] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState<MoneyCurrency>(DEFAULT_CURRENCY);
  const [originalPrice, setOriginalPrice] = useState("");
  const [showPrice, setShowPrice] = useState(true);
  const [badgeText, setBadgeText] = useState("");
  const [badgeBgColor, setBadgeBgColor] = useState<string>(DEFAULT_AFFILIATE_BADGE_COLORS.bg);
  const [badgeTextColor, setBadgeTextColor] = useState<string>(DEFAULT_AFFILIATE_BADGE_COLORS.text);
  const [badgeEffect, setBadgeEffect] = useState<ProductBadgeEffect | "inherit">("inherit");
  const [categoryId, setCategoryId] = useState("");
  const [platform, setPlatform] = useState<AffiliateItem["platform"]>("custom");
  const suggestedButtonLabel = getAffiliateButtonLabel(itemKind, platform, platforms, t);
  const buttonLabel = buttonLabelOverride ?? suggestedButtonLabel;
  const [imageTab, setImageTab] = useState<"url" | "upload">("url");
  const [uploadedFile, setUploadedFile] = useState<UploadedFile | null>(null);

  const [prevEditingItem, setPrevEditingItem] = useState<AffiliateItem | null>(null);
  const fetchMetadata = useFetchPageMetadata();
  const requestSequence = useRef(0);
  const currentFields = useRef({ url, title, description, imageUrl, price, platform, currency });
  useLayoutEffect(() => {
    currentFields.current = { url, title, description, imageUrl, price, platform, currency };
  }, [url, title, description, imageUrl, price, platform, currency]);

  const currentItem = editingItem ?? null;
  useLayoutEffect(() => {
    requestSequence.current += 1;
    return () => {
      requestSequence.current += 1;
    };
  }, [currentItem, open]);
  const opening = open && !prevOpen;
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setCurrentMode(initialMode);
  }
  // Khởi tạo nháp theo bản ghi mỗi lần mở (đồng bộ state trong render theo chuẩn React).
  // Dialog giữ hook khi đóng: mỗi lần mở lại phải bỏ nháp cũ, kể cả hai lần thêm mới đều có item=null.
  if (currentItem !== prevEditingItem || opening) {
    setPrevEditingItem(currentItem);
    setLoading(false);
    setImageTab("url");
    if (currentItem) {
      setItemKind(getAffiliateItemKind(currentItem));
      setUrl(currentItem.destinationUrl || "");
      setTitle(currentItem.title || "");
      setDescription(currentItem.description || "");
      const savedLabel = currentItem.buttonConfig?.label || "";
      const suggestedLabel = getAffiliateButtonLabel(
        getAffiliateItemKind(currentItem),
        currentItem.platform || "custom",
        platforms,
        t,
      );
      setButtonLabel(savedLabel && savedLabel !== suggestedLabel ? savedLabel : null);
      setOpenInNewTab(currentItem.buttonConfig?.openInNewTab !== false);
      setIsVisible(currentItem.isVisible !== false);
      const existingImg = currentItem.imageUrl || "";
      setImageUrl(existingImg);
      setCurrency(currentItem.priceConfig?.currency ?? DEFAULT_CURRENCY);
      setPrice(
        currentItem.priceConfig?.amount != null ? String(currentItem.priceConfig.amount) : "",
      );
      setOriginalPrice(
        currentItem.priceConfig?.originalAmount != null
          ? String(currentItem.priceConfig.originalAmount)
          : "",
      );
      setShowPrice(
        !["hidden", "view_at_store"].includes(currentItem.priceConfig?.mode) ||
          currentItem.priceConfig?.amount != null,
      );
      setBadgeText(currentItem.badge?.text || "");
      setBadgeBgColor(currentItem.badge?.bgColor || DEFAULT_AFFILIATE_BADGE_COLORS.bg);
      setBadgeTextColor(currentItem.badge?.textColor || DEFAULT_AFFILIATE_BADGE_COLORS.text);
      setBadgeEffect(currentItem.badge?.effect ?? "inherit");
      setCategoryId(currentItem.categoryId || "");
      setPlatform(currentItem.platform || "custom");
      setUploadedFile(
        existingImg ? { id: "current-img", url: existingImg, name: currentItem.title } : null,
      );
      setMetadata({
        title: currentItem.title,
        description: currentItem.description || "",
        imageUrl: existingImg || null,
        platform: currentItem.platform,
        siteName: currentItem.platform,
        price: currentItem.priceConfig?.amount ?? null,
        currency: currentItem.priceConfig?.currency ?? DEFAULT_CURRENCY,
        canonicalUrl: currentItem.destinationUrl,
        destinationUrl: currentItem.destinationUrl,
      });
    } else {
      setItemKind("product");
      setUrl("");
      setTitle("");
      setDescription("");
      setButtonLabel(null);
      setOpenInNewTab(true);
      setIsVisible(true);
      setImageUrl("");
      setPrice("");
      setCurrency(DEFAULT_CURRENCY);
      setOriginalPrice("");
      setShowPrice(true);
      setBadgeText("");
      setBadgeBgColor(DEFAULT_AFFILIATE_BADGE_COLORS.bg);
      setBadgeTextColor(DEFAULT_AFFILIATE_BADGE_COLORS.text);
      setBadgeEffect("inherit");
      setCategoryId("");
      setPlatform("custom");
      setUploadedFile(null);
      setMetadata(null);
    }
  }

  // Cập nhật imageUrl khi người dùng chọn file từ thư viện
  /**
   * Đồng bộ ảnh đã chọn trong thư viện sang URL của bản nháp sản phẩm.
   *
   * @param file - Ảnh trong thư viện đã chọn; null để bỏ ảnh khỏi bản nháp.
   */
  const handleUploadedFileChange = (file: UploadedFile | null) => {
    setUploadedFile(file);
    setImageUrl(file?.url ?? "");
  };

  /**
   * Tải metadata và chỉ điền trường còn trống khi request vẫn thuộc nháp hiện tại.
   */
  const handleFetch = async () => {
    const cleanedUrl = cleanIncomingUrl(url);
    if (!toSafeHttpUrl(cleanedUrl, { allowRelative: false })) {
      toast.error(t("urlRequired"));
      return;
    }
    if (cleanedUrl !== url) {
      setUrl(cleanedUrl);
    }
    setLoading(true);
    const sequence = ++requestSequence.current;
    const before = { ...currentFields.current };
    const fallbackTitle = extractSlugTitle(cleanedUrl);
    const detectedPlatform = matchAffiliatePlatformByUrl(cleanedUrl, platforms);

    try {
      const data = await fetchMetadata.mutateAsync([
        cleanedUrl,
        platforms
          .filter((p) => p.isVisible !== false && p.code && getAffiliatePlatformPattern(p))
          .map((p) => ({ code: p.code, name: p.name, urlPattern: getAffiliatePlatformPattern(p) })),
      ]);
      if (
        sequence !== requestSequence.current ||
        cleanIncomingUrl(currentFields.current.url) !== cleanedUrl
      )
        return;
      setMetadata(data);
      const resolvedTitle = data.title || fallbackTitle;
      if (!before.title && !currentFields.current.title && resolvedTitle) {
        setTitle(resolvedTitle);
      }
      if (!before.description && !currentFields.current.description && data.description) {
        setDescription(data.description);
      }
      if (!before.imageUrl && !currentFields.current.imageUrl && data.imageUrl) {
        setImageUrl(data.imageUrl);
      }
      if (!before.price && !currentFields.current.price && data.price != null) {
        if (
          !data.currency ||
          data.currency === CURRENCY_CODES.VND ||
          data.currency === CURRENCY_CODES.USD
        ) {
          setPrice(String(data.price));
          if (data.currency && before.currency === currentFields.current.currency)
            setCurrency(
              data.currency === CURRENCY_CODES.USD ? CURRENCY_CODES.USD : CURRENCY_CODES.VND,
            );
        } else toast.info(t("unsupportedCurrency"));
      }
      if (
        currentFields.current.platform === before.platform &&
        (!editingItem || before.platform === "custom") &&
        data.platform &&
        data.platform !== "custom" &&
        platforms.some((entry) => entry.code === data.platform && entry.isVisible !== false)
      ) {
        setPlatform(data.platform);
      } else if (
        currentFields.current.platform === before.platform &&
        before.platform === "custom"
      ) {
        setPlatform(detectedPlatform);
      }
      toast.success(t("fetchSuccess"));
    } catch {
      if (
        sequence !== requestSequence.current ||
        cleanIncomingUrl(currentFields.current.url) !== cleanedUrl
      )
        return;
      toast.error(t("fetchError"));
      if (!before.title && !currentFields.current.title && fallbackTitle) {
        setTitle(fallbackTitle);
      }
      if (currentFields.current.platform === before.platform && before.platform === "custom")
        setPlatform(detectedPlatform);
      setMetadata({
        title: fallbackTitle,
        description: "",
        imageUrl: null,
        platform: detectedPlatform,
        siteName: "",
        price: null,
        currency: DEFAULT_CURRENCY,
        canonicalUrl: url,
        destinationUrl: url,
      });
    } finally {
      if (sequence === requestSequence.current) setLoading(false);
    }
  };

  /**
   * Kiểm tra nháp, gọi callback thêm hoặc sửa và đóng modal khi dữ liệu hợp lệ.
   */
  const handleConfirm = () => {
    if (!title.trim()) {
      toast.error(t("titleRequired"));
      return;
    }

    const cleanedUrl = cleanIncomingUrl(url);
    if (!toSafeHttpUrl(cleanedUrl, { allowRelative: false })) {
      toast.error(t("urlRequired"));
      return;
    }
    if (imageUrl.trim() && !toSafeImageSrc(imageUrl)) {
      toast.error(t("invalidImageUrl"));
      return;
    }
    const numPrice =
      itemKind === "product" && showPrice && price.trim() ? Number(price) : undefined;
    const numOriginalPrice =
      itemKind === "product" && showPrice && originalPrice.trim()
        ? Number(originalPrice)
        : undefined;
    if (
      [numPrice, numOriginalPrice].some(
        (value) =>
          value !== undefined &&
          (!Number.isFinite(value) || value < 0 || value > Number.MAX_SAFE_INTEGER),
      )
    ) {
      toast.error(t("invalidPrice"));
      return;
    }
    const priceUnchanged =
      editingItem &&
      currency === (editingItem.priceConfig.currency ?? DEFAULT_CURRENCY) &&
      price === String(editingItem.priceConfig.amount ?? "") &&
      originalPrice === String(editingItem.priceConfig.originalAmount ?? "") &&
      showPrice ===
        (!["hidden", "view_at_store"].includes(editingItem.priceConfig.mode) ||
          editingItem.priceConfig.amount != null);
    const buttonUnchanged =
      editingItem &&
      buttonLabel === (editingItem.buttonConfig.label ?? "") &&
      openInNewTab === (editingItem.buttonConfig.openInNewTab !== false);
    const badgeUnchanged =
      editingItem &&
      badgeText === (editingItem.badge?.text ?? "") &&
      badgeBgColor === (editingItem.badge?.bgColor ?? DEFAULT_AFFILIATE_BADGE_COLORS.bg) &&
      badgeTextColor === (editingItem.badge?.textColor ?? DEFAULT_AFFILIATE_BADGE_COLORS.text) &&
      badgeEffect === (editingItem.badge?.effect ?? "inherit");

    const defaultLabel = suggestedButtonLabel;
    const finalItem: AffiliateItem = {
      ...editingItem,
      id: editingItem?.id ?? "item-" + crypto.randomUUID(),
      displayMode: itemKind === "product" ? "product" : "link",
      ...(editingItem && getAffiliateItemKind(editingItem) === itemKind && !editingItem.linkType
        ? {}
        : { linkType: itemKind === "product" ? undefined : itemKind }),
      title: title.trim(),
      rawTitle: editingItem?.rawTitle ?? metadata?.title ?? title.trim(),
      description: description.trim(),
      categoryId,
      destinationUrl: cleanedUrl || url.trim(),
      platform,
      imageUrl: imageUrl.trim() || undefined,
      priceConfig:
        priceUnchanged && editingItem && getAffiliateItemKind(editingItem) === itemKind
          ? { ...editingItem.priceConfig }
          : itemKind !== "product"
            ? { ...editingItem?.priceConfig, mode: "hidden" }
            : {
                ...editingItem?.priceConfig,
                mode: showPrice && numPrice !== undefined ? "fixed" : "view_at_store",
                amount: numPrice,
                originalAmount: numOriginalPrice,
                currency,
                priceNote: showPrice && numPrice ? t("referencePrice") : defaultLabel,
              },
      buttonConfig:
        buttonUnchanged && (!editingItem || getAffiliateItemKind(editingItem) === itemKind)
          ? { ...editingItem.buttonConfig }
          : {
              ...editingItem?.buttonConfig,
              label: buttonLabel.trim() || defaultLabel,
              openInNewTab,
            },
      badge: badgeUnchanged
        ? editingItem.badge
        : badgeText.trim()
          ? {
              text: badgeText.trim(),
              tone: editingItem?.badge?.tone ?? "hot",
              bgColor: badgeBgColor || undefined,
              textColor: badgeTextColor || undefined,
              effect: badgeEffect === "inherit" ? undefined : badgeEffect,
            }
          : undefined,
      sortOrder: editingItem?.sortOrder ?? getSyncedNow().getTime(),
      isVisible,
    };

    if (editingItem && onSave) {
      onSave(finalItem);
      toast.success(t("editSuccess"));
    } else if (onAdd) {
      onAdd(finalItem);
      toast.success(t("addSuccess"));
    }
    onClose();
  };

  return {
    currentMode,
    setCurrentMode,
    itemKind,
    /**
     * Đổi loại nội dung trong nháp khi lựa chọn khác loại hiện tại.
     *
     * @param kind - Loại nội dung mới: sản phẩm, website hoặc cửa hàng.
     */
    setItemKind: (kind: AffiliateItemKind) => {
      if (kind === itemKind) return;
      setItemKind(kind);
    },
    url,
    setUrl,
    loading,
    metadata,
    title,
    setTitle,
    description,
    setDescription,
    buttonLabel,
    setButtonLabel,
    suggestedButtonLabel,
    buttonLabelRef,
    /**
     * Bỏ nhãn tự nhập để dùng gợi ý và trả focus về ô nhãn nút.
     */
    resetButtonLabel: () => {
      setButtonLabel(null);
      buttonLabelRef.current?.focus();
    },
    openInNewTab,
    setOpenInNewTab,
    isVisible,
    setIsVisible,
    imageUrl,
    setImageUrl,
    price,
    currency,
    setCurrency,
    setPrice,
    originalPrice,
    setOriginalPrice,
    showPrice,
    setShowPrice,
    badgeText,
    setBadgeText,
    badgeBgColor,
    setBadgeBgColor,
    badgeTextColor,
    setBadgeTextColor,
    badgeEffect,
    setBadgeEffect,
    categoryId,
    setCategoryId,
    platform,
    setPlatform,
    imageTab,
    setImageTab,
    uploadedFile,
    handleUploadedFileChange,
    handleFetch,
    handleConfirm,
    isEditing: Boolean(editingItem),
  };
}
