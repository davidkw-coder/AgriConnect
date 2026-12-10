CREATE TABLE IF NOT EXISTS category_settings (
  category_id INT NOT NULL,
  slug VARCHAR(120) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  parent_category_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (category_id),
  UNIQUE KEY uq_category_settings_slug (slug),
  KEY idx_category_settings_parent (parent_category_id),
  CONSTRAINT fk_category_settings_category
    FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE CASCADE,
  CONSTRAINT fk_category_settings_parent
    FOREIGN KEY (parent_category_id) REFERENCES categories(category_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO category_settings (category_id, slug)
SELECT category_id, CONCAT('category-', category_id)
FROM categories;
