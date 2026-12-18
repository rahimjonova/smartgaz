<?php
/** Administrator parolini o'zgartirish */
require_once __DIR__ . '/../includes/functions.php';
admin_talab();

$xatolar = [];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $joriy = $_POST['joriy'] ?? '';
    $yangi = $_POST['yangi'] ?? '';
    $takror = $_POST['takror'] ?? '';
    $hash = q('SELECT parol_hash FROM adminlar WHERE id = ?', [admin()['id']])->fetchColumn();

    if (!password_verify($joriy, $hash))                          $xatolar['joriy'] = 'Joriy parol noto\'g\'ri';
    if (strlen($yangi) < 8)                                       $xatolar['yangi'] = 'Yangi parol kamida 8 belgidan iborat bo\'lsin';
    elseif (!preg_match('/\d/', $yangi) || !preg_match('/\pL/u', $yangi)) $xatolar['yangi'] = 'Parolda kamida bitta harf va bitta raqam bo\'lsin';
    if ($yangi !== $takror)                                       $xatolar['takror'] = 'Parollar mos emas';

    if (!$xatolar) {
        q('UPDATE adminlar SET parol_hash = ? WHERE id = ?', [password_hash($yangi, PASSWORD_DEFAULT), admin()['id']]);
        flash('Parol o\'zgartirildi');
        yonalt('index.php');
    }
}

$sarlavha = 'Parolni o\'zgartirish';
$faol = 'admin';
$ildiz = '../';
require __DIR__ . '/../includes/header.php';
$x = fn($k) => isset($xatolar[$k]) ? ' xato' : '';
?>
<section class="sahifa-bosh">
  <div class="konteyner"><h1>Parolni o'zgartirish</h1><p><a href="index.php" style="color:#fff">← Panelga qaytish</a></p></div>
</section>
<main class="konteyner" style="max-width:480px;margin-top:-30px">
  <form class="forma" method="post" action="parol.php" novalidate>
    <?= csrf_field() ?>
    <div class="maydon<?= $x('joriy') ?>"><label for="joriy">Joriy parol</label><input id="joriy" name="joriy" type="password" autocomplete="current-password"><div class="xato-matn"><?= e($xatolar['joriy'] ?? '') ?></div></div>
    <div class="maydon<?= $x('yangi') ?>"><label for="yangi">Yangi parol</label><input id="yangi" name="yangi" type="password" autocomplete="new-password"><div class="xato-matn"><?= e($xatolar['yangi'] ?? '') ?></div></div>
    <div class="maydon<?= $x('takror') ?>"><label for="takror">Yangi parolni takrorlang</label><input id="takror" name="takror" type="password" autocomplete="new-password"><div class="xato-matn"><?= e($xatolar['takror'] ?? '') ?></div></div>
    <button class="tugma" type="submit">Saqlash</button>
  </form>
</main>
<?php require __DIR__ . '/../includes/footer.php'; ?>
