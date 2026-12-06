-- Empty schema for CI when server/dump.sql is not in the checkout.
-- The course dump is gitignored and is required for rentalapi-tests.
-- This file only creates tables so the API can boot and answer /rentals/states.
-- It drops those tables. Do not run it against a database you need to keep.

CREATE DATABASE IF NOT EXISTS `rentals`;
USE `rentals`;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `favourites`;
DROP TABLE IF EXISTS `ratings`;
DROP TABLE IF EXISTS `data`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `firstName` varchar(255) DEFAULT NULL,
  `lastName` varchar(255) DEFAULT NULL,
  `dob` date DEFAULT NULL,
  `address` text,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `data` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` text NOT NULL,
  `rent` int NOT NULL,
  `description` text NOT NULL,
  `propertyType` varchar(32) NOT NULL,
  `locality` varchar(32) NOT NULL,
  `latitude` decimal(11,8) NOT NULL,
  `longitude` decimal(11,8) NOT NULL,
  `postcode` int NOT NULL,
  `state` varchar(3) NOT NULL,
  `streetAddress` text NOT NULL,
  `suburb` varchar(32) NOT NULL,
  `bathrooms` int NOT NULL,
  `bedrooms` int NOT NULL,
  `parkingSpaces` int NOT NULL,
  `agencyName` text NOT NULL,
  `amenities` text,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `ratings` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `userEmail` varchar(255) NOT NULL,
  `rentalId` int NOT NULL,
  `rating` int NOT NULL,
  `comment` text,
  `dateTime` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ratings_useremail_rentalid_unique` (`userEmail`,`rentalId`),
  KEY `ratings_rentalid_foreign` (`rentalId`),
  CONSTRAINT `ratings_rentalid_foreign` FOREIGN KEY (`rentalId`) REFERENCES `data` (`id`) ON DELETE CASCADE,
  CONSTRAINT `ratings_useremail_foreign` FOREIGN KEY (`userEmail`) REFERENCES `users` (`email`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `favourites` (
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

SET FOREIGN_KEY_CHECKS = 1;
