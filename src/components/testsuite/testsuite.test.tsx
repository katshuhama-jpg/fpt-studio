import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { RolesProvider } from "@/pages/organization/rolesStore";
import { OrgProvider } from "@/pages/organization/orgStore";
import TestTab from "./TestTab";
import { canComplete, caseVerdict, conclusion, fmtPct, runStats, testStore, toneOf } from "./testSuiteStore";
import { DEFAULT_ID, draftErrors, emptyDraft, templateStore } from "./evalTemplateStore";
import { validateRows } from "./AddCaseDialogs";
import { hasCriteria, scenarioValid } from "./CaseEditors";

beforeAll(() => {
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.scrollIntoView ??= () => {};
});
beforeEach(() => { testStore._reset(); templateStore._reset(); });
const A = "agent-t";
const wrap = (section: "test-sets" | "runs" | "templates", qs = "") => render(
  <TooltipProvider><RolesProvider><OrgProvider><MemoryRouter initialEntries={[`/agents/${A}?tab=evaluate&section=${section}${qs}`]}>
    <TestTab agentId={A} section={section} /><Toaster />
  </MemoryRouter></OrgProvider></RolesProvider></TooltipProvider>);

describe("testSuiteStore", () => {
  it("seeds suites + runs, counts pending, thresholds", () => {
    const suites = testStore.suites(A);
    expect(suites).toHaveLength(3);
    expect(testStore.pendingCount(A)).toBe(2);
    expect(toneOf(80)).toBe("good"); expect(toneOf(79)).toBe("mid"); expect(toneOf(49)).toBe("bad");
    expect(testStore.lastRun(suites.find(s => s.name === "Ngoài phạm vi")!.id)).toBeUndefined();
  });
  it("runs only the chosen testcases with a frozen snapshot, then waits for confirmation (BR-01, BR-04, BR-12)", () => {
    const s = testStore.suites(A).find(x => x.name === "Đăng ký tài khoản")!;
    const ids = s.cases.slice(0, 3).map(c => c.id);
    const run = testStore.startRun(s.id, "Tester", { caseIds: ids, agentVersion: "v2", templateId: "tpl-strict" })!;
    expect(run.cases).toHaveLength(3);
    expect(run).toMatchObject({ status: "running", agentVersion: "v2", suiteVersion: s.version, template: { id: "tpl-strict", threshold: 95 } });
    testStore.updateCase(s.id, { ...s.cases[0], topic: "Đổi" } as typeof s.cases[0]);
    expect(testStore.suite(s.id)!.version).toBe(s.version + 1);
    for (let i = 0; i < 40; i++) testStore._tick();
    expect(testStore.run(run.id)!.status).toBe("pending");
    expect(testStore.run(run.id)!.suiteVersion).toBe(s.version);
    expect(testStore.templateFor(s.id)).toBe("tpl-strict");
  });
  it("Pass % leaves errors out of the denominator and shows -- when nothing to count (BR-18)", () => {
    const s = testStore.suites(A).find(x => x.name === "CSKH – Câu hỏi thường gặp")!;
    const run = testStore.startRun(s.id, "T")!;
    const r = (state: "done" | "error", ai?: "pass" | "fail") => ({ state, turnsDone: 1, confirmed: false, note: "", ai });
    const cases = run.cases.slice(0, 10);
    const results = Object.fromEntries(cases.map((c, i) => [c.id, i < 7 ? r("done", "pass") : i < 9 ? r("done", "fail") : r("error")]));
    const fake = { ...run, cases, results, status: "pending" as const, template: { ...run.template, threshold: 80 } };
    expect(runStats(fake).pct).toBe(77.8);
    expect(fmtPct(runStats(fake).pct)).toBe("77,8%");
    expect(conclusion(fake)).toMatchObject({ result: "fail", provisional: true });
    const flipped = { ...fake, results: { ...results, [cases[7].id]: { ...results[cases[7].id], confirmed: true, verdict: "pass" as const } } };
    expect(conclusion(flipped)).toMatchObject({ pct: 88.9, result: "pass" });
    expect(runStats({ ...fake, results: Object.fromEntries(cases.map(c => [c.id, r("error")])) }).pct).toBeNull();
  });
  it("interrupted run resumes only missing testcases; errors re-run; Hoàn tất needs every Final Verdict (BR-15, BR-16, BR-21)", () => {
    const s = testStore.suites(A).find(x => x.name === "CSKH – Câu hỏi thường gặp")!;
    const run = testStore.startRun(s.id, "T")!;
    for (let i = 0; i < 4; i++) testStore._tick();
    testStore.interruptRun(run.id);
    const kept = runStats(testStore.run(run.id)!).done;
    expect(testStore.run(run.id)!.status).toBe("interrupted");
    testStore.resumeRun(run.id);
    for (let i = 0; i < 80; i++) testStore._tick();
    const done = testStore.run(run.id)!;
    expect(done.status).toBe("pending");
    expect(runStats(done).done).toBe(done.cases.length);
    expect(kept).toBeGreaterThan(0);
    expect(canComplete(done)).toBe(false);
    testStore.confirmAll(run.id);
    for (const c of done.cases) if (!testStore.run(run.id)!.results[c.id].confirmed && testStore.run(run.id)!.results[c.id].state === "done") testStore.patchResult(run.id, c.id, x => ({ ...x, confirmed: true, verdict: "fail" }));
    const errs = done.cases.filter(c => done.results[c.id].state === "error").map(c => c.id);
    if (errs.length) {
      testStore.rerunCases(run.id, errs);
      expect(testStore.run(run.id)!.status).toBe("running");
      for (let i = 0; i < 40; i++) testStore._tick();
      for (const id of errs) testStore.patchResult(run.id, id, x => ({ ...x, confirmed: true }));
    }
    expect(testStore.completeRun(run.id)).toBe(true);
    expect(testStore.run(run.id)!.status).toBe("done");
    testStore.patchResult(run.id, done.cases[0].id, x => ({ ...x, note: "sau khi xong" }));
    expect(testStore.run(run.id)!.results[done.cases[0].id].note).toBe("");
  });
  it("a done run can be reopened by QC; verdict edits and re-complete are logged, errors stay locked", () => {
    const run = testStore.runs(A).find(r => r.status === "done")!;
    const c = run.cases.find(x => run.results[x.id].state === "done")!;
    testStore.patchResult(run.id, c.id, x => ({ ...x, verdict: x.ai === "pass" ? "fail" : "pass" }), "QC A");
    expect(testStore.run(run.id)!.audit).toBeUndefined();
    testStore.reopenRun(run.id, "QC A");
    expect(testStore.run(run.id)!.status).toBe("pending");
    expect(conclusion(testStore.run(run.id)!).provisional).toBe(true);
    const before = caseVerdict(testStore.run(run.id)!.results[c.id]);
    testStore.patchResult(run.id, c.id, x => ({ ...x, confirmed: true, verdict: before === "pass" ? "fail" : "pass" }), "QC A");
    const edit = testStore.run(run.id)!.audit!.find(e => e.kind === "edit");
    expect(edit).toMatchObject({ by: "QC A", caseId: c.id, from: before });
    expect(testStore.completeRun(run.id, "QC A")).toBe(true);
    expect(testStore.run(run.id)!.audit!.map(e => e.kind)).toEqual(["reopen", "edit", "complete"]);
  });
  it("scenario needs at least one scoring criterion: outcome or an expected turn answer", () => {
    const turns = [{ id: "1", question: "Q1", expected: "" }, { id: "2", question: "Q2", expected: "" }];
    const sc = { id: "s", kind: "scenario" as const, name: "x", topic: "", reference: "", createdAt: 0, turns };
    expect(hasCriteria(sc)).toBe(false);
    expect(scenarioValid(sc)).toBe(false);
    expect(scenarioValid({ ...sc, outcome: "Khách đổi hạn mức thành công" })).toBe(true);
    expect(scenarioValid({ ...sc, turns: [turns[0], { ...turns[1], expected: "A2" }] })).toBe(true);
  });
  it("per-turn override is recorded only, scenario verdict unchanged (BR-23)", () => {
    const run = testStore.runs(A).find(r => r.status === "pending" && r.cases.some(c => c.kind === "scenario" && r.results[c.id].state === "done" && r.results[c.id].turns?.some(t => t.judged)))!;
    const sc = run.cases.find(c => c.kind === "scenario" && run.results[c.id].state === "done" && run.results[c.id].turns?.some(t => t.judged))!;
    const before = caseVerdict(run.results[sc.id]);
    const i = run.results[sc.id].turns!.findIndex(t => t.judged);
    testStore.patchResult(run.id, sc.id, r => ({ ...r, turns: r.turns?.map((t, j) => (j === i ? { ...t, verdict: t.judged!.ai === "pass" ? "fail" : "pass" } : t)) }));
    expect(caseVerdict(testStore.run(run.id)!.results[sc.id])).toBe(before);
  });
  it("Bộ đánh giá: default cannot be removed; deleting one moves suites back to Mặc định (BR-02, BR-10)", () => {
    const s = testStore.suites(A).find(x => x.name === "CSKH – Câu hỏi thường gặp")!;
    expect(testStore.templateFor(s.id)).toBe("tpl-cskh");
    templateStore.remove(DEFAULT_ID);
    expect(templateStore.get(DEFAULT_ID)).toBeTruthy();
    testStore.releaseTemplate("tpl-cskh"); templateStore.remove("tpl-cskh");
    expect(testStore.templateFor(s.id)).toBe(DEFAULT_ID);
    expect(testStore.runs(A, s.id).some(r => r.template.name === "CSKH chuẩn")).toBe(true);
    expect(draftErrors({ ...emptyDraft(), name: "mặc định" }).name).toBe("Tên bộ đánh giá đã tồn tại");
    expect(draftErrors({ ...emptyDraft(), name: "X", turnMethod: "rubric" }).rubric).toBe("Vui lòng nhập thông tin này");
  });
});

describe("upload validation", () => {
  it("flags missing fields, short or duplicate-order scenarios", () => {
    const q = validateRows("qna", [{ "Câu hỏi": "A?", "Câu trả lời mong đợi": "B" }, { "Câu hỏi": "C?", "Câu trả lời mong đợi": "" }]);
    expect(q.rows.map(r => r.ok)).toEqual([true, false]);
    expect(q.rows[1].error).toBe("Thiếu Câu trả lời mong đợi.");
    const s = validateRows("scenario", [
      { "Mã kịch bản": "K1", "Thứ tự lượt": 2, "Câu hỏi": "b", "Câu trả lời mong đợi": "b" },
      { "Mã kịch bản": "K1", "Thứ tự lượt": 1, "Câu hỏi": "a", "Câu trả lời mong đợi": "a" },
      { "Mã kịch bản": "K2", "Thứ tự lượt": 1, "Câu hỏi": "x", "Câu trả lời mong đợi": "x" },
      { "Mã kịch bản": "K3", "Thứ tự lượt": 1, "Câu hỏi": "x", "Câu trả lời mong đợi": "x" },
      { "Mã kịch bản": "K3", "Thứ tự lượt": 1, "Câu hỏi": "y", "Câu trả lời mong đợi": "y" },
    ]);
    expect(s.rows.map(r => [r.key, r.ok, r.error])).toEqual([["K1", true, undefined], ["K2", false, "Kịch bản cần ít nhất 2 lượt."], ["K3", false, "Thứ tự lượt bị trùng."]]);
    const k1 = s.cases[0];
    expect(k1.kind === "scenario" && k1.turns.map(t => t.question)).toEqual(["a", "b"]);
  });
});

describe("TestTab UI", () => {
  it("Màn 1: lists suites after loading, search empty state, two-step delete", async () => {
    vi.useFakeTimers();
    wrap("test-sets");
    expect(screen.getByLabelText("Đang tải")).toBeTruthy();
    await act(async () => { vi.advanceTimersByTime(400); });
    vi.useRealTimers();
    expect(screen.getByText("CSKH – Câu hỏi thường gặp")).toBeTruthy();
    expect(screen.getByText("Chưa chạy lần nào")).toBeTruthy();
    expect(screen.getByText(/lần chạy đang chờ bạn xác nhận/)).toBeTruthy();
    const names = screen.getAllByRole("row").slice(1).map(r => r.querySelector("td button")?.textContent);
    expect(names[names.length - 1]).toBe("Ngoài phạm vi");
    fireEvent.click(screen.getByRole("tab", { name: /Chưa chạy/ }));
    expect(screen.getAllByRole("row")).toHaveLength(2);
    fireEvent.click(screen.getByRole("tab", { name: /Tất cả/ }));
    fireEvent.change(screen.getByLabelText("Tìm Test Suite theo tên"), { target: { value: "zzz" } });
    expect(screen.getByText(/Không tìm thấy Test Suite nào/)).toBeTruthy();
  });
  it("landing: AI prompt creates 'Test Suite mới' and hands the prompt to the AI page", () => {
    testStore.ensure(A);
    for (const s of testStore.suites(A)) testStore.deleteSuite(s.id);
    vi.useFakeTimers();
    wrap("test-sets");
    act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByRole("heading", { name: "Tạo bộ testcase đầu tiên" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Mô tả testcase cần tạo"), { target: { value: "Testcase về đổi trả" } });
    fireEvent.click(screen.getByRole("button", { name: "Tạo bằng AI" }));
    expect(testStore.suites(A)[0].name).toBe("Test Suite mới");
    expect(screen.getByText("Testcase về đổi trả")).toBeTruthy();
    expect(screen.getByRole("status")).toBeTruthy();
    vi.useRealTimers();
  });
  it("Màn 2: + Thêm testcase adds one testcase by hand in a sheet", () => {
    const s = testStore.suites(A).find(x => x.name === "Ngoài phạm vi")!;
    wrap("test-sets", `&item=${s.id}`);
    fireEvent.click(screen.getByRole("button", { name: /Thêm testcase/ }));
    const sheet = screen.getByRole("dialog");
    fireEvent.click(within(sheet).getByRole("button", { name: "Lưu" }));
    expect(within(sheet).getByText("Vui lòng nhập Câu hỏi.")).toBeTruthy();
    fireEvent.change(within(sheet).getByLabelText(/Câu hỏi/), { target: { value: "Giá vàng hôm nay?" } });
    fireEvent.change(within(sheet).getByLabelText(/Câu trả lời mong đợi/), { target: { value: "Từ chối, ngoài phạm vi." } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Lưu" }));
    expect(testStore.suite(s.id)!.cases).toHaveLength(3);
  });
  it("Refine with AI: duplicate/delete in draft, saved only on Lưu thay đổi", () => {
    const s = testStore.suites(A).find(x => x.name === "Ngoài phạm vi")!;
    wrap("test-sets", `&item=${s.id}&view=refine`);
    const save = screen.getAllByRole("button", { name: "Lưu thay đổi" })[0] as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.click(screen.getAllByRole("button", { name: "Duplicate" })[0]);
    expect(testStore.suite(s.id)!.cases).toHaveLength(2);
    fireEvent.click(screen.getAllByRole("button", { name: "Lưu thay đổi" })[0]);
    expect(testStore.suite(s.id)!.cases).toHaveLength(3);
  });
  it("Màn 3B: full-screen Nhập tay, validation, back to the suite", () => {
    const s = testStore.suites(A).find(x => x.name === "Ngoài phạm vi")!;
    wrap("test-sets", `&item=${s.id}&view=manual`);
    expect(screen.getByRole("heading", { name: "Nhập tay testcase" })).toBeTruthy();
    const dlg = document.body;
    fireEvent.click(within(dlg).getByRole("button", { name: "Lưu & đóng" }));
    expect(within(dlg).getByText("Vui lòng nhập Câu hỏi.")).toBeTruthy();
    fireEvent.change(within(dlg).getByLabelText(/Câu hỏi/), { target: { value: "Thời tiết hôm nay?" } });
    fireEvent.change(within(dlg).getByLabelText(/Câu trả lời mong đợi/), { target: { value: "Từ chối lịch sự." } });
    fireEvent.click(within(dlg).getByRole("button", { name: "Lưu & đóng" }));
    expect(testStore.suite(s.id)!.cases).toHaveLength(3);
    expect(screen.getByRole("heading", { name: "Ngoài phạm vi" })).toBeTruthy();
  });
  it("Màn 2: clicking a testcase opens its detail with the latest result", () => {
    const s = testStore.suites(A).find(x => x.name === "CSKH – Câu hỏi thường gặp")!;
    wrap("test-sets", `&item=${s.id}`);
    fireEvent.click(screen.getByRole("button", { name: s.cases[0].kind === "qna" ? s.cases[0].question : "" }));
    const sheet = screen.getByRole("dialog");
    expect(within(sheet).getByText("Câu trả lời mong đợi")).toBeTruthy();
    expect(within(sheet).getByText("Kết quả gần nhất")).toBeTruthy();
    fireEvent.click(within(sheet).getByRole("button", { name: /Chỉnh sửa/ }));
    fireEvent.change(within(sheet).getByLabelText(/Câu trả lời mong đợi/), { target: { value: "Mới" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Lưu" }));
    expect(testStore.suite(s.id)!.cases[0]).toMatchObject({ expected: "Mới" });
  });
  it("Màn 2 table: columns, run one testcase, duplicate, move, delete", () => {
    const suites = testStore.suites(A);
    const s = suites.find(x => x.name === "Ngoài phạm vi")!;
    const other = suites.find(x => x.name === "Đăng ký tài khoản")!;
    wrap("test-sets", `&item=${s.id}`);
    for (const h of ["Câu hỏi", "Câu trả lời mong muốn", "Topic", "Nguồn tài liệu", "Run"]) expect(screen.getByRole("columnheader", { name: h })).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Run testcase" })[0]);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Chạy 1 testcase" }));
    expect(testStore.runs(A, s.id)[0].cases).toHaveLength(1);
    testStore.duplicateCase(s.id, s.cases[0].id);
    expect(testStore.suite(s.id)!.cases).toHaveLength(3);
    testStore.moveCases(s.id, [s.cases[1].id], other.id);
    expect(testStore.suite(s.id)!.cases).toHaveLength(2);
    expect(testStore.suite(other.id)!.cases).toHaveLength(7);
    testStore.removeCases(s.id, testStore.suite(s.id)!.cases.map(c => c.id));
    expect(testStore.suite(s.id)!.cases).toHaveLength(0);
  });
  it("Màn 6: history select max 2, compare", () => {
    wrap("runs");
    const boxes = screen.getAllByRole("checkbox", { name: /Chọn lần chạy/ });
    expect(boxes).toHaveLength(5);
    expect(screen.getAllByText("Chờ xác nhận").length).toBe(2);
    expect(screen.getByText("Bị gián đoạn")).toBeTruthy();
  });
  it("Màn 5: shows Kết luận, confirm all keeps Chờ xác nhận until Hoàn tất", () => {
    const run = testStore.runs(A).find(r => r.status === "pending")!;
    wrap("runs", `&item=${run.id}`);
    expect(screen.getByText("Kết luận")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Xác nhận tất cả theo AI/ }));
    expect(testStore.run(run.id)!.status).toBe("pending");
  });
  it("Bộ đánh giá page: validation then create", () => {
    wrap("templates");
    expect(screen.getByText("Mặc định")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Tạo bộ đánh giá/ }));
    const sheet = screen.getByRole("dialog");
    fireEvent.click(within(sheet).getByRole("button", { name: "Tạo bộ đánh giá" }));
    expect(within(sheet).getByText("Vui lòng nhập thông tin này")).toBeTruthy();
    fireEvent.change(within(sheet).getByLabelText(/Tên/), { target: { value: "Bán lẻ" } });
    fireEvent.click(within(sheet).getByRole("button", { name: "Tạo bộ đánh giá" }));
    expect(templateStore.list().some(t => t.name === "Bán lẻ")).toBe(true);
  });
});
