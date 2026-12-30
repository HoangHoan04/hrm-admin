# Nối hợp đồng điện tử

HRM không tự ký hợp đồng. Hợp đồng lao động điện tử phải ký tại nhà cung cấp eContract có phép, nhà cung cấp đẩy lên nền tảng của Nhà nước để lấy mã định danh. HRM làm bốn việc: tạo file PDF từ mẫu, gửi cho nhà cung cấp, nhận kết quả, lưu bản đã ký và mã định danh.

Mỗi nhà cung cấp có API riêng, nên HRM gọi theo một khuôn chung mô tả dưới đây. Bạn (hoặc nhà cung cấp) viết một dịch vụ nhỏ đứng giữa, nhận khuôn này và gọi API của họ. Đổi nhà cung cấp thì chỉ đổi dịch vụ đó.

## Khai báo

Vào **Nhân sự > Ký hợp đồng điện tử**, điền:

- Địa chỉ API: địa chỉ dịch vụ đứng giữa, phải là `https`.
- Khóa API: HRM gửi ở header `Authorization: Bearer <khóa>`.
- Khóa kiểm tra thông báo: hai bên dùng chung để ký thông báo gửi về.

Hai khóa được mã hóa khi lưu.

## HRM gọi sang

`POST {Địa chỉ API}/contracts`

```json
{
  "reference": "mã hợp đồng trong HRM",
  "code": "HD-2026-01",
  "title": "Hợp đồng lao động HD-2026-01",
  "fileName": "HD-2026-01.pdf",
  "contentBase64": "...",
  "signers": [
    { "role": "EMPLOYER", "name": "...", "email": "...", "phone": "...", "taxCode": "..." },
    { "role": "EMPLOYEE", "name": "...", "email": "...", "phone": "...", "identityNumber": "..." }
  ]
}
```

Trả về `{ "id": "mã phía nhà cung cấp", "signUrl": "https://..." }`.

`GET {Địa chỉ API}/contracts/{id}` trả về cùng dạng với thông báo ở mục sau. HRM gọi khi bấm **Hỏi kết quả**.

## Nhà cung cấp báo về

`POST https://<địa chỉ HRM>/api/v1/e-contract/webhook`

```json
{
  "id": "mã phía nhà cung cấp",
  "status": "SIGNED",
  "signedAt": "2026-12-30T08:00:00Z",
  "nationalId": "A012345678901",
  "signedFileUrl": "https://...",
  "message": ""
}
```

- `status`: `SENT`, `PARTIAL` (một bên đã ký), `SIGNED`, `DECLINED`, `EXPIRED`, `FAILED`.
- `nationalId`: 13 ký tự, gồm một chữ cái A, B hoặc C và 12 chữ số. Có thể gửi sau bằng một thông báo khác, vì nền tảng cấp mã trong vòng 24 giờ.
- Bản đã ký gửi bằng `signedFileUrl` hoặc `signedFileBase64`.
- Header `X-Signature` là HMAC-SHA256 của nguyên phần thân, viết dạng hex, khóa là **Khóa kiểm tra thông báo**. Sai chữ ký thì HRM từ chối.

## Khi chưa có nhà cung cấp

Vẫn tải được bản PDF để in và ký tay. Nếu ký điện tử ở nơi khác thì bấm **Ghi mã định danh** để lưu mã vào hợp đồng.
