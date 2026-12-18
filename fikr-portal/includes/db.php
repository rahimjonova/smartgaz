<?php
/**
 * Ma'lumotlar bazasiga ulanish (PDO).
 * Barcha so'rovlar tayyorlangan ifodalar (prepared statements) orqali bajariladi —
 * bu SQL-in'ektsiya hujumidan himoya qiladi.
 */
require_once __DIR__ . '/../config.php';

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
        try {
            $pdo = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ]);
            $pdo->exec("SET time_zone = '+05:00'");
        } catch (PDOException $e) {
            http_response_code(500);
            echo '<!DOCTYPE html><meta charset="utf-8"><title>Baza xatosi</title>'
               . '<div style="font-family:system-ui;max-width:640px;margin:60px auto;padding:24px;border:2px solid #c4372d;border-radius:12px">'
               . '<h2>Ma\'lumotlar bazasiga ulanib bo\'lmadi</h2>'
               . '<p>Tekshiring: 1) XAMPP\'da <b>MySQL</b> ishga tushirilganmi; 2) <b>database.sql</b> phpMyAdmin orqali import qilinganmi; '
               . '3) <b>config.php</b> dagi login va parol to\'g\'rimi.</p></div>';
            error_log('DB: ' . $e->getMessage());
            exit;
        }
    }
    return $pdo;
}

/** Qisqa yordamchi: so'rovni parametrlar bilan bajarish */
function q(string $sql, array $params = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}
