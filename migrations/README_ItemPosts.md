# Hệ thống Bài đăng Đồ vật (ItemPosts) với Quy trình Duyệt

## Tổng quan

Hệ thống này cho phép người dùng đăng bài về đồ vật (đồ vật hoặc địa điểm) với quy trình duyệt tự động. Sau khi đăng, bài đăng sẽ được ghim lên bản đồ và gửi yêu cầu duyệt đến người kiểm duyệt.

## Cấu trúc Database

### 1. Bảng ItemPosts
Bảng chính lưu thông tin bài đăng với các trường:
- **PostID**: ID bài đăng (Primary Key)
- **UserID**: Người đăng bài
- **Title**: Tiêu đề bài đăng
- **Category**: Danh mục ('Đồ vật' hoặc 'Địa điểm')
- **Condition**: Tình trạng ('Mới', 'Đang sử dụng', 'Đã qua sử dụng', 'Hỏng', 'Khác')
- **Address**: Địa chỉ
- **Latitude/Longitude**: Tọa độ để ghim lên bản đồ
- **ContactEmail**: Email liên hệ
- **ContactPhone**: Số điện thoại liên hệ
- **Description**: Mô tả tình trạng cụ thể
- **ApprovalStatus**: Trạng thái duyệt ('Chờ duyệt', 'Đã duyệt', 'Từ chối')
- **ReviewerID**: Người kiểm duyệt
- **ReviewedAt**: Thời gian duyệt
- **RejectionReason**: Lý do từ chối (nếu có)
- **Status**: Trạng thái bài đăng ('Active', 'Inactive', 'Completed', 'Deleted')

### 2. Bảng PostImages
Lưu nhiều hình ảnh cho mỗi bài đăng:
- **ImageID**: ID hình ảnh
- **PostID**: ID bài đăng (Foreign Key)
- **ImageURL**: URL hoặc path của hình ảnh
- **ImageOrder**: Thứ tự hiển thị
- **IsPrimary**: Đánh dấu ảnh chính

### 3. Bảng PostApprovalRequests
Quản lý yêu cầu duyệt bài:
- **RequestID**: ID yêu cầu
- **PostID**: ID bài đăng
- **RequestedBy**: Người yêu cầu (người đăng)
- **AssignedTo**: Người được gán duyệt (Reviewer)
- **Status**: Trạng thái ('Pending', 'In Review', 'Approved', 'Rejected')
- **Priority**: Độ ưu tiên ('Low', 'Normal', 'High')
- **Notes**: Ghi chú của reviewer

## Quy trình hoạt động

### 1. Người dùng đăng bài
- Người dùng điền form với đầy đủ thông tin
- Hệ thống tạo bản ghi trong `ItemPosts` với `ApprovalStatus = 'Chờ duyệt'`
- Trigger tự động tạo yêu cầu duyệt trong `PostApprovalRequests`

### 2. Hệ thống gửi yêu cầu duyệt
- Tự động tạo record trong `PostApprovalRequests` với `Status = 'Pending'`
- Có thể gửi thông báo đến các Reviewer (cần implement trong code)

### 3. Reviewer duyệt bài
- Reviewer xem danh sách bài chờ duyệt
- Có thể duyệt (Approved) hoặc từ chối (Rejected)
- Khi cập nhật `PostApprovalRequests`, trigger tự động cập nhật `ItemPosts`

### 4. Hiển thị trên bản đồ
- Chỉ hiển thị các bài có `ApprovalStatus = 'Đã duyệt'`
- Icon khác nhau cho 'Đồ vật' và 'Địa điểm'
- Sử dụng `Latitude` và `Longitude` để ghim lên bản đồ

## Cài đặt

### Cách 1: Chạy migration (nếu đã có database)
```bash
mysql -u your_username -p GreenMap_DB < migrations/create_itemposts_tables.sql
```

### Cách 2: Chạy trong file chính (nếu tạo database mới)
File `GreenMap_DB_MySQL.sql` đã bao gồm các bảng này.

## Tạo User Reviewer

Để tạo tài khoản reviewer, bạn có thể:

1. **Tạo thủ công qua SQL:**
```sql
INSERT INTO Users (FullName, DisplayName, Email, Phone, PasswordHash, Role, Status)
VALUES ('Reviewer Name', 'Reviewer', 'reviewer@example.com', '0123456789', 
        '$2b$10$hashed_password_here', 'Reviewer', 'Active');
```

2. **Hoặc cập nhật user hiện có:**
```sql
UPDATE Users SET Role = 'Reviewer' WHERE UserID = ?;
```

## API Endpoints cần implement

### 1. Tạo bài đăng
```
POST /api/posts
Body: {
  title, category, condition, address, latitude, longitude,
  contactEmail, contactPhone, description, images[]
}
```

### 2. Lấy danh sách bài đăng
```
GET /api/posts?status=Đã duyệt&category=Đồ vật
```

### 3. Reviewer - Lấy danh sách chờ duyệt
```
GET /api/posts/pending
```

### 4. Reviewer - Duyệt bài
```
PUT /api/posts/:id/approve
Body: { reviewerID, notes? }
```

### 5. Reviewer - Từ chối bài
```
PUT /api/posts/:id/reject
Body: { reviewerID, rejectionReason }
```

### 6. Lấy bài đăng theo vị trí (cho bản đồ)
```
GET /api/posts/map?lat=...&lng=...&radius=...
```

## Lưu ý

1. **Bảo mật**: Chỉ Reviewer mới có quyền duyệt/từ chối bài
2. **Validation**: Cần validate tất cả các trường trước khi lưu
3. **Images**: Cần xử lý upload và lưu trữ hình ảnh
4. **Notifications**: Có thể tích hợp với bảng Notifications để thông báo
5. **Map Integration**: Cần tích hợp với Google Maps hoặc Mapbox để hiển thị

## Ví dụ Query

### Lấy tất cả bài đăng đã duyệt
```sql
SELECT p.*, u.FullName, u.Email, 
       (SELECT ImageURL FROM PostImages WHERE PostID = p.PostID AND IsPrimary = 1 LIMIT 1) as PrimaryImage
FROM ItemPosts p
JOIN Users u ON p.UserID = u.UserID
WHERE p.ApprovalStatus = 'Đã duyệt' 
  AND p.Status = 'Active'
ORDER BY p.CreatedAt DESC;
```

### Lấy bài chờ duyệt cho Reviewer
```sql
SELECT p.*, u.FullName, u.Email, r.Status as RequestStatus
FROM ItemPosts p
JOIN Users u ON p.UserID = u.UserID
JOIN PostApprovalRequests r ON p.PostID = r.PostID
WHERE p.ApprovalStatus = 'Chờ duyệt'
  AND (r.AssignedTo = ? OR r.AssignedTo IS NULL)
ORDER BY r.RequestedAt ASC;
```

### Lấy bài đăng trong bán kính (cho bản đồ)
```sql
SELECT PostID, Title, Category, Latitude, Longitude, Address
FROM ItemPosts
WHERE ApprovalStatus = 'Đã duyệt'
  AND Status = 'Active'
  AND (
    6371 * acos(
      cos(radians(?)) * cos(radians(Latitude)) *
      cos(radians(Longitude) - radians(?)) +
      sin(radians(?)) * sin(radians(Latitude))
    )
  ) <= ? -- radius in km
ORDER BY CreatedAt DESC;
```

