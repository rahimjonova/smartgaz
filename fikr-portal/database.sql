-- =====================================================================
--  SmartGaz Fikr portali — gaz yetkazib berish xizmati haqida fikr bildirish
--  (SmartGaz elektron navbat platformasining PHP + MySQL qismi)
--  Ma'lumotlar bazasi: MySQL 5.7+ / MariaDB 10.3+ (XAMPP, OpenServer)
--  O'rnatish: phpMyAdmin → Import → shu faylni tanlang → Go
--  Muallif: Rahimjonova Ozoda O'tkirjon qizi
-- =====================================================================

CREATE DATABASE IF NOT EXISTS smartgaz_fikr
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smartgaz_fikr;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS ovozlar;
DROP TABLE IF EXISTS fikrlar;
DROP TABLE IF EXISTS kategoriyalar;
DROP TABLE IF EXISTS adminlar;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 1. Kategoriyalar (spravochnik)
-- ---------------------------------------------------------------------
CREATE TABLE kategoriyalar (
  id    TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  kod   VARCHAR(20)  NOT NULL UNIQUE,
  nomi  VARCHAR(60)  NOT NULL
) ENGINE=InnoDB;

INSERT INTO kategoriyalar (kod, nomi) VALUES
  ('yetkazish', 'Gaz yetkazib berish'),
  ('haydovchi', 'Haydovchi muomalasi'),
  ('ballon',    'Ballon og''irligi va sifati'),
  ('navbat',    'Navbat tartibi'),
  ('platforma', 'SmartGaz platformasi'),
  ('taklif',    'Taklif'),
  ('rahmat',    'Minnatdorchilik');

-- ---------------------------------------------------------------------
-- 2. Fikrlar — asosiy jadval
-- ---------------------------------------------------------------------
CREATE TABLE fikrlar (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ism            VARCHAR(60)  NOT NULL DEFAULT 'Anonim',
  email          VARCHAR(120) NULL,
  kategoriya_id  TINYINT UNSIGNED NOT NULL,
  baho           TINYINT UNSIGNED NOT NULL,
  mavzu          VARCHAR(80)  NOT NULL,
  xabar          TEXT         NOT NULL,
  holat          ENUM('yangi','korib','hal') NOT NULL DEFAULT 'yangi',
  buyurtma       VARCHAR(12)  NULL,             -- SmartGaz kvitansiya raqami, masalan SG-000058
  mahalla        VARCHAR(60)  NULL,
  manba          ENUM('portal','smartgaz') NOT NULL DEFAULT 'portal',  -- fikr qayerdan kelgan
  javob          TEXT         NULL,
  javob_vaqti    DATETIME     NULL,
  foydali        INT UNSIGNED NOT NULL DEFAULT 0,
  ip             VARCHAR(45)  NULL,
  yaratilgan     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  yangilangan    DATETIME     NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_baho CHECK (baho BETWEEN 1 AND 5),
  CONSTRAINT fk_fikr_kategoriya FOREIGN KEY (kategoriya_id)
    REFERENCES kategoriyalar(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  INDEX idx_holat (holat),
  INDEX idx_yaratilgan (yaratilgan),
  INDEX idx_mahalla (mahalla),
  FULLTEXT INDEX ft_matn (mavzu, xabar)
) ENGINE=InnoDB AUTO_INCREMENT=1001;

-- ---------------------------------------------------------------------
-- 3. "Foydali" ovozlari: bitta brauzer bitta fikrga faqat bir marta
-- ---------------------------------------------------------------------
CREATE TABLE ovozlar (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  fikr_id    INT UNSIGNED NOT NULL,
  ovozchi    CHAR(64)     NOT NULL,            -- brauzer identifikatorining SHA-256 xeshi
  yaratilgan DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_ovoz (fikr_id, ovozchi),
  CONSTRAINT fk_ovoz_fikr FOREIGN KEY (fikr_id) REFERENCES fikrlar(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. Administratorlar (parol password_hash() bilan saqlanadi)
-- ---------------------------------------------------------------------
CREATE TABLE adminlar (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  login        VARCHAR(40)  NOT NULL UNIQUE,
  parol_hash   VARCHAR(255) NOT NULL,
  ism          VARCHAR(80)  NOT NULL,
  oxirgi_kirish DATETIME    NULL
) ENGINE=InnoDB;

-- login: admin   parol: admin123  (birinchi kirishdan keyin o'zgartiring)
INSERT INTO adminlar (login, parol_hash, ism) VALUES
  ('admin', '$2y$10$3CFgcuLxU6Na02biqbXDkuSWlararoi81rems0.Bt3pxpzd3IeEhC', 'Portal administratori');

-- ---------------------------------------------------------------------
-- 5. Namuna fikrlar (sinov uchun)
-- ---------------------------------------------------------------------
INSERT INTO fikrlar (ism, kategoriya_id, baho, mavzu, xabar, buyurtma, mahalla, manba, holat, javob, javob_vaqti, foydali, yaratilgan) VALUES
 ('Aliyeva Malika',   1, 5, 'Ballon vaqtida keldi',        'Ilovada mashina qachon kelishi ko''rinib turdi, uyda kutib oldim. Ballon 21 kg, hammasi joyida.', 'SG-000058', 'Yangiobod', 'smartgaz', 'hal', 'Fikringiz uchun rahmat! Haydovchi Jo''rayev Bahromga minnatdorchiligingizni yetkazdik.', NOW() - INTERVAL 2 HOUR, 12, NOW() - INTERVAL 3 HOUR),
 ('Anonim',           5, 3, 'Telefonda menyu',             'Telefonda bo''limlar yorlig''i ba''zan ekrandan chiqib ketyapti, o''ngga surish kerak bo''ladi.', NULL, 'Navbahor', 'portal', 'korib', NULL, NULL, 7, NOW() - INTERVAL 1 DAY),
 ('Usmonov Farrux',   4, 2, '23 kundan beri navbatdaman',  'Mahallamizga mashina kelmayapti. Boshqa mahallalarga ikki marta kelgan, bizga hali yo''q.', NULL, 'Bog''ishamol', 'portal', 'korib', 'Bog''ishamol MFY uchun ertangi kunga alohida marshrut rejalashtirildi.', NOW() - INTERVAL 20 HOUR, 21, NOW() - INTERVAL 1 DAY - INTERVAL 2 HOUR),
 ('Mirzayeva Zarina', 3, 2, 'Ballon yengilroq tuyuldi',    'Oxirgi ballon odatdagidan yengil edi. Tarozida tortib berishlarini so''rayman.', 'SG-000044', 'Yangiobod', 'smartgaz', 'hal', 'Haydovchi tarozi ko''rsatkichini tekshirdi: 21 kg. Endi topshirishda tarozi ko''rsatkichi kvitansiyaga yoziladi.', NOW() - INTERVAL 2 DAY, 9, NOW() - INTERVAL 2 DAY - INTERVAL 4 HOUR),
 ('Xolmatov Sherzod', 2, 5, 'Haydovchi juda xushmuomala',  'Ballonni uyga olib kirib, ulab ham berdi. Bunday xizmat uchun rahmat.', 'SG-000041', 'Navbahor', 'smartgaz', 'hal', NULL, NULL, 5, NOW() - INTERVAL 3 DAY),
 ('Anonim',           6, 4, 'SMS orqali xabar',            'Hamma ham ilovaga kiravermaydi. Marshrutga kiritilganda SMS kelsa yaxshi bo''lardi.', NULL, 'Navbahor', 'portal', 'yangi', NULL, NULL, 14, NOW() - INTERVAL 3 DAY - INTERVAL 5 HOUR),
 ('Sobirov Sardor',   1, 4, 'Kechroq keldi, lekin keldi',  'Taxminiy sana bir kunga surildi, lekin ilova orqali xabar berishdi. Shaffoflik yoqdi.', 'SG-000038', 'Yangiobod', 'smartgaz', 'hal', NULL, NULL, 8, NOW() - INTERVAL 4 DAY),
 ('Rahimov Otabek',   7, 5, 'Navbat endi adolatli',        'Avval tanishi borlar oldin olardi. Endi kim birinchi yozilgan bo''lsa, o''sha oladi. Katta rahmat!', 'SG-000035', 'Navbahor', 'smartgaz', 'hal', NULL, NULL, 19, NOW() - INTERVAL 6 DAY),
 ('Anonim',           4, 1, 'Uyda yo''q deb belgilashdi',  'Uyda edim, lekin haydovchi «uyda yo''q» deb belgilab ketibdi. Qo''ng''iroq ham qilmadi.', NULL, 'Navbahor', 'portal', 'korib', NULL, NULL, 11, NOW() - INTERVAL 7 DAY),
 ('Nazarov Ulug''bek', 1, 4, 'Ehtiyojmandlarga ustuvorlik', 'Ehtiyojmand oilalarga navbatda ustuvorlik berilsa adolatli bo''lardi.', NULL, 'Yangiobod', 'portal', 'yangi', NULL, NULL, 6, NOW() - INTERVAL 9 DAY),
 ('Tursunova Nodira', 5, 5, 'Kvitansiya qulay',            'Har bir ballon uchun kvitansiya chiqishi va uni chop etish mumkinligi juda qulay.', 'SG-000031', 'Navbahor', 'smartgaz', 'hal', NULL, NULL, 4, NOW() - INTERVAL 10 DAY),
 ('Saidova Lola',     6, 3, 'Karta orqali to''lov',         'Haydovchida terminal bo''lsa yaxshi bo''lardi, har doim ham naqd pul bo''lmaydi.', NULL, 'Bog''ishamol', 'portal', 'korib', NULL, NULL, 6, NOW() - INTERVAL 12 DAY);

-- ---------------------------------------------------------------------
-- 6. Ko'rinish (VIEW): kategoriya nomi bilan birga fikrlar
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_fikrlar AS
  SELECT f.*, k.kod AS kategoriya_kod, k.nomi AS kategoriya_nomi
  FROM fikrlar f JOIN kategoriyalar k ON k.id = f.kategoriya_id;
