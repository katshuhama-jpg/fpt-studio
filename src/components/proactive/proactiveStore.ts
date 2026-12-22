// In-memory + sessionStorage store for the "Proactive DW" prototype (DW Always-on, Phase 1).
// Everything here is illustrative sample data: names, numbers and tasks are invented.
import { useSyncExternalStore } from "react";

export type Level = "auto" | "notify" | "ask" | "refuse";
export const LEVEL_LABEL: Record<Level, string> = {
  auto: "Tự làm", notify: "Làm rồi báo", ask: "Hỏi trước", refuse: "Từ chối",
};

export type StepState = "done" | "asking" | "waiting" | "running" | "skipped";
export type TaskCol = "new" | "doing" | "waiting" | "done" | "stopped";
export const COL_LABEL: Record<TaskCol, string> = {
  new: "Mới", doing: "Đang làm", waiting: "Chờ người", done: "Xong", stopped: "Dừng",
};
export const COLS: TaskCol[] = ["new", "doing", "waiting", "done", "stopped"];

export type TaskStep = { text: string; state: StepState };
export type TaskAsk = { who: string; question: string; proposal: string; yes: string; no: string };
export type ProactiveTask = {
  id: string; title: string; col: TaskCol; selfStarted: boolean;
  how: string; from: string; level: string; meta: string;
  badge?: { text: string; tone: "warning" | "danger" };
  steps: TaskStep[]; ask?: TaskAsk;
  note?: { text: string; tone: "info" | "success" | "danger" };
  log: string[];
};

export type FlowStep = { text: string; note?: string; level: Level };
export type Flow = { id: string; name: string; when: string; goal: string; steps: FlowStep[]; done: string };

export type Person = { name: string; role: string; ask: boolean; assign: boolean; comment: boolean; locked?: boolean };
export type ChannelId = "workspace" | "teams" | "outlook" | "fptchat";
export const CHANNELS: { id: ChannelId; name: string; desc: string }[] = [
  { id: "workspace", name: "Workspace", desc: "Nơi giao việc, xem Bảng việc và duyệt." },
  { id: "teams", name: "Teams", desc: "Nhắn riêng hoặc trong kênh của nhóm." },
  { id: "outlook", name: "Outlook", desc: "DW có hộp thư riêng để nhận và gửi thư." },
  { id: "fptchat", name: "FPT Chat", desc: "Nhắn riêng hoặc trong nhóm chat." },
];

export type StartKind = "time" | "event" | "self" | "scan";
export const START_LABEL: Record<StartKind, { name: string; desc: string }> = {
  time: { name: "Đến giờ", desc: "Lịch do người phụ trách đặt." },
  event: { name: "Có chuyện xảy ra", desc: "Nơi DW theo dõi có thay đổi." },
  self: { name: "Tự hẹn quay lại", desc: "DW tự đặt khi đang làm dở. Người phụ trách thấy và hủy được." },
  scan: { name: "Tự đi rà", desc: "DW tự xem lại nơi nó theo dõi để tìm việc bị bỏ sót." },
};
export type Rhythm = { id: string; kind: StartKind; when: string; what: string; on: boolean };

export type WhoRule = "scope" | "pick" | "owner";
export const WHO_LABEL: Record<WhoRule, string> = {
  scope: "Mọi người trong phạm vi xuất bản",
  pick: "Người phụ trách và người được chọn",
  owner: "Chỉ người phụ trách",
};

export type ProactiveDW = {
  id: string; name: string; team: string; owner: string; goal: string;
  paused: boolean; trial: boolean; trialLen: string; onboardStep: number; // 1..7 (7 = finished)
  channels: Record<ChannelId, boolean>;
  tasks: ProactiveTask[]; flows: Flow[]; people: Person[]; rhythms: Rhythm[];
  autoToday: number; todayFallback: number; waitFallback: number; sample: boolean;
};

const S = (text: string, state: StepState): TaskStep => ({ text, state });

export function scrumTasks(): ProactiveTask[] {
  return [
    {
      id: "t0", title: "Tổng hợp phản hồi sau sprint review", col: "new", selfStarted: false,
      how: "Được giao việc", from: "Minh Anh, qua Teams", level: "Tự làm", meta: "Minh Anh giao qua Teams lúc 10:40",
      steps: [], note: { text: "DW sẽ lên kế hoạch khi bắt đầu việc này, sau buổi sprint review.", tone: "info" },
      log: ["10:40 - Minh Anh giao việc qua Teams. Minh Anh có quyền giao việc.", "10:40 - DW nhận việc và tạo thẻ."],
    },
    {
      id: "t1", title: "Chuẩn bị sprint review", col: "doing", selfStarted: true,
      how: "Đến giờ: Thứ Sáu 14:00", from: "DW tự bắt đầu", level: "Làm rồi báo", meta: "DW tự bắt đầu lúc 14:00",
      badge: { text: "1 bước chờ Quân", tone: "warning" },
      steps: [
        S("Lấy danh sách việc đã xong trong sprint", "done"), S("Tổng hợp số liệu sprint", "done"), S("So với sprint trước", "done"),
        S("Chọn 3 hạng mục demo", "asking"), S("Soạn phần tổng quan", "done"), S("Đặt lịch và phòng họp", "done"),
        S("Viết kịch bản demo", "waiting"), S("Soạn nháp báo cáo sprint", "done"), S("Nhắc người còn thiếu cập nhật", "done"),
        S("Gửi bộ tài liệu cho cả nhóm", "waiting"),
      ],
      ask: {
        who: "Quân (Product Owner)", question: "Buổi sprint review nên demo 3 hạng mục nào?",
        proposal: "Đăng nhập một lần, Tìm kiếm mới, Báo cáo tuần. Ba hạng mục này đã xong và được người dùng hỏi nhiều nhất.",
        yes: "Đồng ý đề xuất", no: "Chọn hạng mục khác",
      },
      note: { text: "Một bước đang chờ câu trả lời. Bảy bước không liên quan đã làm xong trong lúc chờ.", tone: "info" },
      log: ["14:00 - DW tự bắt đầu theo lịch và lên kế hoạch 10 bước.", "14:05 - DW hỏi Quân ở bước 4, kèm đề xuất. Các bước khác vẫn chạy.", "15:20 - 7 trên 10 bước xong."],
    },
    {
      id: "t3", title: "Rà việc chưa cập nhật quá 2 ngày", col: "doing", selfStarted: true,
      how: "Tự đi rà: 3 giờ một lần", from: "DW tự bắt đầu", level: "Tự làm", meta: "DW tự đi rà lúc 13:00",
      steps: [S("Rà bảng công việc của nhóm", "done"), S("Tìm việc quá 2 ngày chưa cập nhật: Có 3 việc", "done"), S("Nhắn từng người đang giữ việc", "running"), S("Tổng hợp cho Lan trong bản tin sáng mai", "waiting")],
      log: ["13:00 - DW tự rà bảng công việc, thấy 3 việc chưa cập nhật.", "13:05 - Đã nhắn 2 trên 3 người."],
    },
    {
      id: "t2", title: "Lùi bản phát hành 1 ngày", col: "waiting", selfStarted: true,
      how: "Tự hẹn quay lại: 16:00", from: "DW tự bắt đầu", level: "Hỏi trước khi làm", meta: "Chờ Lan duyệt, đã nhắc 1 lần",
      badge: { text: "Hỏi trước khi làm", tone: "warning" },
      steps: [S("Xem lại bản build lúc 16:00: Vẫn lỗi", "done"), S("Soạn đề xuất lùi bản phát hành 1 ngày", "done"), S("Xin Lan duyệt", "asking"), S("Cập nhật lịch phát hành", "waiting"), S("Báo cả nhóm", "waiting")],
      ask: {
        who: "Lan (Delivery Manager)", question: "Bản build vẫn lỗi lúc 16:00. Có lùi bản phát hành sang thứ Hai không?",
        proposal: "Lùi 1 ngày. Lỗi đang được sửa, dự kiến xong tối nay, cần thêm buổi sáng để kiểm thử lại.", yes: "Duyệt", no: "Từ chối",
      },
      note: { text: "Đổi ngày phát hành thuộc mức hỏi trước, nên DW chỉ đề xuất và chờ duyệt.", tone: "info" },
      log: ["10:15 - Bản build lỗi. DW nhắn người vừa đưa thay đổi lên và tự hẹn 16:00 xem lại.", "16:00 - Build vẫn lỗi. DW gửi đề xuất cho Lan.", "16:45 - Chưa có trả lời, DW nhắc Lan một lần."],
    },
    {
      id: "t5", title: "Bản tin đầu ngày", col: "done", selfStarted: true,
      how: "Đến giờ: 08:30 hằng ngày", from: "DW tự bắt đầu", level: "Tự làm", meta: "Đã gửi Lan lúc 08:30",
      steps: [S("Gom việc đáng chú ý từ hôm qua", "done"), S("Chọn 3 việc cần chú ý, kèm đề xuất", "done"), S("Gửi Lan qua Workspace", "done")],
      log: ["08:30 - DW gửi bản tin cho Lan: 3 việc cần chú ý."],
    },
    {
      id: "t6", title: "Tóm tắt daily buổi sáng", col: "done", selfStarted: true,
      how: "Đến giờ: 08:45 hằng ngày", from: "DW tự bắt đầu", level: "Làm rồi báo", meta: "Đã đăng kênh nhóm lúc 09:30",
      steps: [S("Hỏi tình hình từng người", "done"), S("Tổng hợp: 2 việc vướng, 1 việc bị bỏ quên", "done"), S("Đăng tóm tắt vào kênh nhóm trên Teams", "done")],
      log: ["08:45 - DW nhắn 6 người.", "09:30 - DW đăng tóm tắt và báo Lan."],
    },
    {
      id: "t7", title: "Sửa ước lượng của một story", col: "stopped", selfStarted: false,
      how: "Được giao việc", from: "Hùng, qua FPT Chat", level: "Không nhận", meta: "Hùng giao qua FPT Chat, DW không nhận",
      badge: { text: "Người giao không có quyền", tone: "danger" }, steps: [],
      note: { text: "Hùng không có quyền giao việc cho DW này. DW không nhận việc, trả lời Hùng ai là người giao việc được, và lưu vết lần từ chối. Đây là quyền với DW, không phải Guardrails.", tone: "danger" },
      log: ["11:12 - Hùng nhắn DW qua FPT Chat.", "11:12 - DW từ chối: Hùng không có quyền giao việc. Đã lưu vết."],
    },
  ];
}

const F = (id: string, name: string, when: string, goal: string, steps: [string, string, Level][], done: string): Flow =>
  ({ id, name, when, goal, done, steps: steps.map(([text, note, level]) => ({ text, note: note || undefined, level })) });

function scrumFlows(): Flow[] {
  return [
    F("f1", "Bản tin đầu ngày", "Mỗi sáng 08:30", "Lan biết ngay hôm nay cần để ý việc gì.", [
      ["Gom việc đáng chú ý từ hôm qua: Việc vướng, việc trễ, câu hỏi chưa ai trả lời", "", "auto"],
      ["Chọn tối đa ba việc, mỗi việc kèm một đề xuất", "", "auto"],
      ["Gửi bản tin cho Lan qua Workspace", "", "auto"],
    ], "Không cần báo thêm. Bản tin chính là kết quả."),
    F("f2", "Daily buổi sáng", "Mỗi sáng 08:45", "Cả nhóm biết ai đang làm gì và việc nào đang vướng.", [
      ["Xem bảng công việc trước khi hỏi", "Không hỏi lại điều đã có trên bảng.", "auto"],
      ["Nhắn từng người: Hôm nay làm gì, đang vướng gì", "", "auto"],
      ["Ai chưa trả lời sau 30 phút thì nhắc một lần", "Người đang nghỉ phép thì bỏ qua.", "auto"],
      ["Đăng tóm tắt vào kênh nhóm trên Teams", "", "notify"],
    ], "Báo Lan các việc đang vướng."),
    F("f3", "Bản build lỗi", "Có chuyện xảy ra", "Lỗi build có người nhận và không bị quên.", [
      ["Nhắn người vừa đưa thay đổi lên", "", "auto"],
      ["Tự hẹn 16:00 xem lại", "", "auto"],
      ["Vẫn lỗi: Soạn đề xuất lùi bản phát hành", "", "auto"],
      ["Đổi ngày phát hành", "Hỏi Lan. Chưa có trả lời thì giữ lịch cũ.", "ask"],
    ], "Báo cả nhóm khi build ổn hoặc khi lịch phát hành đổi."),
    F("f4", "Chuẩn bị sprint review", "Thứ Sáu 14:00", "Có đủ tài liệu cho buổi sprint review mà không ai phải nhắc.", [
      ["Tổng hợp việc đã xong và số liệu sprint", "", "auto"],
      ["Chọn 3 hạng mục demo", "Hỏi Quân, kèm đề xuất. Trong lúc chờ vẫn làm các bước sau.", "ask"],
      ["Đặt lịch và phòng họp", "", "notify"],
      ["Soạn tài liệu và kịch bản demo", "", "auto"],
      ["Gửi bộ tài liệu cho cả nhóm", "", "notify"],
    ], "Báo Lan và Quân khi bộ tài liệu đã gửi."),
    F("f5", "Việc bị bỏ quên", "Tự đi rà, 3 giờ một lần", "Không việc nào quá 2 ngày mà không ai cập nhật.", [
      ["Tìm việc quá 2 ngày chưa cập nhật trên bảng công việc", "", "auto"],
      ["Nhắn người đang giữ việc", "", "auto"],
      ["Sau 1 ngày vẫn chưa cập nhật: Đưa vào bản tin đầu ngày cho Lan", "", "auto"],
    ], "Đóng thẻ khi việc được cập nhật."),
    F("f6", "Có người giao việc mới", "Được giao việc", "Việc được nhận đúng người, đúng phạm vi.", [
      ["Kiểm tra người giao có quyền giao việc không", "Không có quyền: Không nhận, nói rõ ai giao việc được, lưu vết.", "refuse"],
      ["Tạo thẻ trên Bảng việc và tự lên kế hoạch", "", "auto"],
      ["Việc ngoài phạm vi của DW", "Báo Lan, không tự nhận.", "ask"],
      ["Làm theo kế hoạch, bước nào cần hỏi thì hỏi kèm đề xuất", "", "auto"],
    ], "Báo người giao việc kèm kết quả."),
  ];
}

export type TemplateId = "buy" | "hr" | "mkt" | "sm" | "cs" | "it" | "sales" | "blank";
export type Template = { label: string; name: string; team: string; goal: string; keywords: string[]; flows: [string, string, string][] };
export const TEMPLATES: Record<TemplateId, Template> = {
  buy: {
    label: "Mua hàng", name: "Mua hàng DW", team: "Phòng Mua hàng", goal: "Mọi đơn đặt hàng được nhà cung cấp xác nhận đúng hạn.",
    keywords: ["mua hàng", "đơn hàng", "đơn đặt hàng", "nhà cung cấp", "giao hàng", "PO"],
    flows: [
      ["Đơn chưa được xác nhận", "Mỗi sáng 08:30", "Nhắc nhà cung cấp. Tự hẹn đầu giờ chiều xem lại. Vẫn chưa có thì báo người mua hàng."],
      ["Thư mới từ nhà cung cấp", "Có thư mới", "Đọc, đối chiếu với đơn, cập nhật trạng thái. Đổi giá hoặc ngày giao thì hỏi trước."],
      ["Hàng sắp trễ hạn", "Tự đi rà, 3 giờ một lần", "Báo sớm người mua hàng, kèm phương án xử lý."],
      ["Có người giao việc mới", "Được giao việc", "Kiểm tra quyền giao việc, tạo thẻ trên Bảng việc, lên kế hoạch."],
    ],
  },
  hr: {
    label: "Tuyển dụng", name: "Tuyển dụng DW", team: "Phòng Nhân sự", goal: "Không hồ sơ ứng viên nào chờ quá 2 ngày mà chưa được phản hồi.",
    keywords: ["tuyển dụng", "ứng viên", "hồ sơ", "phỏng vấn", "nhân sự", "CV"],
    flows: [
      ["Hồ sơ ứng viên mới", "Có hồ sơ mới", "Đối chiếu với yêu cầu tuyển dụng. Thiếu giấy tờ thì báo người tuyển dụng."],
      ["Hồ sơ chờ quá 2 ngày", "Tự đi rà, 3 giờ một lần", "Nhắc người đang giữ hồ sơ. Sau 1 ngày chưa xử lý thì báo người phụ trách."],
      ["Xếp lịch phỏng vấn", "Được giao việc", "Đề xuất ba khung giờ. Gửi thư mời cho ứng viên thì hỏi trước."],
      ["Báo cáo tuyển dụng tuần", "Thứ Sáu 16:00", "Tổng hợp số hồ sơ theo từng vòng và gửi người phụ trách."],
    ],
  },
  mkt: {
    label: "Content & Social", name: "Content & Social DW", team: "Phòng Marketing", goal: "Giữ lịch nội dung đều và phát hiện sớm phản hồi bất thường trên fanpage.",
    keywords: ["nội dung", "fanpage", "bài đăng", "bình luận", "marketing", "social", "content"],
    flows: [
      ["Báo cáo fanpage tuần", "Thứ Hai 08:00", "Tổng hợp số liệu, nêu ba điểm đáng chú ý, gửi Marketing Manager."],
      ["Bình luận phàn nàn tăng nhanh", "Có chuyện xảy ra", "Gom ý chính, soạn câu trả lời mẫu. Trả lời công khai thì hỏi trước."],
      ["Tin nhắn chưa ai trả lời", "Tự đi rà, 3 giờ một lần", "Báo người trực trang kèm nội dung tin."],
      ["Lịch nội dung tuần sau", "Thứ Năm 10:00", "Hỏi chủ đề chính kèm ba gợi ý. Trong lúc chờ vẫn xếp lịch và soạn nháp."],
    ],
  },
  sm: {
    label: "Scrum Master", name: "Scrum Master DW", team: "Nhóm sản phẩm", goal: "Giữ nhịp sprint: Không việc nào bị bỏ quên quá 2 ngày.",
    keywords: ["sprint", "scrum", "backlog", "build", "phát hành", "daily", "dự án"],
    flows: [
      ["Bản tin đầu ngày", "Mỗi sáng 08:30", "Chọn tối đa ba việc cần chú ý, mỗi việc kèm một đề xuất."],
      ["Daily buổi sáng", "Mỗi sáng 08:45", "Hỏi từng người, đăng tóm tắt vào kênh nhóm."],
      ["Bản build lỗi", "Có chuyện xảy ra", "Nhắn người vừa đưa thay đổi lên, tự hẹn xem lại. Đổi ngày phát hành thì hỏi trước."],
      ["Việc bị bỏ quên", "Tự đi rà, 3 giờ một lần", "Nhắn người giữ việc quá 2 ngày chưa cập nhật."],
    ],
  },
  cs: {
    label: "Chăm sóc khách hàng", name: "Chăm sóc khách hàng DW", team: "Phòng Chăm sóc khách hàng", goal: "Không yêu cầu nào của khách hàng chờ quá 4 giờ mà chưa có người nhận.",
    keywords: ["khách hàng", "yêu cầu", "khiếu nại", "ticket", "phản hồi", "chăm sóc"],
    flows: [
      ["Yêu cầu mới của khách hàng", "Có yêu cầu mới", "Phân loại, trả lời câu hỏi thường gặp theo Knowledge. Việc ngoài Knowledge thì chuyển đúng người."],
      ["Yêu cầu chờ quá 4 giờ", "Tự đi rà, 1 giờ một lần", "Nhắc người đang giữ. Sau 1 lần nhắc chưa xử lý thì báo trưởng nhóm."],
      ["Khiếu nại tăng bất thường", "Có chuyện xảy ra", "Gom nguyên nhân chính, báo người phụ trách kèm đề xuất. Trả lời công khai thì hỏi trước."],
      ["Báo cáo chất lượng tuần", "Thứ Sáu 16:00", "Tổng hợp số yêu cầu, thời gian phản hồi, ba vấn đề lặp lại nhiều nhất."],
    ],
  },
  it: {
    label: "IT Helpdesk", name: "IT Helpdesk DW", team: "Phòng IT", goal: "Mọi yêu cầu hỗ trợ IT có người nhận trong 30 phút và không bị bỏ quên.",
    keywords: ["IT", "helpdesk", "hỗ trợ", "tài khoản", "máy tính", "sự cố", "cấp quyền", "phần mềm"],
    flows: [
      ["Yêu cầu hỗ trợ mới", "Có yêu cầu mới", "Phân loại, hướng dẫn theo Knowledge. Cấp quyền hoặc đổi cấu hình thì hỏi trước."],
      ["Yêu cầu chưa ai nhận", "Tự đi rà, 30 phút một lần", "Nhắc nhóm trực. Vẫn chưa ai nhận thì báo trưởng nhóm."],
      ["Sự cố ảnh hưởng nhiều người", "Có chuyện xảy ra", "Gom các yêu cầu cùng nguyên nhân, báo người trực và cập nhật cho người bị ảnh hưởng."],
      ["Tổng hợp hỗ trợ tuần", "Thứ Sáu 16:00", "Số yêu cầu theo loại, thời gian xử lý, việc lặp lại nên viết thành hướng dẫn."],
    ],
  },
  sales: {
    label: "Theo dõi cơ hội bán hàng", name: "Sales Follow-up DW", team: "Phòng Kinh doanh", goal: "Không cơ hội bán hàng nào quá 5 ngày mà không có bước tiếp theo.",
    keywords: ["bán hàng", "cơ hội", "kinh doanh", "báo giá", "sales", "lead", "khách tiềm năng", "hợp đồng"],
    flows: [
      ["Cơ hội không có bước tiếp theo", "Tự đi rà, mỗi sáng", "Nhắc người phụ trách cơ hội kèm gợi ý bước tiếp theo."],
      ["Khách trả lời thư", "Có thư mới", "Tóm tắt, cập nhật cơ hội, soạn nháp trả lời. Gửi thư cho khách thì hỏi trước."],
      ["Chuẩn bị trước buổi gặp khách", "Trước buổi gặp 1 ngày", "Gom lịch sử trao đổi, việc đang mở và ba điểm cần nói."],
      ["Báo cáo cơ hội tuần", "Thứ Hai 08:00", "Tổng hợp cơ hội theo giai đoạn và cơ hội đang đứng yên."],
    ],
  },
  blank: {
    label: "Vị trí trống", name: "", team: "", goal: "", keywords: [],
    flows: [["Có người giao việc mới", "Được giao việc", "Kiểm tra quyền giao việc, tạo thẻ trên Bảng việc, lên kế hoạch."]],
  },
};
export const OWNERS = ["Dũng (Trưởng phòng Mua hàng)", "Lan (Delivery Manager)", "Hà (Marketing Manager)", "Mai (Trưởng nhóm Tuyển dụng)", "Vy (Trưởng nhóm Chăm sóc khách hàng)", "Khoa (Trưởng nhóm IT)"];

// Nhân sự số đang có trong Space (dữ liệu minh họa), dùng khi bật Always-on cho một DW có sẵn.
export type ExistingDW = { id: string; name: string; team: string; owner: string; has: string[]; suggest: TemplateId };
export const EXISTING_DWS: ExistingDW[] = [
  { id: "e1", name: "Trợ lý Mua hàng", team: "Phòng Mua hàng", owner: OWNERS[0], has: ["3 Knowledge", "2 Connector", "Guardrails"], suggest: "buy" },
  { id: "e2", name: "Trợ lý Tuyển dụng", team: "Phòng Nhân sự", owner: OWNERS[3], has: ["2 Knowledge", "1 Connector", "Guardrails"], suggest: "hr" },
  { id: "e3", name: "Trợ lý Chăm sóc khách hàng", team: "Phòng Chăm sóc khách hàng", owner: OWNERS[4], has: ["5 Knowledge", "2 Connector", "Guardrails"], suggest: "cs" },
  { id: "e4", name: "Trợ lý IT nội bộ", team: "Phòng IT", owner: OWNERS[5], has: ["4 Knowledge", "1 Connector"], suggest: "it" },
];

const plain = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
// Gợi ý vị trí theo câu mục tiêu: đếm từ khóa khớp. Trả về tối đa `max` vị trí, kèm từ khớp để giải thích.
export function suggestTemplates(goal: string, max = 3): { id: TemplateId; hits: string[] }[] {
  const g = plain(goal);
  const all = (Object.keys(TEMPLATES) as TemplateId[]).filter(t => t !== "blank")
    .map(id => ({ id, hits: g.trim() ? TEMPLATES[id].keywords.filter(k => new RegExp(`(^|[^a-z0-9])${plain(k)}([^a-z0-9]|$)`).test(g)) : [] }));
  return all.sort((a, b) => b.hits.length - a.hits.length).slice(0, max);
}

export function templateFlows(t: TemplateId): Flow[] {
  return TEMPLATES[t].flows.map(([name, when, text], i) => F(`n${i}`, name, when, TEMPLATES[t].goal, [[text, "", "auto"]], "Báo người phụ trách."));
}

function seed(): ProactiveDW[] {
  const allCh = (on: ChannelId[]) => Object.fromEntries(CHANNELS.map(c => [c.id, on.includes(c.id)])) as Record<ChannelId, boolean>;
  return [
    {
      id: "scrum-master", name: "Scrum Master DW", team: "Nhóm Phoenix", owner: "Lan (Delivery Manager)",
      goal: "Giữ nhịp sprint: Không việc nào bị bỏ quên quá 2 ngày.",
      paused: false, trial: false, trialLen: "2 tuần", onboardStep: 5, channels: allCh(["workspace", "teams"]),
      tasks: scrumTasks(), flows: scrumFlows(), autoToday: 14, todayFallback: 7, waitFallback: 1, sample: true,
      people: [
        { name: "Lan", role: "Delivery Manager, người phụ trách", ask: true, assign: true, comment: true, locked: true },
        { name: "Quân", role: "Product Owner, người duyệt", ask: true, assign: true, comment: true },
        { name: "Minh Anh", role: "Lập trình viên, nhóm Phoenix", ask: true, assign: true, comment: false },
        { name: "Hùng", role: "Thực tập sinh, nhóm Phoenix", ask: true, assign: false, comment: false },
        { name: "Thu", role: "Phòng Kinh doanh, ngoài nhóm", ask: false, assign: false, comment: false },
      ],
      rhythms: [
        { id: "a1", kind: "time", when: "08:30 hằng ngày", what: "Gửi bản tin đầu ngày cho Lan", on: true },
        { id: "a2", kind: "time", when: "08:45 hằng ngày", what: "Hỏi tình hình từng người", on: true },
        { id: "a3", kind: "time", when: "Thứ Sáu 14:00", what: "Chuẩn bị sprint review", on: true },
        { id: "b1", kind: "event", when: "Build lỗi", what: "Nhắn người vừa đưa thay đổi lên", on: true },
        { id: "b2", kind: "event", when: "Việc bị chặn", what: "Hỏi người giữ việc đang cần gì", on: true },
        { id: "c1", kind: "self", when: "Hôm nay 21:00", what: "Xem lại bản build sau khi sửa lỗi", on: true },
        { id: "c2", kind: "self", when: "Thứ Hai 09:00", what: "Nhắc Quân nếu chưa chốt phạm vi sprint", on: true },
        { id: "d1", kind: "scan", when: "3 giờ một lần", what: "Rà bảng công việc của nhóm", on: true },
        { id: "d2", kind: "scan", when: "3 giờ một lần", what: "Rà câu hỏi trong kênh nhóm chưa ai trả lời", on: true },
      ],
    },
    {
      id: "content-social", name: "Content & Social DW", team: "Phòng Marketing", owner: "Hà (Marketing Manager)", goal: TEMPLATES.mkt.goal,
      paused: false, trial: false, trialLen: "2 tuần", onboardStep: 7, channels: allCh(["workspace", "teams", "fptchat"]),
      tasks: [], flows: templateFlows("mkt"), people: [{ name: "Hà", role: "Marketing Manager, người phụ trách", ask: true, assign: true, comment: true, locked: true }],
      rhythms: [], autoToday: 6, todayFallback: 9, waitFallback: 2, sample: false,
    },
    {
      id: "tuyen-dung", name: "Tuyển dụng DW", team: "Phòng Nhân sự", owner: "Mai (Trưởng nhóm Tuyển dụng)", goal: TEMPLATES.hr.goal,
      paused: true, trial: false, trialLen: "2 tuần", onboardStep: 7, channels: allCh(["workspace", "outlook"]),
      tasks: [], flows: templateFlows("hr"), people: [{ name: "Mai", role: "Trưởng nhóm Tuyển dụng, người phụ trách", ask: true, assign: true, comment: true, locked: true }],
      rhythms: [], autoToday: 0, todayFallback: 0, waitFallback: 0, sample: false,
    },
  ];
}

const KEY = "proactive-dw:v1";
let state: ProactiveDW[] = load();
const listeners = new Set<() => void>();

function load(): ProactiveDW[] {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as ProactiveDW[];
  } catch { /* ignore */ }
  return seed();
}
function commit(next: ProactiveDW[]) {
  state = next;
  try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  listeners.forEach(l => l());
}
function patch(id: string, fn: (dw: ProactiveDW) => ProactiveDW) {
  commit(state.map(dw => (dw.id === id ? fn(dw) : dw)));
}

export type NewDWInput = {
  template: TemplateId; name: string; team: string; goal: string; owner: string;
  channels: Record<ChannelId, boolean>; ask: WhoRule; assign: WhoRule; comment: WhoRule;
  starts: Record<StartKind, boolean>; trialLen: string;
  existing?: string; // id trong EXISTING_DWS khi bật Always-on cho DW đã có
};

export const proactiveStore = {
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  list: () => state,
  get: (id: string) => state.find(d => d.id === id),
  reset() { commit(seed()); },
  togglePause(id: string) { patch(id, d => ({ ...d, paused: !d.paused })); },
  toggleChannel(id: string, ch: ChannelId) { patch(id, d => ({ ...d, channels: { ...d.channels, [ch]: !d.channels[ch] } })); },
  toggleRhythm(id: string, rid: string) { patch(id, d => ({ ...d, rhythms: d.rhythms.map(r => (r.id === rid ? { ...r, on: !r.on } : r)) })); },
  toggleRight(id: string, person: string, key: "ask" | "assign" | "comment") {
    patch(id, d => ({ ...d, people: d.people.map(p => (p.name === person && !p.locked ? { ...p, [key]: !p[key] } : p)) }));
  },
  advanceOnboard(id: string) {
    patch(id, d => ({ ...d, onboardStep: Math.min(7, d.onboardStep + 1), trial: d.onboardStep + 1 >= 7 ? false : d.trial }));
  },
  steer(id: string, taskId: string, message: string) {
    patch(id, d => ({
      ...d, tasks: d.tasks.map(t => (t.id !== taskId ? t : {
        ...t, log: [...t.log, `Vừa xong - Người phụ trách nhắn thêm: "${message}"`, "Vừa xong - DW đã nhận, điều chỉnh kế hoạch và làm tiếp. Không cần giao lại từ đầu."],
      })),
    }));
  },
  answer(id: string, taskId: string, yes: boolean) {
    patch(id, d => ({
      ...d, tasks: d.tasks.map(t => {
        if (t.id !== taskId || !t.ask) return t;
        if (taskId === "t2" && !yes) {
          return {
            ...t, col: "stopped" as TaskCol, ask: undefined, badge: undefined, meta: "Lan từ chối, giữ lịch cũ",
            steps: t.steps.map(s => (s.state === "asking" ? { ...s, state: "done" as StepState } : s.state === "waiting" ? { ...s, state: "skipped" as StepState } : s)),
            note: { text: "Người duyệt từ chối. DW dừng việc này và không đổi lịch phát hành.", tone: "danger" as const },
            log: [...t.log, "17:02 - Lan từ chối. DW dừng việc, giữ lịch cũ."],
          };
        }
        const line = taskId === "t1"
          ? (yes ? "15:40 - Quân đồng ý đề xuất." : "15:40 - Quân chọn hạng mục khác: Đăng nhập một lần, Tìm kiếm mới, Xuất file.")
          : "17:02 - Lan duyệt.";
        return {
          ...t, col: "done" as TaskCol, ask: undefined, badge: undefined,
          meta: taskId === "t1" ? "10 trên 10 bước, đã gửi cả nhóm" : "Lan đã duyệt, đã báo cả nhóm",
          steps: t.steps.map(s => ({ ...s, state: "done" as StepState })),
          note: { text: "Có câu trả lời, DW đã tự làm nốt các bước còn lại. Không ai phải giao lại việc.", tone: "success" as const },
          log: [...t.log, line, "DW làm nốt các bước đang chờ và báo kết quả."],
        };
      }),
    }));
  },
  create(input: NewDWInput): string {
    const id = `dw-${Date.now().toString(36)}`;
    const ownerName = input.owner.split(" (")[0];
    const dw: ProactiveDW = {
      id, name: input.name.trim() || TEMPLATES[input.template].name || "DW mới", team: input.team.trim() || TEMPLATES[input.template].team || "Chưa có đơn vị",
      owner: input.owner, goal: input.goal.trim() || TEMPLATES[input.template].goal,
      paused: false, trial: true, trialLen: input.trialLen, onboardStep: 5, channels: input.channels,
      tasks: [], flows: templateFlows(input.template),
      people: [{ name: ownerName, role: "Người phụ trách", ask: true, assign: true, comment: true, locked: true }],
      rhythms: (Object.keys(input.starts) as StartKind[]).filter(k => input.starts[k]).map((k, i) => ({
        id: `r${i}`, kind: k, when: k === "time" ? "Mỗi sáng 08:30" : k === "event" ? "Có thay đổi" : k === "self" ? "Khi DW tự hẹn" : "3 giờ một lần",
        what: k === "time" ? "Gửi bản tin đầu ngày" : k === "event" ? "Vào việc theo luồng trong Sổ tay" : k === "self" ? "Xem lại việc đang dở" : "Rà nơi DW theo dõi", on: true,
      })),
      autoToday: 0, todayFallback: 0, waitFallback: 0, sample: false,
    };
    commit([...state, dw]);
    return id;
  },
};

export function useProactiveDWs() {
  return useSyncExternalStore(proactiveStore.subscribe, proactiveStore.list, proactiveStore.list);
}

export function statusOf(dw: ProactiveDW): { label: string; chip: string } {
  if (dw.paused) return { label: "Đang tạm dừng", chip: "chip-warning" };
  if (dw.trial) return { label: "Đang chạy thử", chip: "chip-info" };
  return { label: "Đang hoạt động", chip: "chip-success" };
}
export function countsOf(dw: ProactiveDW) {
  if (dw.paused) return { today: 0, waiting: 0 };
  if (dw.tasks.length) return { today: dw.tasks.length, waiting: dw.tasks.filter(t => t.col === "waiting").length };
  return { today: dw.todayFallback, waiting: dw.waitFallback };
}


/* ---------- Proactive như một phần của Nhân sự số (trang /agents/:id, mục Build > Proactive) ---------- */
/** Bốn mức tự quyết. Mức đặt theo loại việc DW sắp làm; năng lực chỉ bật hoặc tắt. */
export type CapLevel = "off" | "suggest" | "report" | "auto";
export const CAP_LEVEL_LABEL: Record<CapLevel, { name: string; desc: string }> = {
  off: { name: "Tắt", desc: "DW không tự làm loại việc này" },
  suggest: { name: "Đề xuất", desc: "DW soạn sẵn và nêu lý do, con người duyệt rồi DW mới làm" },
  report: { name: "Làm rồi báo", desc: "DW làm ngay rồi báo lại, người nhận hoàn tác được" },
  auto: { name: "Tự làm", desc: "DW tự làm trong phạm vi đã cấp, chỉ ghi log" },
};
export type CapId = "plan" | "goal" | "propose" | "switch" | "flex" | "people" | "reach" | "route" | "scan" | "learn";
export type Capability = { id: CapId; no: number; name: string; does: string; limit: string };
export const CAP_GROUPS: { id: string; name: string; desc: string; caps: Capability[] }[] = [
  {
    id: "intake", name: "Nhận việc", desc: "Được giao việc thì DW nêu cách làm nên chọn và tự chia thành plan.",
    caps: [
      { id: "propose", no: 1, name: "Đề xuất khi nhận nhiệm vụ", does: "Trước khi làm, đưa 2 đến 3 cách làm kèm cách nó khuyên chọn.", limit: "Việc đơn giản, rủi ro thấp thì làm luôn, không hỏi." },
      { id: "plan", no: 2, name: "Tự lên plan", does: "Nhận một mục tiêu, tự chia bước và đánh dấu bước nào cần duyệt.", limit: "Bước gửi ra ngoài, không đảo ngược được hoặc liên quan tới tiền luôn cần duyệt." },
    ],
  },
  {
    id: "work", name: "Làm việc", desc: "DW tự chọn việc tiếp theo và giữ cho việc chạy, kể cả khi một bước bị vướng.",
    caps: [
      { id: "goal", no: 3, name: "Làm theo mục tiêu hoặc theo nguồn lực của DW", does: "Tự chọn việc tiếp theo dựa trên mục tiêu được giao và Co-run, Tri thức, kết nối, kỹ năng nó có.", limit: "Mục tiêu phải có tiêu chí xong, thời hạn và ngân sách lượt chạy." },
      { id: "switch", no: 4, name: "Tự sang việc khác khi một việc gặp vấn đề", does: "Bước đang chờ người hoặc lỗi công cụ thì để đó, làm bước không phụ thuộc rồi quay lại.", limit: "Chỉ bỏ qua khi bước sau không cần kết quả bước trước." },
      { id: "flex", no: 5, name: "Làm theo Co-run nhưng linh hoạt để xong việc", does: "Khi luồng không khớp tình huống thật, đề xuất đổi, thêm hoặc bỏ bước và hỏi lại người giao việc.", limit: "Bước cần duyệt trong Co-run không được bỏ. Không sửa Co-run gốc." },
      { id: "scan", no: 6, name: "Tự rà kết nối để báo cáo hoặc gợi ý", does: "Ngoài Trigger, tự xem các hệ thống đã kết nối và chỉ lên tiếng khi có điều đáng nói.", limit: "Chỉ đọc. Muốn hành động theo gợi ý thì đi qua bước duyệt." },
    ],
  },
  {
    id: "people", name: "Phối hợp với người", desc: "DW biết tìm ai cho việc gì và không dừng lại sau một lần nhắn.",
    caps: [
      { id: "people", no: 7, name: "Biết ai là Lead, ai là người làm việc cùng", does: "Với mỗi việc, biết ai giao, ai duyệt, ai cần hỏi, ai chỉ cần báo, và chọn đúng người.", limit: "Người ngoài danh sách nhờ việc thì DW từ chối hoặc hỏi lại Lead." },
      { id: "reach", no: 8, name: "Chủ động liên lạc với Lead và người liên quan", does: "Tự báo tiến độ theo plan, báo ngay khi có sự cố, tự xin duyệt.", limit: "Chỉ liên lạc người trong danh sách. Tin luôn ghi rõ người gửi là DW." },
      { id: "route", no: 9, name: "Thử mọi hướng được phép để đạt mục tiêu", does: "Quá thời gian chờ mà chưa ai trả lời thì đổi kênh, nhắc lại, báo lên theo tuyến trong Co-run.", limit: "Hết tuyến thì dừng và báo người giao việc. Không có lời duyệt thì không làm." },
    ],
  },
  {
    id: "learn", name: "Rút kinh nghiệm", desc: "DW ghi nhận góp ý của đúng người và làm khác đi từ lần sau.",
    caps: [
      { id: "learn", no: 10, name: "Tự cải thiện khi Lead hoặc người quản lý góp ý", does: "Ghi nhận góp ý, áp dụng cho các lần sau và đề xuất sửa cách làm của chính nó.", limit: "Thay đổi về quyền, mục tiêu, tuyến báo lên phải được duyệt. Xem lại và xoá được." },
    ],
  },
];
const START_CAPS = Object.fromEntries(CAP_GROUPS.flatMap(g => g.caps.map(c => [c.id, true]))) as Record<CapId, boolean>;
/** Năm loại việc. Mức khởi đầu là đề xuất của người soạn prototype. `locked`: Luôn cần người duyệt, không nâng được. */
export type ActKind = "lookup" | "internal" | "write" | "external" | "commit";
export const ACT_KINDS: { id: ActKind; name: string; eg: string; start: CapLevel; locked?: boolean; note?: string }[] = [
  { id: "lookup", name: "Tra cứu", eg: "Đọc ERP, lịch, hộp thư, Knowledge", start: "auto" },
  { id: "internal", name: "Nhắn nội bộ", eg: "Nhắc Lead, báo tiến độ, hỏi lại người giao việc", start: "report" },
  { id: "write", name: "Ghi hệ thống", eg: "Đặt lịch họp nội bộ, cập nhật bảng theo dõi", start: "report", note: "Thao tác không đảo ngược được thì luôn cần duyệt." },
  { id: "external", name: "Gửi ra ngoài công ty", eg: "Email cho nhà cung cấp, khách hàng, đối tác", start: "suggest", locked: true },
  { id: "commit", name: "Cam kết thay người", eg: "Nhận lời họp thay Lead, hứa ngày giao, xác nhận thay người khác", start: "suggest", locked: true },
];
export const MUST_APPROVE = ["Gửi ra ngoài công ty", "Liên quan tới tiền", "Không đảo ngược được", "Cam kết thay người khác"];
const START_ACTS = Object.fromEntries(ACT_KINDS.map(a => [a.id, a.start])) as Record<ActKind, CapLevel>;

export type AgentProactive = {
  on: boolean; template: TemplateId; trialLen: string; trial: boolean;
  starts: Record<StartKind, boolean>; ask: WhoRule; assign: WhoRule; comment: WhoRule;
  /** Năng lực chỉ bật hoặc tắt. Mức tự quyết đặt theo loại việc. */
  caps: Record<CapId, boolean>; acts: Record<ActKind, CapLevel>; dailyCap: number;
  /** Chạy thử: DW vẫn thức và cân nhắc, chỉ ghi điều định làm, không gửi và không ghi hệ thống. */
  dryRun: boolean;
  /** Chạy ngầm: DW tự thức theo nhịp để rà và theo việc. Mỗi lượt trừ credit của Space. */
  bg: boolean; scanEvery: ScanEvery; workHours: boolean;
};
export type ScanEvery = "30m" | "1h" | "4h" | "1d";
export const SCAN_EVERY: Record<ScanEvery, { name: string; minutes: number }> = {
  "30m": { name: "30 phút một lần", minutes: 30 },
  "1h": { name: "1 giờ một lần", minutes: 60 },
  "4h": { name: "4 giờ một lần", minutes: 240 },
  "1d": { name: "Mỗi ngày một lần", minutes: 1440 },
};
/** Các giờ DW tự thức trong một ngày, tính bằng phút từ 00:00. Giờ làm việc: 08:00 đến 18:00. */
export function bgRunTimes(every: ScanEvery, workHours: boolean): number[] {
  const step = SCAN_EVERY[every].minutes;
  if (every === "1d") return [8 * 60];
  const [from, to] = workHours ? [8 * 60, 18 * 60] : [0, 24 * 60];
  const out: number[] = [];
  for (let m = from; m < to; m += step) out.push(m);
  return out;
}
const AKEY = "proactive-agent:v3";
const DEFAULT_CFG: AgentProactive = {
  on: false, template: "blank", trialLen: "2 tuần", trial: true,
  starts: { time: true, event: true, self: true, scan: true }, ask: "scope", assign: "pick", comment: "owner",
  caps: START_CAPS, acts: START_ACTS, dailyCap: 5, dryRun: false, bg: true, scanEvery: "4h", workHours: true,
};
function loadAgents(): Record<string, AgentProactive> {
  try {
    const raw = sessionStorage.getItem(AKEY);
    if (raw) return JSON.parse(raw) as Record<string, AgentProactive>;
  } catch { /* ignore */ }
  // Một DW bật sẵn để danh sách có ví dụ.
  return { "procurement-agent": { ...DEFAULT_CFG, on: true, trial: false, template: "buy" } };
}
let agentCfg = loadAgents();
const agentListeners = new Set<() => void>();
export const proactiveAgentStore = {
  subscribe(l: () => void) { agentListeners.add(l); return () => { agentListeners.delete(l); }; },
  all: () => agentCfg,
  get(agentId: string, agentName = ""): AgentProactive {
    if (agentCfg[agentId]) return { ...DEFAULT_CFG, ...agentCfg[agentId] };
    const best = suggestTemplates(agentName, 1)[0];
    return { ...DEFAULT_CFG, template: best?.hits.length ? best.id : "blank" };
  },
  set(agentId: string, agentName: string, p: Partial<AgentProactive>) {
    agentCfg = { ...agentCfg, [agentId]: { ...proactiveAgentStore.get(agentId, agentName), ...p } };
    try { sessionStorage.setItem(AKEY, JSON.stringify(agentCfg)); } catch { /* ignore */ }
    agentListeners.forEach(l => l());
  },
};
export function useProactiveAgents() {
  return useSyncExternalStore(proactiveAgentStore.subscribe, proactiveAgentStore.all, proactiveAgentStore.all);
}

/* ---------- Co-run liên kết với DW (thay cho Sổ tay): DW chọn Co-run đã tạo ở menu Co-run ---------- */
export type CorunWhen = "chat" | StartKind;
export const CORUN_WHEN_LABEL: Record<CorunWhen, string> = {
  chat: "Khi có người yêu cầu", time: "Đến giờ", event: "Có chuyện xảy ra", self: "Tự hẹn quay lại", scan: "Tự đi rà",
};
export type CorunLink = { corunId: string; when: CorunWhen };
const CKEY = "dw-corun-links:v1";
function loadLinks(): Record<string, CorunLink[]> {
  try {
    const raw = sessionStorage.getItem(CKEY);
    if (raw) return JSON.parse(raw) as Record<string, CorunLink[]>;
  } catch { /* ignore */ }
  return { "procurement-agent": [{ corunId: "qt-procure", when: "chat" }, { corunId: "qt-invoice", when: "event" }] };
}
let corunLinks = loadLinks();
const corunListeners = new Set<() => void>();
const EMPTY_LINKS: CorunLink[] = [];
function commitLinks(next: Record<string, CorunLink[]>) {
  corunLinks = next;
  try { sessionStorage.setItem(CKEY, JSON.stringify(corunLinks)); } catch { /* ignore */ }
  corunListeners.forEach(l => l());
}
export const corunLinkStore = {
  subscribe(l: () => void) { corunListeners.add(l); return () => { corunListeners.delete(l); }; },
  all: () => corunLinks,
  list: (agentId: string) => corunLinks[agentId] ?? EMPTY_LINKS,
  setLinked(agentId: string, corunIds: string[]) {
    const cur = corunLinkStore.list(agentId);
    commitLinks({ ...corunLinks, [agentId]: corunIds.map(id => cur.find(l => l.corunId === id) ?? { corunId: id, when: "chat" as CorunWhen }) });
  },
  setWhen(agentId: string, corunId: string, when: CorunWhen) {
    commitLinks({ ...corunLinks, [agentId]: corunLinkStore.list(agentId).map(l => (l.corunId === corunId ? { ...l, when } : l)) });
  },
  unlink(agentId: string, corunId: string) {
    commitLinks({ ...corunLinks, [agentId]: corunLinkStore.list(agentId).filter(l => l.corunId !== corunId) });
  },
};
export function useCorunLinks(agentId: string) {
  useSyncExternalStore(corunLinkStore.subscribe, corunLinkStore.all, corunLinkStore.all);
  return corunLinkStore.list(agentId);
}
