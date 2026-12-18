<?php
/**
 * "Foydali" ovozi. Bitta brauzer bitta fikrga faqat bir marta ovoz bera oladi:
 * bu ovozlar jadvalidagi UNIQUE (fikr_id, ovozchi) kaliti bilan baza darajasida kafolatlanadi.
 */
require_once __DIR__ . '/includes/functions.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') yonalt('fikrlar.php');
csrf_check();

$id = (int)($_POST['id'] ?? 0);
$qaytish = $_POST['qaytish'] ?? 'fikrlar.php';
// Ochiq yo'naltirishning oldini olish: faqat shu saytdagi nisbiy manzilga qaytamiz
if (!preg_match('#^/[^/\\\\]#', $qaytish) && !preg_match('#^[a-z]+\.php#', $qaytish)) $qaytish = 'fikrlar.php';

if (!q('SELECT 1 FROM fikrlar WHERE id = ?', [$id])->fetchColumn()) {
    flash('Bunday fikr topilmadi', 'xato');
    yonalt($qaytish);
}

$db = db();
try {
    $db->beginTransaction();
    q('INSERT INTO ovozlar (fikr_id, ovozchi) VALUES (?, ?)', [$id, ovozchi_id()]);
    q('UPDATE fikrlar SET foydali = foydali + 1 WHERE id = ?', [$id]);
    $db->commit();
    flash('Rahmat! Ovozingiz hisobga olindi');
} catch (PDOException $e) {
    $db->rollBack();
    // 23000 — UNIQUE kaliti buzildi (allaqachon ovoz berilgan) yoki bunday fikr yo'q
    flash($e->getCode() === '23000' ? 'Siz bu fikrga allaqachon ovoz bergansiz' : 'Ovoz berib bo\'lmadi', 'xato');
}
yonalt($qaytish);
