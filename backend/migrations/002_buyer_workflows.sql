CREATE TABLE IF NOT EXISTS inquiry_messages (
  message_id INT NOT NULL AUTO_INCREMENT,
  inquiry_id INT NOT NULL,
  sender_id INT NOT NULL,
  message_body TEXT NOT NULL,
  sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (message_id),
  KEY idx_inquiry_messages_inquiry_sent (inquiry_id, sent_at),
  KEY fk_inquiry_messages_sender (sender_id),
  CONSTRAINT fk_inquiry_messages_inquiry
    FOREIGN KEY (inquiry_id) REFERENCES inquiries(inquiry_id) ON DELETE CASCADE,
  CONSTRAINT fk_inquiry_messages_sender
    FOREIGN KEY (sender_id) REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS saved_products (
  saved_product_id INT NOT NULL AUTO_INCREMENT,
  buyer_id INT NOT NULL,
  product_id INT NOT NULL,
  saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (saved_product_id),
  UNIQUE KEY uq_saved_products_buyer_product (buyer_id, product_id),
  KEY fk_saved_products_product (product_id),
  CONSTRAINT fk_saved_products_buyer
    FOREIGN KEY (buyer_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_saved_products_product
    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
