CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  username VARCHAR(32) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL UNIQUE,
  password_hash VARCHAR(255) CHARACTER SET ascii NOT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash BINARY(32) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  expires_at TIMESTAMP(3) NOT NULL,
  INDEX idx_user_sessions (user_id),
  INDEX idx_sessions_expires (expires_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS legacy_workspace_claim (
  id TINYINT PRIMARY KEY
);

INSERT IGNORE INTO legacy_workspace_claim (id) VALUES (1);

ALTER TABLE workspaces
  ADD COLUMN owner_id CHAR(36) NULL,
  ADD INDEX idx_workspace_owner (owner_id, updated_at),
  ADD CONSTRAINT fk_workspace_owner FOREIGN KEY (owner_id) REFERENCES users(id);
