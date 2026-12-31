-- Select the store database before importing this file.
CREATE TABLE categories (id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(120) NOT NULL,slug VARCHAR(140) UNIQUE NOT NULL,icon VARCHAR(64) DEFAULT 'ri-plant-line',image_url VARCHAR(500) NOT NULL,description TEXT,status ENUM('Active','Draft') DEFAULT 'Active',show_on_home TINYINT(1) DEFAULT 1,meta_title VARCHAR(200),meta_keywords TEXT,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);
CREATE TABLE products (id INT AUTO_INCREMENT PRIMARY KEY,category_id INT NOT NULL,name VARCHAR(180) NOT NULL,slug VARCHAR(200) UNIQUE NOT NULL,sku VARCHAR(64) UNIQUE NOT NULL,badge VARCHAR(64) DEFAULT '',price DECIMAL(10,2) NOT NULL,mrp DECIMAL(10,2) NOT NULL,stock INT DEFAULT 0,sold_count INT DEFAULT 0,rating DECIMAL(2,1) DEFAULT 5.0,status ENUM('Published','Low stock','Draft') DEFAULT 'Published',show_on_home TINYINT(1) DEFAULT 1,short_desc TEXT,description TEXT,ingredients TEXT,shipping_info TEXT,meta_title VARCHAR(200),meta_keywords TEXT,meta_desc TEXT,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE RESTRICT);
CREATE TABLE product_variants (id INT AUTO_INCREMENT PRIMARY KEY,product_id INT NOT NULL,label VARCHAR(80) NOT NULL,price DECIMAL(10,2) NOT NULL,mrp DECIMAL(10,2) NOT NULL,sort_order INT DEFAULT 0,FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE);
CREATE TABLE product_images (id INT AUTO_INCREMENT PRIMARY KEY,product_id INT NOT NULL,image_url VARCHAR(500) NOT NULL,sort_order INT DEFAULT 0,FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE);
CREATE TABLE users (id INT AUTO_INCREMENT PRIMARY KEY,name VARCHAR(120) NOT NULL,email VARCHAR(160) UNIQUE,phone VARCHAR(30) UNIQUE,password_hash VARCHAR(255) NOT NULL,role ENUM('customer','admin') DEFAULT 'customer',last_login_at TIMESTAMP NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE addresses (id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,recipient_name VARCHAR(120) NOT NULL,phone VARCHAR(30) NOT NULL,alt_phone VARCHAR(30) DEFAULT '',pincode VARCHAR(12) NOT NULL,house VARCHAR(255) NOT NULL,area VARCHAR(255) NOT NULL,landmark VARCHAR(255) DEFAULT '',city VARCHAR(120) NOT NULL,state VARCHAR(80) NOT NULL,addr_type ENUM('Home','Work','Other') DEFAULT 'Home',is_default TINYINT(1) DEFAULT 1,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE orders (id INT AUTO_INCREMENT PRIMARY KEY,order_code VARCHAR(32) UNIQUE NOT NULL,user_id INT NULL,customer_name VARCHAR(120) NOT NULL,customer_phone VARCHAR(30) NOT NULL,customer_email VARCHAR(160) DEFAULT '',shipping_address TEXT NOT NULL,subtotal DECIMAL(10,2) NOT NULL,discount_amount DECIMAL(10,2) DEFAULT 0,shipping_fee DECIMAL(10,2) DEFAULT 0,grand_total DECIMAL(10,2) NOT NULL,coupon_code VARCHAR(40) DEFAULT '',payment_method ENUM('UPI','Card','NetBanking','COD','Cash','PhonePe') DEFAULT 'COD',payment_status ENUM('Unpaid','Pending','Paid','Failed','Expired','ReviewRequired') NOT NULL DEFAULT 'Unpaid',paid_at DATETIME NULL,inventory_status ENUM('Reserved','Committed','Released') NOT NULL DEFAULT 'Committed',payment_expires_at DATETIME NULL,payment_access_hash CHAR(64) NULL,buy_now TINYINT(1) NOT NULL DEFAULT 0,delivery_speed ENUM('standard','express') DEFAULT 'standard',gift_wrap TINYINT(1) DEFAULT 0,gift_note VARCHAR(255) DEFAULT '',status ENUM('Pending','Confirmed','Processing','Packed','Shipped','Delivered','Cancelled') DEFAULT 'Pending',is_manual TINYINT(1) DEFAULT 0,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL);
CREATE TABLE order_items (id INT AUTO_INCREMENT PRIMARY KEY,order_id INT NOT NULL,product_id INT NULL,variant_id INT NULL,product_name VARCHAR(180) NOT NULL,variant_label VARCHAR(80) DEFAULT '',unit_price DECIMAL(10,2) NOT NULL,unit_mrp DECIMAL(10,2) NOT NULL,quantity INT NOT NULL DEFAULT 1,line_total DECIMAL(10,2) NOT NULL,FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE,FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE SET NULL);
CREATE TABLE cart_items (id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NULL,session_token VARCHAR(64) NULL,product_id INT NOT NULL,variant_id INT NULL,quantity INT NOT NULL DEFAULT 1,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE);
CREATE TABLE wishlist_items (id INT AUTO_INCREMENT PRIMARY KEY,user_id INT NULL,session_token VARCHAR(64) NULL,product_id INT NOT NULL,created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE);
CREATE TABLE store_settings (setting_key VARCHAR(80) PRIMARY KEY,setting_value JSON NOT NULL,updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS checkout_requests (request_key CHAR(64) PRIMARY KEY, owner_ref VARCHAR(80) NULL, payload_hash CHAR(64) NULL, order_id INT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS login_limits (
  bucket CHAR(64) PRIMARY KEY,
  attempts INT NOT NULL DEFAULT 1,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (started_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payment_transactions (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 order_id INT NOT NULL,
 attempt_no INT NOT NULL,
 merchant_order_id VARCHAR(63) NOT NULL UNIQUE,
 gateway_order_id VARCHAR(100) NULL UNIQUE,
 gateway_transaction_id VARCHAR(100) NULL UNIQUE,
 environment ENUM('sandbox','live') NOT NULL,
 amount_paise BIGINT NOT NULL,
 currency CHAR(3) NOT NULL DEFAULT 'INR',
 status ENUM('Created','Pending','Completed','Failed','Expired','ReviewRequired') NOT NULL DEFAULT 'Created',
 checkout_url TEXT NULL,
 expires_at DATETIME NULL,
 error_code VARCHAR(100) NULL,
 error_message VARCHAR(255) NULL,
 last_checked_at DATETIME NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY order_attempt (order_id,attempt_no),
 KEY payment_reconcile (status,last_checked_at),
 FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS payment_webhook_events (
 id BIGINT AUTO_INCREMENT PRIMARY KEY,
 event_key CHAR(64) NOT NULL UNIQUE,
 payment_transaction_id BIGINT NULL,
 event_type VARCHAR(100) NOT NULL,
 provider_order_id VARCHAR(100) NOT NULL,
 processing_status ENUM('Received','Processed','Ignored','Error') NOT NULL DEFAULT 'Received',
 received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 processed_at DATETIME NULL,
 error_code VARCHAR(100) NULL,
 KEY webhook_processing (processing_status,received_at),
 FOREIGN KEY (payment_transaction_id) REFERENCES payment_transactions(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
