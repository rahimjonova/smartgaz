<?php
/**
 * Administrator kirishi. Parol bazada password_hash() bilan saqlanadi va password_verify() bilan tekshiriladi.
 * Parolni taxmin qilishning oldini olish uchun 5 ta noto'g'ri urinishdan keyin 60 soniya kutish talab qilinadi.
 */
require_once __DIR__ . '/../includes/functions.php';

if (admin()) yonalt('index.php');

$xato = '';
$login = '';
$bloklangan = ($_SESSION['urinish_vaqti'] ?? 0) > time();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $login = trim($_POST['login'] ?? '');
    $parol = $_POST['parol'] ?? '';
    if ($bloklangan) {
        $xato = 'Juda ko\'p noto\'g\'ri urinish. ' . ($_SESSION['urinish_vaqti'] - time()) . ' soniyadan keyin qayta urinib ko\'ring.';
    } else {
        $a = q('SELECT * FROM adminlar WHERE login = ?', [$login])->fetch();
        if ($a && password_verify($parol, $a['parol_hash'])) {
            session_regenerate_id(true);           // sessiya fiksatsiyasi hujumidan himoya
            $_SESSION['admin'] = ['id' => (int)$a['id'], 'login' => $a['login'], 'ism' => $a['ism']];
            unset($_SESSION['urinish'], $_SESSION['urinish_vaqti']);
            q('UPDATE adminlar SET oxirgi_kirish = NOW() WHERE id = ?', [$a['id']]);
            flash('Xush kelibsiz, ' . $a['ism']);
            yonalt('index.php');
        }
        $_SESSION['urinish'] = ($_SESSION['urinish'] ?? 0) + 1;
        if ($_SESSION['urinish'] >= 5) { $_SESSION['urinish_vaqti'] = time() + 60; $_SESSION['urinish'] = 0; }
        $xato = 'Login yoki parol noto\'g\'ri.';
    }
}

$sarlavha = 'Administrator kirishi';
$faol = 'admin';
$ildiz = '../';
require __DIR__ . '/../includes/header.php';
?>
<section class="sahifa-bosh">
  <div class="konteyner"><h1>Administrator paneli</h1><p>Murojaatlarni boshqarish uchun tizimga kiring.</p></div>
</section>
<main class="konteyner" style="max-width:480px;margin-top:-30px">
  <form class="forma" method="post" action="login.php" novalidate>
    <?= csrf_field() ?>
    <?php if ($xato): ?><div class="ogohlantirish"><?= e($xato) ?></div><?php endif; ?>
    <div class="maydon"><label for="login">Login</label><input id="login" name="login" value="<?= e($login) ?>" autocomplete="username" required></div>
    <div class="maydon"><label for="parol">Parol</label><input id="parol" name="parol" type="password" autocomplete="current-password" required></div>
    <button class="tugma" type="submit">Kirish</button>
    <p style="color:var(--matn-2);font-size:.9rem">Sinov uchun: login <b>admin</b>, parol <b>admin123</b></p>
  </form>
</main>
<?php require __DIR__ . '/../includes/footer.php'; ?>
