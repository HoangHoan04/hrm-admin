<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
  <img src=".github/assets/logo.svg" alt="THOHO HRM" height="72">
</picture>

# THOHO HRM Admin

Trang quản trị của **THOHO HRM**, phân hệ nhân sự trong bộ THOHO ERP, dành cho phòng nhân sự, kế toán lương và quản lý. Trang có tiếng Việt và tiếng Anh.

Viết bằng Angular 21 và NG-ZORRO, gọi API của [thoho-hrm-api](https://github.com/HoangHoan04/hrm-api). Nhân viên dùng ứng dụng [thoho-hrm-mobile](https://github.com/HoangHoan04/hrm-mobile).

## Màn hình

| Nhóm               | Màn hình                                                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Tài khoản          | Đăng nhập bằng mật khẩu, Google hoặc Microsoft, xác thực hai bước, quên mật khẩu qua OTP email, đổi mật khẩu, xem và thu hồi phiên đăng nhập |
| Tổ chức            | Sơ đồ tổ chức, công ty, chi nhánh, phòng ban, bộ phận, chức vụ                                                                               |
| Nhân sự            | Nhân viên, loại hợp đồng, hợp đồng lao động, đánh giá gia hạn, điều chuyển                                                                   |
| Vận hành           | Chuẩn chấm công, bảng chấm công, khiếu nại công, đơn tăng ca, ca làm việc                                                                    |
| Nghỉ phép          | Cấu hình nghỉ, ngày lễ, đơn nghỉ, quỹ phép, lịch nghỉ, báo cáo quỹ phép                                                                      |
| Lương & phúc lợi   | Bảng lương, phụ cấp, tạm ứng, điều chỉnh lương, cấu hình lương                                                                               |
| Tuyển dụng         | Định biên, nguồn tuyển, tiêu chí, mô tả công việc, yêu cầu, kế hoạch, quy trình tuyển, thư mời, ứng viên, lịch phỏng vấn                     |
| Phát triển nhân sự | Kỷ luật; năng lực, chu kỳ đánh giá, KPI, đánh giá 360; khóa học, tài liệu, trắc nghiệm, ghi danh, kết quả, tiến độ                           |
| Tài sản            | Loại tài sản, danh mục tài sản, phiếu tài sản                                                                                                |
| Quy trình duyệt    | Tổng quan, hộp thư duyệt, định nghĩa quy trình, mẫu biểu mẫu                                                                                 |
| Phân quyền         | Vai trò, phân quyền                                                                                                                          |
| Cài đặt hệ thống   | Nhật ký, tỷ lệ bảo hiểm và khấu trừ, trung tâm thông báo, mẫu thông báo, khóa API, webhook, lưu trữ dữ liệu, danh sách IP được phép          |
| Tích hợp           | Trạng thái kết nối, cổng SMS, Zalo OA, nhật ký gửi tin, nhập chấm công từ tệp, xuất tệp lương                                                |
| Báo cáo & tuân thủ | Hợp đồng sắp hết hạn, lịch báo cáo                                                                                                           |

Menu ẩn hiện theo quyền. Thông báo đến tức thời qua SignalR. Nhiều danh sách hỗ trợ nhập và xuất Excel. Người dùng chỉnh được giao diện sáng, tối và bố cục.

## Chạy trên máy

Cần Node.js, Yarn 1.22 và `thoho-hrm-api` đang chạy ở `http://localhost:5036`.

```bash
yarn install
yarn start
```

Trang mở ở <http://localhost:4200>. Tài khoản đầu tiên do máy chủ tạo, xem README của [thoho-hrm-api](https://github.com/HoangHoan04/hrm-api).

| Lệnh                                | Việc                        |
| ----------------------------------- | --------------------------- |
| `yarn build`                        | Đóng gói vào `dist`         |
| `yarn format` / `yarn format:check` | Sửa hoặc kiểm tra định dạng |

## Đưa lên máy chủ

Địa chỉ API nằm trong `src/environments`: `yarn start` dùng `environment.development.ts`, `yarn build` dùng `environment.production.ts`. Bản production gọi `/api/v1` trên cùng tên miền với trang, nên máy chủ web cần chuyển `/api` và `/hubs` sang `thoho-hrm-api`. Nếu API ở tên miền khác, ghi địa chỉ đầy đủ vào `environment.production.ts` trước khi đóng gói. Máy chủ web cần trả `index.html` cho mọi đường dẫn không phải tệp tĩnh, và khi API ở tên miền khác thì `thoho-hrm-api` phải cho phép tên miền của trang trong cấu hình CORS.

Nút đăng nhập Google và Microsoft chỉ hiện khi máy chủ đã bật. Cách khai báo ở README của [thoho-hrm-api](https://github.com/HoangHoan04/hrm-api); địa chỉ quay về là `https://<tên miền của trang>/auth/sso/google/callback` hoặc `.../microsoft/callback`.

## Đa ngôn ngữ

Bản dịch là tệp JSON trong `public/i18n/vi` và `public/i18n/en`. Lệnh `yarn start` và `yarn build` tự tạo lại `manifest.json` để trang biết cần tải tệp nào. Thêm khóa mới thì thêm ở cả hai ngôn ngữ.

## Cấu trúc

```
src/app/
├── core/     # gọi API, đăng nhập, quyền, kiểu dữ liệu, khai báo menu (routes.config.ts)
├── layout/   # khung trang quản trị và trang đăng nhập
├── pages/    # auth, main (mỗi nhóm nghiệp vụ một thư mục), other (trang lỗi)
└── shared/   # bảng, bộ lọc, tải tệp, nhập Excel, nhật ký thao tác
public/i18n/  # bản dịch
docs/         # tài liệu
```

## Tài liệu

| Tệp                                                                | Nội dung                                              |
| ------------------------------------------------------------------ | ----------------------------------------------------- |
| [HDSD.md](docs/HDSD.md) ([PDF](docs/HDSD.pdf))                     | Hướng dẫn sử dụng và công thức tính của toàn hệ thống |
| [production.md](docs/production.md)                                | Triển khai cả ba thành phần API, web, di động         |
| [quan-ly-tai-san-hrm.md](docs/quan-ly-tai-san-hrm.md)              | Nghiệp vụ quản lý tài sản                             |
| [plan.md](docs/plan.md), [plan_v2.md](docs/plan_v2.md)             | Kế hoạch phát triển                                   |
| [Mau_Import_CongTy.xlsx](docs/excel_import/Mau_Import_CongTy.xlsx) | File mẫu nhập công ty                                 |

Các tài liệu này viết ở nhiều thời điểm. Chỗ nào khác README về phiên bản hay cách chạy thì theo README.

## Các phân hệ khác trong bộ THOHO ERP

- Core Platform: [thoho-core-api](https://github.com/HoangHoan04/coreplatform-api), [thoho-core-admin](https://github.com/HoangHoan04/coreplatform-admin)
- CRM: [thoho-crm-api](https://github.com/HoangHoan04/crm-api), [thoho-crm-admin](https://github.com/HoangHoan04/crm-admin), [thoho-crm-mobile](https://github.com/HoangHoan04/crm-mobile)
- WMS: [thoho-wms-api](https://github.com/HoangHoan04/wms-api), [thoho-wms-admin](https://github.com/HoangHoan04/wms-admin)
