import { describe, expect, it } from "vitest";

import { fromChapter, toChapterInput } from "@/modules/novel/schemas/chapter.schema";
import { fromNovel } from "@/modules/novel/schemas/novel.schema";
import type { ChapterDetail, NovelDetail } from "@/modules/novel/types/novel.types";

describe("giữ dữ liệu đang có khi mở form truyện/chương", () => {
  it("giữ truyện cha, ảnh minh họa và trạng thái nháp của chương khi chỉ sửa tiêu đề", () => {
    const chapter = {
      novelId: "11111111-1111-4111-8111-111111111111",
      chapterNumber: 2,
      title: "Chương nháp",
      slug: "chuong-nhap",
      content: "Nội dung chưa công bố",
      isPublished: false,
      thumbnail: { id: "22222222-2222-4222-8222-222222222222", url: "/qa-cover.png" },
    } as ChapterDetail;
    const values = fromChapter(chapter);
    const payload = toChapterInput({ ...values, title: "Đã đổi tiêu đề" });
    expect(payload.novelId).toBe(chapter.novelId);
    expect(payload.isPublished).toBe(false);
    expect(payload.thumbnailId).toBe(chapter.thumbnail?.id);
    expect(payload.content).toBe(chapter.content);
  });

  it("form truyện không tự bật công khai cho một truyện nháp", () => {
    const novel = {
      title: "Bản nháp",
      status: "ONGOING",
      isPublished: false,
      thumbnail: null,
    } as NovelDetail;
    expect(fromNovel(novel).isPublished).toBe(false);
  });
});
