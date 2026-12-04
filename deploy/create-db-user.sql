-- Run:  sudo mysql < deploy/create-db-user.sql   (after editing the password!)
CREATE USER IF NOT EXISTS 'foodhub_user'@'localhost' IDENTIFIED BY 'CHANGE_THIS_DB_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE ON foodhub.* TO 'foodhub_user'@'localhost';
FLUSH PRIVILEGES;
