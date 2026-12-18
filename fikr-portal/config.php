<?php
/**
 * SmartGaz Fikr portali — sozlamalar.
 * XAMPP / OpenServer uchun standart qiymatlar: host=localhost, foydalanuvchi=root, parol bo'sh.
 * Hostingga joylaganda shu yerdagi qiymatlarni hosting bergan ma'lumotlarga almashtiring.
 */

define('DB_HOST', getenv('FP_DB_HOST') ?: 'localhost');
define('DB_NAME', getenv('FP_DB_NAME') ?: 'smartgaz_fikr');
define('DB_USER', getenv('FP_DB_USER') ?: 'root');
define('DB_PASS', getenv('FP_DB_PASS') !== false ? getenv('FP_DB_PASS') : '');

define('SAYT_NOMI', 'SmartGaz Fikr');
define('SMARTGAZ_URL', 'https://smartgaz.vercel.app');   // asosiy platforma manzili
define('MAHALLALAR', ['Navbahor', 'Yangiobod', "Bog'ishamol"]);
define('MUALLIF', "Rahimjonova Ozoda O'tkirjon qizi");

define('XABAR_MAKS', 500);          // fikr matnining eng ko'p uzunligi
define('YUBORISH_ORALIGI', 30);     // bitta foydalanuvchi ikki fikr orasida kutishi kerak bo'lgan soniyalar
define('SAHIFADA', 9);              // fikrlar ro'yxatida bitta sahifadagi fikrlar soni

date_default_timezone_set('Asia/Tashkent');
