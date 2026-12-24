-- notifications
CREATE TABLE IF NOT EXISTS notifications (
id INT AUTO_INCREMENT PRIMARY KEY,
title VARCHAR(255) NOT NULL,
body TEXT NOT NULL,
meta JSON NULL,
is_read TINYINT(1) DEFAULT 0,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- contributions
CREATE TABLE IF NOT EXISTS contributions (
id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT NULL,
title VARCHAR(255) NOT NULL,
content TEXT NOT NULL,
attachments JSON NULL,
status VARCHAR(50) DEFAULT 'pending',
admin_response TEXT NULL,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- support_requests
CREATE TABLE IF NOT EXISTS support_requests (
id INT AUTO_INCREMENT PRIMARY KEY,
user_id INT NULL,
subject VARCHAR(255) NOT NULL,
message TEXT NOT NULL,
contact VARCHAR(255) NULL,
admin_response TEXT NULL,
status VARCHAR(50) DEFAULT 'open',
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);