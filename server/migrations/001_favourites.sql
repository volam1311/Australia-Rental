-- 001_favourites.sql: per-user saved (favourite) rentals.
-- Apply (from server/, after dump.sql has been imported):
--   mysql -u <user> -p rentals < migrations/001_favourites.sql
-- Idempotent: safe to run more than once.

CREATE TABLE IF NOT EXISTS `favourites` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `userEmail` varchar(255) NOT NULL,
  `rentalId` int NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `favourites_useremail_rentalid_unique` (`userEmail`, `rentalId`),
  KEY `favourites_rentalid_foreign` (`rentalId`),
  CONSTRAINT `favourites_rentalid_foreign` FOREIGN KEY (`rentalId`) REFERENCES `data` (`id`) ON DELETE CASCADE,
  CONSTRAINT `favourites_useremail_foreign` FOREIGN KEY (`userEmail`) REFERENCES `users` (`email`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
