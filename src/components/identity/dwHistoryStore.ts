// Một DW chỉ có một danh tính nên chỉ có một lịch sử: mọi người đã làm việc với DW, trên mọi
// kênh (Workspace, Teams, Outlook, FPT Chat), gộp theo người và theo thời gian. Dữ liệu mẫu.
export type HistoryChannel = "workspace" | "teams" | "outlook" | "fptchat";
export const HISTORY_CHANNEL_LABEL: Record<HistoryChannel, string> = {
  workspace: "Workspace", teams: "Teams", outlook: "Outlook", fptchat: "FPT Chat",
};

export interface HistoryMsg { at: number; channel: HistoryChannel; from: "person" | "dw"; text: string }
export interface HistoryPerson { id: string; name: string; role: string; initials: string; msgs: HistoryMsg[] }

const H = 3_600_000, D = 24 * H;
const now = () => Date.now();

function sample(agentId: string): HistoryPerson[] {
  const t = now();
  if (agentId === "hr") return [
    { id: "p1", name: "Ngô Minh Anh", role: "Nhân viên mới · FPT Software", initials: "MA", msgs: [
      { at: t - 3 * D, channel: "outlook", from: "dw", text: "Chào Minh Anh, đây là lịch onboarding 30 ngày đầu của bạn, kèm danh sách việc tuần 1." },
      { at: t - 3 * D + 2 * H, channel: "outlook", from: "person", text: "Em cảm ơn. Ngày 2 em có thể dời buổi gặp buddy sang chiều được không ạ?" },
      { at: t - 3 * D + 2.1 * H, channel: "outlook", from: "dw", text: "Được, mình đã dời sang 14:00 ngày 2 và báo buddy của bạn." },
      { at: t - 1 * D, channel: "teams", from: "person", text: "Chị ơi em nghỉ phép năm được mấy ngày ạ?" },
      { at: t - 1 * D + 60_000, channel: "teams", from: "dw", text: "Bạn có 12 ngày phép năm, tính từ ngày ký hợp đồng chính thức. Việc duyệt phép là của Lead, mình không duyệt được." },
      { at: t - 2 * H, channel: "workspace", from: "person", text: "Hôm qua em hỏi về phép năm trên Teams, giờ em muốn biết cách đăng ký." },
      { at: t - 2 * H + 30_000, channel: "workspace", from: "dw", text: "Tiếp chuyện phép năm hôm qua: bạn đăng ký trên FPT Portal, mục Nghỉ phép. Mình gửi bạn đường dẫn và hướng dẫn 3 bước." },
    ] },
    { id: "p2", name: "Linh Phan", role: "Lead · COO", initials: "LP", msgs: [
      { at: t - 2 * D, channel: "teams", from: "dw", text: "Báo cáo tuần: 6 nhân viên mới, 1 người chậm checklist tuần 1 (Trần Huy). Câu hỏi lặp lại nhiều nhất là phép năm." },
      { at: t - 2 * D + 3 * H, channel: "teams", from: "person", text: "Ok, nhắc Huy giúp chị và thêm FAQ phép năm vào tài liệu chào mừng." },
      { at: t - 5 * H, channel: "fptchat", from: "dw", text: "Đã nhắc Huy, Huy xong checklist sáng nay. FAQ phép năm đang chờ chị duyệt." },
    ] },
    { id: "p3", name: "Trần Huy", role: "Nhân viên mới · FPT Software", initials: "TH", msgs: [
      { at: t - 6 * H, channel: "fptchat", from: "dw", text: "Chào Huy, checklist tuần 1 của bạn còn 2 việc: ký cam kết bảo mật và học an toàn thông tin." },
      { at: t - 5.5 * H, channel: "fptchat", from: "person", text: "Em làm xong rồi ạ." },
    ] },
  ];
  return [
    { id: "c1", name: "Phạm Quốc Bảo", role: "Khách hàng", initials: "QB", msgs: [
      { at: t - 2 * D, channel: "outlook", from: "person", text: "Thẻ của tôi bị khóa sau khi nhập sai PIN." },
      { at: t - 2 * D + 10 * 60_000, channel: "outlook", from: "dw", text: "Tôi đã xác minh danh tính và gửi hướng dẫn mở khóa qua ứng dụng." },
      { at: t - 3 * H, channel: "workspace", from: "person", text: "Mở được thẻ rồi, giờ tôi muốn tăng hạn mức." },
      { at: t - 3 * H + 60_000, channel: "workspace", from: "dw", text: "Thẻ đã mở khóa từ hôm kia. Tăng hạn mức cần chuyên viên duyệt, tôi đã chuyển yêu cầu và báo bạn khi có kết quả." },
    ] },
    { id: "c2", name: "Tran Nam", role: "Lead · CEO", initials: "TN", msgs: [
      { at: t - 1 * D, channel: "outlook", from: "dw", text: "Tổng hợp ngày: 214 yêu cầu, 9 chuyển người, 2 khiếu nại về phí thường niên." },
    ] },
  ];
}

export const dwHistoryStore = {
  people(agentId: string): HistoryPerson[] {
    return sample(agentId)
      .map(p => ({ ...p, msgs: [...p.msgs].sort((a, b) => a.at - b.at) }))
      .sort((a, b) => b.msgs[b.msgs.length - 1].at - a.msgs[a.msgs.length - 1].at);
  },
};
