<?php
/**
 * Umumiy funksiyalar: sessiya, XSS himoyasi, CSRF tokeni, flash-xabarlar, ma'lumot formatlash.
 */
require_once __DIR__ . '/db.php';

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
    session_start();
}

const HOLATLAR = ['yangi' => 'Yangi', 'korib' => "Ko'rib chiqilmoqda", 'hal' => 'Hal qilindi'];
const BAHO_IZOH = [1 => 'Juda yomon', 2 => 'Yomon', 3 => "O'rtacha", 4 => 'Yaxshi', 5 => "A'lo"];

/** XSS himoyasi: foydalanuvchi matnini HTML sifatida emas, oddiy matn sifatida chiqarish */
function e(?string $s): string
{
    return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** CSRF tokeni: har bir POST forma shu token bilan yuboriladi */
function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}
function csrf_field(): string
{
    return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">';
}
function csrf_check(): void
{
    $kutilgan = $_SESSION['csrf'] ?? '';
    $kelgan = $_POST['csrf'] ?? '';
    // Bo'sh token hech qachon qabul qilinmaydi (aks holda yangi sessiyada '' === '' bo'lib qolardi)
    if ($kutilgan === '' || !is_string($kelgan) || !hash_equals($kutilgan, $kelgan)) {
        http_response_code(400);
        exit('Xavfsizlik tokeni noto\'g\'ri. Sahifani yangilab, qaytadan urinib ko\'ring.');
    }
}

/** Bir martalik xabar (keyingi sahifada ko'rsatiladi) */
function flash(string $matn, string $tur = 'ok'): void
{
    $_SESSION['flash'] = ['matn' => $matn, 'tur' => $tur];
}
function flash_chiqar(): string
{
    if (empty($_SESSION['flash'])) return '';
    $f = $_SESSION['flash'];
    unset($_SESSION['flash']);
    return '<div class="toast korinsin ' . e($f['tur']) . '" role="status">' . e($f['matn']) . '</div>';
}

function yonalt(string $url): void
{
    header('Location: ' . $url);
    exit;
}

/** Brauzerni aniqlash uchun doimiy identifikator (ovoz berishda takrorlanishni oldini olish) */
function ovozchi_id(): string
{
    if (empty($_COOKIE['fp_id']) || !preg_match('/^[a-f0-9]{32}$/', $_COOKIE['fp_id'])) {
        $id = bin2hex(random_bytes(16));
        setcookie('fp_id', $id, ['expires' => time() + 31536000, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
        $_COOKIE['fp_id'] = $id;
    }
    return hash('sha256', $_COOKIE['fp_id']);
}

function kategoriyalar(): array
{
    static $k = null;
    return $k ??= q('SELECT id, kod, nomi FROM kategoriyalar ORDER BY id')->fetchAll();
}

function yulduzlar(int $baho): string
{
    return '<span class="yulduzlar" title="' . $baho . ' / 5">' . str_repeat('★', $baho)
         . '<span class="bosh">' . str_repeat('★', 5 - $baho) . '</span></span>';
}

function sana_matni(string $sana): string
{
    $t = strtotime($sana);
    $kun = (int)floor((strtotime('today') - strtotime(date('Y-m-d', $t))) / 86400);
    if ($kun <= 0) return 'Bugun, ' . date('H:i', $t);
    if ($kun === 1) return 'Kecha, ' . date('H:i', $t);
    if ($kun < 7) return $kun . ' kun oldin';
    return date('d.m.Y', $t);
}

/** Umumiy ko'rsatkichlar — bitta SQL so'rov bilan */
function statistika(): array
{
    $r = q("SELECT COUNT(*) AS soni,
                   COALESCE(AVG(baho), 0) AS ortacha,
                   COALESCE(SUM(baho >= 4) / COUNT(*) * 100, 0) AS mamnun,
                   COALESCE(SUM(holat = 'hal') / COUNT(*) * 100, 0) AS hal
            FROM fikrlar")->fetch();
    return ['soni' => (int)$r['soni'], 'ortacha' => (float)$r['ortacha'],
            'mamnun' => (int)round($r['mamnun']), 'hal' => (int)round($r['hal'])];
}

/** Fikr kartasi HTML kodi */
function fikr_kartasi(array $f, bool $ovoz_berilgan = false): string
{
    $bosh = $f['ism'] === 'Anonim' ? '?' : mb_strtoupper(mb_substr(trim($f['ism']), 0, 1));
    $html = '<article class="fikr">'
        . '<div class="fikr-bosh"><div class="muallif"><div class="avatar">' . e($bosh) . '</div>'
        . '<div><b>' . e($f['ism']) . '</b><small>' . e(sana_matni($f['yaratilgan'])) . ' · #F-' . (int)$f['id'] . '</small></div></div>'
        . yulduzlar((int)$f['baho']) . '</div>'
        . '<h3>' . e($f['mavzu']) . '</h3><p>' . nl2br(e($f['xabar'])) . '</p>';
    if (!empty($f['javob'])) {
        $html .= '<div class="javob"><b>Ma\'muriyat javobi:</b> ' . nl2br(e($f['javob'])) . '</div>';
    }
    $html .= '<div class="fikr-oyoq"><div style="display:flex;gap:6px;flex-wrap:wrap">'
        . '<span class="teg">' . e($f['kategoriya_nomi']) . '</span>'
        . ($f['mahalla'] ? '<span class="teg kulrang">' . e($f['mahalla']) . ' MFY</span>' : '')
        . ($f['manba'] === 'smartgaz' ? '<span class="teg smartgaz" title="SmartGaz kvitansiyasi orqali yuborilgan">✔ ' . e($f['buyurtma'] ?: 'SmartGaz') . '</span>' : '')
        . '<span class="holat ' . e($f['holat']) . '">' . e(HOLATLAR[$f['holat']]) . '</span></div>'
        . '<form method="post" action="ovoz.php" class="ovoz-forma">' . csrf_field()
        . '<input type="hidden" name="id" value="' . (int)$f['id'] . '">'
        . '<input type="hidden" name="qaytish" value="' . e($_SERVER['REQUEST_URI'] ?? 'fikrlar.php') . '">'
        . '<button class="foydali' . ($ovoz_berilgan ? ' faol' : '') . '" type="submit"' . ($ovoz_berilgan ? ' disabled' : '') . '>👍 Foydali · ' . (int)$f['foydali'] . '</button></form>'
        . '</div></article>';
    return $html;
}

/** Joriy brauzer ovoz bergan fikrlar ro'yxati */
function ovoz_berilganlar(array $idlar): array
{
    if (!$idlar) return [];
    $belgilar = implode(',', array_fill(0, count($idlar), '?'));
    $st = q("SELECT fikr_id FROM ovozlar WHERE ovozchi = ? AND fikr_id IN ($belgilar)", array_merge([ovozchi_id()], $idlar));
    return array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));
}

/** Administrator tizimga kirganmi */
function admin(): ?array
{
    return $_SESSION['admin'] ?? null;
}
function admin_talab(): void
{
    if (!admin()) yonalt('login.php');
}
