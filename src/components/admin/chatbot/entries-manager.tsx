"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type Entry = {
  id: string;
  intentKey: string;
  canonicalQuestion: string;
  alternatives: string[];
  keywords: string[];
  answer: string;
  category: string;
  relatedProductIds: string[];
  priority: number;
  isActive: boolean;
};

type Draft = Omit<
  Entry,
  "id" | "alternatives" | "keywords" | "relatedProductIds"
> & {
  id?: string;
  alternatives: string;
  keywords: string;
  relatedProductIds: string;
};

const emptyDraft: Draft = {
  intentKey: "",
  canonicalQuestion: "",
  alternatives: "",
  keywords: "",
  answer: "",
  category: "general",
  relatedProductIds: "",
  priority: 0,
  isActive: true,
};

const toPayload = (draft: Draft) => ({
  intentKey: draft.intentKey,
  canonicalQuestion: draft.canonicalQuestion,
  alternatives: draft.alternatives
    .split("\n")
    .map((value) => value.trim())
    .filter(Boolean),
  keywords: draft.keywords
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean),
  answer: draft.answer,
  category: draft.category,
  relatedProductIds: draft.relatedProductIds
    .split(/[\n,]/)
    .map((value) => value.trim())
    .filter(Boolean),
  priority: Number(draft.priority),
  isActive: draft.isActive,
});

const toDraft = (entry: Entry): Draft => ({
  ...entry,
  alternatives: entry.alternatives.join("\n"),
  keywords: entry.keywords.join(", "),
  relatedProductIds: entry.relatedProductIds.join("\n"),
});

export function ChatbotEntriesManager({ entries }: { entries: Entry[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [activeState, setActiveState] = useState("ALL");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [testQuestion, setTestQuestion] = useState("");
  const [testResult, setTestResult] = useState("");

  const categories = useMemo(
    () => [...new Set(entries.map((entry) => entry.category))].sort(),
    [entries],
  );
  const visibleEntries = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase("vi");
    return entries.filter(
      (entry) =>
        (category === "ALL" || entry.category === category) &&
        (activeState === "ALL" ||
          (activeState === "ACTIVE" ? entry.isActive : !entry.isActive)) &&
        (!needle ||
          `${entry.intentKey} ${entry.canonicalQuestion} ${entry.answer}`
            .toLocaleLowerCase("vi")
            .includes(needle)),
    );
  }, [activeState, category, entries, search]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft || saving) return;
    setSaving(true);
    setMessage("");
    const response = await fetch(
      draft.id
        ? `/api/admin/chatbot/entries/${draft.id}`
        : "/api/admin/chatbot/entries",
      {
        method: draft.id ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toPayload(draft)),
      },
    );
    const body = await response.json();
    setSaving(false);
    if (!response.ok) {
      setMessage(body.error?.message ?? "Không thể lưu nội dung.");
      return;
    }
    setMessage(draft.id ? "Đã cập nhật nội dung." : "Đã tạo nội dung.");
    setDraft(undefined);
    router.refresh();
  }

  async function updateActive(entry: Entry) {
    setMessage("");
    const response = await fetch(`/api/admin/chatbot/entries/${entry.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...entry, isActive: !entry.isActive }),
    });
    const body = await response.json();
    setMessage(
      response.ok
        ? entry.isActive
          ? "Đã tạm ẩn nội dung."
          : "Đã kích hoạt nội dung."
        : (body.error?.message ?? "Không thể cập nhật."),
    );
    if (response.ok) router.refresh();
  }

  async function remove(entry: Entry) {
    if (!window.confirm(`Xóa nội dung “${entry.intentKey}”?`)) return;
    const response = await fetch(`/api/admin/chatbot/entries/${entry.id}`, {
      method: "DELETE",
    });
    const body = await response.json();
    setMessage(
      response.ok
        ? body.data.deactivated
          ? "Nội dung đã có lịch sử sử dụng nên được tạm ẩn."
          : "Đã xóa nội dung."
        : (body.error?.message ?? "Không thể xóa nội dung."),
    );
    if (response.ok) router.refresh();
  }

  async function testMatcher(event: FormEvent) {
    event.preventDefault();
    const question = testQuestion.trim();
    if (!question) return;
    setTestResult("Đang thử…");
    const response = await fetch("/api/chatbot/query", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question, sessionId: crypto.randomUUID() }),
    });
    const body = await response.json();
    setTestResult(
      response.ok
        ? `${body.data.result}: ${body.data.answer}`
        : (body.error?.message ?? "Không thể thử matcher."),
    );
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-pink-100 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold">Nội dung đã duyệt</h2>
          <button
            className="button-primary rounded-full"
            type="button"
            onClick={() => setDraft({ ...emptyDraft })}
          >
            Thêm nội dung
          </button>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <input
            aria-label="Tìm nội dung chatbot"
            className="form-input"
            placeholder="Tìm intent, câu hỏi hoặc câu trả lời"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            aria-label="Lọc danh mục chatbot"
            className="form-input"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="ALL">Tất cả danh mục</option>
            {categories.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <select
            aria-label="Lọc trạng thái chatbot"
            className="form-input"
            value={activeState}
            onChange={(event) => setActiveState(event.target.value)}
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="INACTIVE">Đã ẩn</option>
          </select>
        </div>
        <p className="mt-3 text-sm text-stone-600" role="status">
          {message || `${visibleEntries.length} nội dung`}
        </p>
      </section>

      {draft && (
        <form
          className="space-y-4 rounded-2xl border border-pink-200 bg-white p-5"
          onSubmit={save}
        >
          <h2 className="font-bold">
            {draft.id ? "Sửa nội dung" : "Thêm nội dung"}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm font-bold">
              Intent key
              <input
                className="form-input"
                required
                value={draft.intentKey}
                onChange={(event) =>
                  setDraft({ ...draft, intentKey: event.target.value })
                }
              />
            </label>
            <label className="space-y-1 text-sm font-bold">
              Danh mục
              <input
                className="form-input"
                required
                value={draft.category}
                onChange={(event) =>
                  setDraft({ ...draft, category: event.target.value })
                }
              />
            </label>
          </div>
          <label className="space-y-1 text-sm font-bold">
            Câu hỏi chuẩn
            <input
              className="form-input"
              required
              value={draft.canonicalQuestion}
              onChange={(event) =>
                setDraft({ ...draft, canonicalQuestion: event.target.value })
              }
            />
          </label>
          <label className="space-y-1 text-sm font-bold">
            Câu hỏi thay thế (mỗi dòng một câu)
            <textarea
              className="form-input min-h-24"
              value={draft.alternatives}
              onChange={(event) =>
                setDraft({ ...draft, alternatives: event.target.value })
              }
            />
          </label>
          <label className="space-y-1 text-sm font-bold">
            Từ khóa (phân cách bằng dấu phẩy)
            <input
              className="form-input"
              value={draft.keywords}
              onChange={(event) =>
                setDraft({ ...draft, keywords: event.target.value })
              }
            />
          </label>
          <label className="space-y-1 text-sm font-bold">
            Câu trả lời đã duyệt
            <textarea
              className="form-input min-h-32"
              required
              value={draft.answer}
              onChange={(event) =>
                setDraft({ ...draft, answer: event.target.value })
              }
            />
          </label>
          <label className="space-y-1 text-sm font-bold">
            ID sản phẩm liên quan (mỗi dòng một UUID)
            <textarea
              className="form-input min-h-20"
              value={draft.relatedProductIds}
              onChange={(event) =>
                setDraft({ ...draft, relatedProductIds: event.target.value })
              }
            />
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <label className="space-y-1 text-sm font-bold">
              Độ ưu tiên
              <input
                className="form-input w-28"
                type="number"
                min={0}
                max={100}
                value={draft.priority}
                onChange={(event) =>
                  setDraft({ ...draft, priority: Number(event.target.value) })
                }
              />
            </label>
            <label className="flex items-center gap-2 text-sm font-bold">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(event) =>
                  setDraft({ ...draft, isActive: event.target.checked })
                }
              />
              Đang hoạt động
            </label>
          </div>
          <div className="flex gap-3">
            <button className="button-primary rounded-full" disabled={saving}>
              {saving ? "Đang lưu…" : "Lưu nội dung"}
            </button>
            <button
              className="button-secondary rounded-full"
              type="button"
              onClick={() => setDraft(undefined)}
            >
              Hủy
            </button>
          </div>
        </form>
      )}

      <section className="rounded-2xl border border-pink-100 bg-white p-5">
        <h2 className="font-bold">Thử matcher</h2>
        <form
          className="mt-3 flex flex-col gap-3 md:flex-row"
          onSubmit={testMatcher}
        >
          <input
            className="form-input flex-1"
            maxLength={500}
            placeholder="Nhập câu hỏi thực tế"
            value={testQuestion}
            onChange={(event) => setTestQuestion(event.target.value)}
          />
          <button className="button-secondary rounded-full">Thử</button>
        </form>
        <p className="mt-3 text-sm text-stone-600" role="status">
          {testResult}
        </p>
      </section>

      <div className="space-y-3">
        {visibleEntries.length === 0 && (
          <p className="rounded-2xl bg-white p-5 text-stone-600">
            Không có nội dung phù hợp bộ lọc.
          </p>
        )}
        {visibleEntries.map((entry) => (
          <article
            key={entry.id}
            className="rounded-2xl border border-pink-100 bg-white p-5"
          >
            <div className="flex flex-wrap justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase text-[var(--pink-dark)]">
                  {entry.category} · {entry.intentKey}
                </p>
                <h3 className="mt-1 font-bold">{entry.canonicalQuestion}</h3>
              </div>
              <span>{entry.isActive ? "Đang dùng" : "Đã ẩn"}</span>
            </div>
            <p className="mt-3 text-sm text-stone-600">{entry.answer}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                className="button-secondary rounded-full"
                type="button"
                onClick={() => setDraft(toDraft(entry))}
              >
                Sửa
              </button>
              <button
                className="button-secondary rounded-full"
                type="button"
                onClick={() => void updateActive(entry)}
              >
                {entry.isActive ? "Tạm ẩn" : "Kích hoạt"}
              </button>
              <button
                className="rounded-full px-4 py-2 text-sm font-bold text-red-700"
                type="button"
                onClick={() => void remove(entry)}
              >
                Xóa
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
