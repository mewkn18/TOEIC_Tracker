// Lộ trình học. Mỗi tuần 6 ngày (thứ 2 - thứ 7), chủ nhật nghỉ hoặc học bù.
// Mỗi ngày: [bài nghe, bài đọc]. Từ vựng tự thêm theo chủ đề của tuần.
// Ngày làm đề: { test, fix }. Sửa nội dung xong nhớ tăng SCHEMA_VERSION trong schema.js.
import { addDays } from "./util.js";

export const PHASES = [
  { n: 1, name: "Nền tảng", weeks: "0-9", target: 550 },
  { n: 2, name: "Tăng tốc", weeks: "10-19", target: 720 },
  { n: 3, name: "Về đích", weeks: "20-28", target: 850 },
];

const T = (test, fix) => ({ test, fix });

export const WEEKS = [
  { w: 0, p: 1, start: "2026-12-24", focus: "Khởi động và đo điểm xuất phát", topic: "Văn phòng", days: [
    ["Ôn Part 1: nghe lại bài 1, 2, chép chính tả 10 câu tả tranh", "Ôn từ loại: vị trí danh, động, tính, trạng từ + 20 câu"],
    ["Part 1: bẫy từ đồng âm, câu bị động tiếp diễn (is being)", "Hòa hợp chủ ngữ - động từ + 20 câu"],
    T("Đề đầu vào: 1 đề đầy đủ, bấm giờ 120 phút", "Ghi điểm Listening, Reading riêng và đếm số câu sai từng Part")] },
  { w: 1, p: 1, start: "2026-12-28", focus: "Part 2 cơ bản + thì động từ", topic: "Văn phòng và thiết bị", days: [
    ["Part 2: câu hỏi Who, Where, When", "Thì hiện tại đơn, tiếp diễn, hoàn thành"],
    ["Part 2: câu hỏi What, Which, Why, How", "Thì quá khứ và quá khứ hoàn thành"],
    ["Part 2: câu hỏi Yes/No và đáp án gián tiếp", "Thì tương lai, dấu hiệu thời gian hay gặp"],
    ["Part 2: câu hỏi lựa chọn (A or B)", "Câu bị động các thì"],
    ["Part 2: 25 câu bấm giờ, chép lại câu sai", "Part 5: 30 câu trộn thì, từ loại, bị động"],
    ["Part 1 + 2: 31 câu liền mạch", "Chữa Part 5, ghi sổ lỗi"]] },
  { w: 2, p: 1, start: "2027-01-04", focus: "Part 2 bẫy + động từ dạng khác", topic: "Tuyển dụng và nhân sự", days: [
    ["Part 2: câu đề nghị, yêu cầu, lời mời", "To V và V-ing sau động từ"],
    ["Part 2: câu trần thuật, câu hỏi đuôi", "Phân từ V-ing/V-ed làm tính từ"],
    ["Part 2: bẫy lặp âm, bẫy cùng chủ đề", "Động từ khuyết thiếu, câu mệnh lệnh"],
    ["Part 3: làm quen, đọc trước câu hỏi", "Đại từ: chủ ngữ, tân ngữ, sở hữu, phản thân"],
    ["Part 2: 25 câu giọng Anh và Úc", "Part 5: 30 câu bấm giờ 15 phút"],
    ["Chép chính tả 10 câu Part 2 sai", "Chữa bài, tổng hợp lỗi tuần 1-2"]] },
  { w: 3, p: 1, start: "2027-01-11", focus: "Part 3 cơ bản + nối câu", topic: "Mua bán và đơn hàng", days: [
    ["Part 3: câu hỏi nơi chốn, nghề nghiệp, chủ đề", "Liên từ and, but, so, because, although"],
    ["Part 3: câu hỏi chi tiết, từ đồng nghĩa trong đáp án", "Phân biệt liên từ, giới từ, trạng từ nối"],
    ["Part 3: câu hỏi việc sẽ làm tiếp theo", "Mệnh đề quan hệ who, which, that, whose"],
    ["Part 3: 4 đoạn hội thoại bấm giờ", "Rút gọn mệnh đề quan hệ"],
    ["Part 3: hội thoại 3 người", "Part 5: 30 câu liên từ và mệnh đề quan hệ"],
    ["Nghe lại, nói nhại 3 đoạn Part 3", "Chữa bài, ghi sổ lỗi"]] },
  { w: 4, p: 1, start: "2027-01-18", focus: "Part 3 có bảng biểu + Part 6", topic: "Vận chuyển và kho", days: [
    ["Part 3: câu hỏi ý định người nói", "Giới từ thời gian, nơi chốn"],
    ["Part 3: hội thoại kèm bảng, biểu đồ", "Giới từ đi với danh từ, tính từ, động từ"],
    ["Part 3: 6 đoạn bấm giờ", "Part 6: chọn thì và từ nối theo mạch đoạn"],
    ["Part 2 + 3: 40 câu liền mạch", "Part 6: chọn câu điền vào đoạn"],
    ["Part 3: giọng Anh và Úc", "Part 6: 4 đoạn bấm giờ 10 phút"],
    ["Chép chính tả 1 đoạn Part 3 khó nhất", "Chữa Part 5, 6, ghi sổ lỗi"]] },
  { w: 5, p: 1, start: "2027-01-25", focus: "Part 4 cơ bản + Part 7 đoạn đơn", topic: "Quảng cáo và khách hàng", days: [
    ["Part 4: tin nhắn thoại", "Part 7: email, thư, đọc lướt tìm ý chính"],
    ["Part 4: thông báo ở sân bay, cửa hàng", "Part 7: thông báo, quảng cáo, tìm chi tiết"],
    ["Part 4: quảng cáo, giới thiệu người", "Part 7: tin nhắn, hội thoại chat"],
    ["Part 4: bài nói có bảng biểu", "So sánh hơn, nhất, bằng"],
    ["Part 4: 5 bài bấm giờ", "Part 7: 5 bài đoạn đơn bấm giờ"],
    ["Mini test Listening 50 câu", "Mini test Reading 50 câu + chữa"]] },
  { w: 6, p: 1, start: "2027-02-01", focus: "Tuần Tết: học nhẹ, giữ nhịp", topic: "Ôn lại, không học từ mới", light: true, days: [
    ["Part 4: 3 bài, nghe chậm rồi nghe thường", "Câu điều kiện loại 1, 2, 3"],
    ["Part 3: 3 đoạn đã sai", "Part 5: 20 câu ôn tổng hợp"],
    ["Nghe lại 15 phút bài cũ", "Đọc 1 bài Part 7"],
    ["Nghe lại 15 phút bài cũ", "Đọc lại sổ lỗi"],
    ["Nghỉ Tết, chỉ ôn thẻ từ", "Nghỉ Tết"],
    ["Nghỉ Tết (mùng 1)", "Nghỉ Tết"]] },
  { w: 7, p: 1, start: "2027-02-08", focus: "Lấy lại nhịp sau Tết", topic: "Ôn lại, không học từ mới", light: true, days: [
    ["Nghỉ Tết, nghe 1 bài nếu rảnh", "Nghỉ Tết"],
    ["Nghe lại 15 phút bài cũ", "Đọc 1 bài Part 7"],
    ["Part 1 + 2: 31 câu", "Part 5: 30 câu"],
    ["Part 3: 5 đoạn", "Part 6: 2 đoạn + Part 7: 2 bài"],
    ["Part 4: 4 bài", "Part 7: 4 bài đoạn đơn"],
    ["Nói nhại 2 bài Part 4", "Chữa bài, ghi sổ lỗi"]] },
  { w: 8, p: 1, start: "2027-02-15", focus: "Part 7 đoạn kép + hoàn thiện nền", topic: "Họp hành và dự án", days: [
    ["Part 4: câu hỏi ý định, suy luận", "Part 7: đoạn kép, nối thông tin 2 bài"],
    ["Part 3 + 4: 30 câu liền mạch", "Part 7: đoạn ba"],
    ["Part 2: 25 câu + chép câu sai", "Part 7: câu hỏi NOT/TRUE"],
    ["Part 3: 8 đoạn bấm giờ", "Part 5: 30 câu trong 12 phút"],
    ["Part 4: 7 bài bấm giờ", "Part 6 + 7: 40 phút bấm giờ"],
    ["Nghe lại toàn bộ câu sai trong tuần", "Ôn 3 điểm ngữ pháp sai nhiều nhất"]] },
  { w: 9, p: 1, start: "2027-02-22", focus: "Mốc 550", topic: "Ôn từ giai đoạn 1", days: [
    ["Luyện Part nghe sai nhiều nhất", "Luyện Part đọc sai nhiều nhất"],
    ["Listening đủ 100 câu", "Chữa Listening vừa làm"],
    ["Nói nhại các đoạn sai", "Reading đủ 100 câu, 75 phút"],
    ["Part 1 + 2 nhẹ nhàng", "Chữa Reading vừa làm"],
    ["Nghe nhẹ 30 phút", "Rà sổ lỗi"],
    T("Đề mốc 550: đủ 200 câu, 120 phút", "Ghi điểm, đếm câu sai từng Part, chọn 2 Part yếu nhất")] },

  { w: 10, p: 2, start: "2027-03-01", focus: "Part 5 chọn từ + Part 3 suy luận", topic: "Hợp đồng và pháp lý", days: [
    ["Part 3: câu hỏi suy luận, ngụ ý", "Part 5: từ gần nghĩa hay nhầm"],
    ["Part 3: bắt cụm diễn đạt lại (paraphrase)", "Part 5: cụm động từ + danh từ cố định"],
    ["Part 3: 13 đoạn liền mạch", "Part 5: cụm tính từ + giới từ"],
    ["Part 2: câu trả lời gián tiếp khó", "Part 5: 30 câu trong 11 phút"],
    ["Part 3: tốc độ nhanh", "Part 6: 4 đoạn trong 9 phút"],
    ["Chép chính tả 2 đoạn", "Chữa bài, thêm cụm từ vào sổ từ"]] },
  { w: 11, p: 2, start: "2027-03-08", focus: "Part 4 dài + ngữ pháp nâng cao", topic: "Tài chính và ngân hàng", days: [
    ["Part 4: bản tin, dự báo", "Mệnh đề danh từ that, whether, what"],
    ["Part 4: bài phát biểu, họp nội bộ", "Mệnh đề trạng ngữ rút gọn"],
    ["Part 4: 10 bài liền mạch", "Đảo ngữ, câu giả định"],
    ["Part 4: bảng biểu phức tạp", "Lượng từ, danh từ đếm được và không"],
    ["Part 3 + 4: 45 câu", "Part 5: 40 câu ngữ pháp khó"],
    ["Nói nhại 3 bài Part 4", "Chữa bài, ghi sổ lỗi"]] },
  { w: 12, p: 2, start: "2027-03-15", focus: "Tốc độ Part 7", topic: "Du lịch và khách sạn", days: [
    ["Part 1 + 2: 31 câu, mục tiêu sai tối đa 5", "Part 7: 1 phút mỗi câu, đoạn đơn"],
    ["Part 3: 6 đoạn", "Part 7: câu hỏi từ đồng nghĩa trong bài"],
    ["Part 4: 5 bài", "Part 7: chèn câu vào đoạn"],
    ["Part 3: hội thoại 3 người khó", "Part 7: bài báo dài"],
    ["Part 2 + 4: 40 câu", "Part 7: 54 câu trong 55 phút"],
    ["Nghe lại câu sai", "Chữa Part 7, tìm câu chứng cứ cho từng đáp án"]] },
  { w: 13, p: 2, start: "2027-03-22", focus: "Đề luyện số 1", topic: "Sản xuất và chất lượng", days: [
    ["Listening đủ 100 câu", "Part 5: 30 câu trong 10 phút"],
    ["Chữa Listening, chép câu sai", "Part 6: 4 đoạn trong 8 phút"],
    ["Part nghe yếu nhất", "Reading đủ 100 câu, 75 phút"],
    ["Nói nhại 2 đoạn", "Chữa Reading, ghi sổ lỗi"],
    ["Part 3 + 4: 30 câu", "Part 7: đoạn kép, đoạn ba"],
    ["Nghe podcast tiếng Anh 30 phút", "Ôn sổ lỗi 2 tuần"]] },
  { w: 14, p: 2, start: "2027-03-29", focus: "Mốc 650", topic: "Ôn từ tuần 10-13", days: [
    ["Part 2: 50 câu", "Luyện Part đọc yếu nhất"],
    ["Part 3: 10 đoạn", "Part 5: 40 câu"],
    ["Part 4: 8 bài", "Part 7: 30 câu"],
    ["Luyện Part nghe yếu nhất", "Part 6: 4 đoạn"],
    ["Nghe nhẹ 30 phút", "Rà sổ lỗi"],
    T("Đề mốc 650: đủ 200 câu, 120 phút", "Ghi điểm, so từng Part với mốc 550")] },
  { w: 15, p: 2, start: "2027-04-05", focus: "Vá điểm yếu lần 1", topic: "Bất động sản và xây dựng", days: [
    ["Part nghe yếu nhất: học lại cách làm", "Part đọc yếu nhất: học lại cách làm"],
    ["Part nghe yếu nhất: 30 câu", "Part đọc yếu nhất: 30 câu"],
    ["Part nghe yếu nhì: 30 câu", "Part đọc yếu nhì: 30 câu"],
    ["Part 3 + 4: chỉ nghe 1 lần", "Part 7: đoạn ba, 4 bộ"],
    ["Listening 50 câu trộn", "Reading 50 câu trong 35 phút"],
    ["Chép chính tả 2 đoạn", "Chữa bài, cập nhật sổ lỗi"]] },
  { w: 16, p: 2, start: "2027-04-12", focus: "Đề luyện số 2", topic: "Công nghệ thông tin", days: [
    ["Listening đủ 100 câu", "Part 5: từ loại và chọn từ khó"],
    ["Chữa Listening, nói nhại câu sai", "Part 6: chọn câu điền khó"],
    ["Part 2: câu trả lời gián tiếp", "Reading đủ 100 câu, 75 phút"],
    ["Part 4: 6 bài khó", "Chữa Reading, tìm câu chứng cứ"],
    ["Part 3: 8 đoạn khó", "Part 7: 40 câu trong 40 phút"],
    ["Nghe podcast 30 phút", "Ôn cụm từ cố định"]] },
  { w: 17, p: 2, start: "2027-04-19", focus: "Nghe không cần dịch + đọc nhanh", topic: "Y tế và bảo hiểm", days: [
    ["Nghe chủ động: tóm tắt 5 đoạn bằng tiếng Anh", "Part 7: đọc câu hỏi trước hay sau, chọn cách hợp mình"],
    ["Part 3: tốc độ 1.1 lần", "Part 5: 30 câu trong 9 phút"],
    ["Part 4: tốc độ 1.1 lần", "Part 7: suy luận"],
    ["Part 1 + 2: 31 câu, mục tiêu sai tối đa 3", "Part 6 + 7: 70 câu trong 65 phút"],
    ["Listening 60 câu trộn", "Part 7: bài báo, đánh giá sản phẩm"],
    ["Nghe lại câu sai", "Chữa bài, ghi sổ lỗi"]] },
  { w: 18, p: 2, start: "2027-04-26", focus: "Đề luyện số 3 (có nghỉ lễ 30/4, 1/5)", topic: "Sự kiện và giải trí", days: [
    ["Listening đủ 100 câu", "Chữa Listening"],
    ["Part nghe yếu nhất", "Reading đủ 100 câu, 73 phút"],
    ["Nói nhại 3 đoạn", "Chữa Reading"],
    ["Part 3 + 4: 40 câu", "Part 5 + 6: 46 câu trong 18 phút"],
    ["Nghỉ lễ, nghe nhẹ", "Nghỉ lễ, chỉ ôn thẻ từ"],
    ["Nghỉ lễ, nghe nhẹ", "Đọc lại sổ lỗi"]] },
  { w: 19, p: 2, start: "2027-05-03", focus: "Mốc 720", topic: "Ôn từ giai đoạn 2", days: [
    ["Part 2: 50 câu", "Part 5: 60 câu"],
    ["Part 3: 13 đoạn", "Part 7: đoạn kép, đoạn ba"],
    ["Part 4: 10 bài", "Part 6: 4 đoạn + Part 7: 20 câu"],
    ["Luyện Part nghe yếu nhất", "Luyện Part đọc yếu nhất"],
    ["Nghe nhẹ 30 phút", "Rà sổ lỗi"],
    T("Đề mốc 720: đủ 200 câu, 120 phút", "Ghi điểm, chọn 2 Part cần vá cho giai đoạn 3")] },

  { w: 20, p: 3, start: "2027-05-10", focus: "Vá điểm yếu lần 2", topic: "Kinh doanh nâng cao", days: [
    ["Part nghe yếu nhất: 40 câu", "Part đọc yếu nhất: 40 câu"],
    ["Part nghe yếu nhì: 40 câu", "Part đọc yếu nhì: 40 câu"],
    ["Part 3: câu hỏi ý định, 20 câu", "Part 5: bẫy từ loại nâng cao"],
    ["Part 4: suy luận, 20 câu", "Part 7: bài khó, tìm chứng cứ"],
    ["Listening 60 câu trộn", "Reading 60 câu trong 42 phút"],
    ["Chép chính tả 2 đoạn khó", "Chữa bài, cập nhật sổ lỗi"]] },
  { w: 21, p: 3, start: "2027-05-17", focus: "Đề khó số 1", topic: "Báo cáo và phân tích", days: [
    ["Listening đủ 100 câu, đề khó", "Part 5: 30 câu trong 9 phút"],
    ["Chữa kỹ Listening", "Part 6: 4 đoạn trong 8 phút"],
    ["Nói nhại câu sai", "Reading đủ 100 câu, 72 phút"],
    ["Part 3: 13 đoạn tốc độ 1.15", "Chữa kỹ Reading"],
    ["Part 4: 10 bài tốc độ 1.15", "Part 7: 54 câu trong 50 phút"],
    ["Nghe lại câu sai", "Ôn cụm từ, từ gần nghĩa"]] },
  { w: 22, p: 3, start: "2027-05-24", focus: "Đề khó số 2 + chọn ngày thi", topic: "Môi trường và năng lượng", days: [
    ["Listening đủ 100 câu, đề khó", "Xem lịch thi và hạn nộp chứng chỉ, chọn ngày thi"],
    ["Chữa kỹ Listening", "Part 5 + 6: 46 câu trong 17 phút"],
    ["Part 2: 50 câu khó", "Reading đủ 100 câu, 72 phút"],
    ["Part 4: bảng biểu khó", "Chữa kỹ Reading"],
    ["Part 3: hội thoại 3 người", "Part 7: đoạn ba, 5 bộ"],
    ["Nghe podcast 30 phút", "Ôn sổ lỗi, xóa lỗi đã nắm chắc"]] },
  { w: 23, p: 3, start: "2027-05-31", focus: "Đề khó số 3", topic: "Ẩm thực và bán lẻ", days: [
    ["Listening đủ 100 câu, đề khó", "Part 5: từ hiếm và cụm cố định"],
    ["Chữa kỹ Listening", "Part 6: câu điền khó"],
    ["Part nghe yếu nhất", "Reading đủ 100 câu, 70 phút"],
    ["Nói nhại 3 đoạn", "Chữa kỹ Reading"],
    ["Part 3 + 4: 69 câu liền mạch", "Part 7: câu suy luận khó"],
    ["Nghe lại câu sai", "Chữa bài, ghi sổ lỗi"]] },
  { w: 24, p: 3, start: "2027-06-07", focus: "Mốc 790", topic: "Ôn từ tuần 20-23", days: [
    ["Part 1 + 2: 31 câu, mục tiêu sai tối đa 2", "Part 5: 60 câu"],
    ["Part 3: 13 đoạn", "Part 7: 54 câu"],
    ["Part 4: 10 bài", "Part 6: 4 đoạn"],
    ["Luyện Part nghe yếu nhất", "Luyện Part đọc yếu nhất"],
    ["Nghe nhẹ 30 phút", "Rà sổ lỗi"],
    T("Đề mốc 790: đủ 200 câu, 120 phút", "Ghi điểm, chốt danh sách lỗi cần xóa")] },
  { w: 25, p: 3, start: "2027-06-14", focus: "Xóa lỗi còn lại", topic: "Ôn từ hay quên nhất", days: [
    ["20 câu nghe sai nhiều lần", "20 câu đọc sai nhiều lần"],
    ["Part nghe yếu nhất: 40 câu", "Part đọc yếu nhất: 40 câu"],
    ["Listening đủ 100 câu", "Chữa Listening"],
    ["Nói nhại câu sai", "Reading đủ 100 câu, 70 phút"],
    ["Part 3 + 4: 45 câu", "Chữa Reading"],
    ["Nghe podcast 30 phút", "Ôn toàn bộ ngữ pháp trong sổ lỗi"]] },
  { w: 26, p: 3, start: "2027-06-21", focus: "Thi mô phỏng lần 1", topic: "Ôn từ hay quên nhất", days: [
    ["Listening 50 câu trộn", "Reading 50 câu trộn"],
    T("Mô phỏng 1: đúng giờ thi thật, không tạm dừng", "Ghi điểm và cảm giác hụt giờ ở đâu"),
    ["Chữa Listening bài mô phỏng", "Chữa Reading bài mô phỏng"],
    ["Luyện 2 dạng nghe sai", "Luyện 2 dạng đọc sai"],
    ["Part 3 + 4: 40 câu", "Part 5 + 6: 46 câu trong 17 phút"],
    ["Nghe lại câu sai", "Chốt cách chia giờ Reading"]] },
  { w: 27, p: 3, start: "2027-06-28", focus: "Thi mô phỏng lần 2", topic: "Ôn từ hay quên nhất", days: [
    ["Listening 50 câu trộn", "Reading 50 câu trộn"],
    T("Mô phỏng 2: đúng giờ thi thật, không tạm dừng", "Ghi điểm, chỉ chữa câu sai do bất cẩn"),
    ["Chữa Listening bài mô phỏng", "Chữa Reading bài mô phỏng"],
    ["Part 2: 25 câu", "Part 5: 30 câu trong 9 phút"],
    ["Part 3 + 4: 30 câu", "Part 7: 25 câu"],
    ["Nghe nhẹ", "Đọc lại sổ lỗi"]] },
  { w: 28, p: 3, start: "2027-07-05", focus: "Tuần thi", topic: "Ôn thẻ đến hạn", light: true, days: [
    ["Listening 50 câu", "Part 5: 30 câu"],
    ["Part 2: 25 câu", "Part 7: 3 bài"],
    ["Part 3 + 4: 20 câu", "Đọc lại sổ lỗi"],
    ["Nghe nhẹ 20 phút", "Chuẩn bị giấy tờ, xem đường đến điểm thi"],
    ["Nghỉ, ngủ sớm", "Không học bài mới"],
    ["Ngày thi dự kiến (đổi theo lịch bạn đăng ký)", "Ghi điểm khi có kết quả"]] },
];

export function planRows() {
  const rows = [];
  for (const wk of WEEKS) {
    const scale = wk.light ? 0.5 : 1;
    wk.days.forEach((d, i) => {
      const add = (n, skill, title, minutes) => rows.push({
        id: `w${String(wk.w).padStart(2, "0")}d${i + 1}t${n}`,
        phase: wk.p, week: wk.w, day: addDays(wk.start, i), skill, title, minutes,

        done: false,
      });
      if (Array.isArray(d)) {
        add(1, "listening", d[0], 80 * scale);
        add(2, "reading", d[1], 100 * scale);
        const noNew = wk.light || /^Ôn/.test(wk.topic);
        add(3, "vocab", i === wk.days.length - 1 && !noNew ? `Ôn từ cả tuần: ${wk.topic}`
          : noNew ? "Ôn thẻ từ đến hạn" : `20 từ mới: ${wk.topic} + ôn thẻ đến hạn`, noNew ? 30 : 45);
      } else {
        add(1, "test", d.test, 120);
        add(2, "review", d.fix, 90);
        add(3, "vocab", "Ôn thẻ từ đến hạn", 20);
      }
    });
  }
  return rows;
}
