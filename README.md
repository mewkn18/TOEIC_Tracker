# TOEIC Tracker

App tự học TOEIC cá nhân: lộ trình 28 tuần, đồng hồ học, sổ từ có ôn ngắt quãng, tra từ kèm giọng đọc, điểm thi thử, sổ lỗi sai.

- **Code:** JavaScript, Hono, chạy được trên Vercel và Netlify
- **Database:** Postgres trên Neon (gói miễn phí). Bảng và lộ trình tự tạo ở lần chạy đầu
- **Đăng nhập:** không có tài khoản, chỉ một mã riêng `APP_KEY`, nhập một lần trên mỗi máy

## Đưa lên mạng

1. **GitHub:** tạo repository mới ở chế độ Private, chọn *uploading an existing file*, kéo toàn bộ nội dung thư mục này vào, bấm *Commit changes*.
2. **Neon** (neon.com): tạo project, chọn vùng Singapore. Bấm *Connect*, bật *Connection pooling*, copy chuỗi `postgresql://...`.
3. **Vercel** (vercel.com): *Add New > Project*, chọn repository. Mở *Environment Variables*, thêm `DATABASE_URL` (chuỗi ở bước 2) và `APP_KEY` (mã tự đặt, từ 12 ký tự). Bấm *Deploy*.
   Dùng **Netlify** thì chọn *Add new project > Import an existing project*, thêm hai biến như trên rồi deploy.
4. Mở địa chỉ web vừa có, nhập `APP_KEY`. Vào được trang "Hôm nay" là xong.

Sửa biến môi trường sau khi đã deploy thì phải deploy lại mới có tác dụng.

## Biến môi trường

| Tên | Bắt buộc | Dùng để |
|---|---|---|
| `DATABASE_URL` | Có | Kết nối Neon |
| `APP_KEY` | Có | Mã vào app, từ 12 ký tự |
| `MW_LEARNERS_KEY` | Không | Thêm giọng Mỹ của Merriam-Webster |
| `OXFORD_APP_ID`, `OXFORD_APP_KEY` | Không | Thêm giọng Oxford nếu có key |
| `MYMEMORY_EMAIL` | Không | Tăng hạn mức gợi ý nghĩa tiếng Việt |

## Chạy trên máy

Cần Node.js 20 trở lên. Copy `.env.example` thành `.env`, điền hai biến bắt buộc, rồi:

```
npm install
npm test
npm run dev
```

## Giao diện

Nằm trong `public/`: `app.css` là màu, chữ, bố cục; `js/pages.js` là các trang; `js/words.js` là phần từ vựng; `js/illus.js` là tranh minh họa SVG. Không cần bước build, sửa file rồi đẩy lên GitHub là web tự cập nhật.

Font: Hanken Grotesk, giấy phép SIL OFL (`public/fonts/OFL.txt`).

## Sửa lộ trình

Sửa `src/plan-data.js`, tăng `SCHEMA_VERSION` trong `src/schema.js` lên 1 rồi đẩy lên GitHub. Bài đã tick và ghi chú được giữ nguyên.

Tài liệu đầy đủ (kiến trúc, API, database, lộ trình): `docs/TOEIC-Web-tai-lieu.pdf`.
