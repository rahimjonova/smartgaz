<?php
/**
 * Murojaatni kuzatish: foydalanuvchi #F-1013 kabi raqamni kiritib, fikri holatini va javobni ko'radi.
 */
require_once __DIR__ . '/includes/functions.php';

$raqam_matn = trim($_GET['raqam'] ?? '');
$raqam = (int)preg_replace('/\D/', '', $raqam_matn);
$fikr = null;
if ($raqam_matn !== '') {
    $fikr = q('SELECT * FROM v_fikrlar WHERE id = ?', [$raqam])->fetch() ?: null;
}

$sarlavha = 'Murojaatni kuzatish';
$faol = 'kuzatish.php';
require __DIR__ . '/includes/header.php';

$bosqichlar = ['yangi' => 1, 'korib' => 2, 'hal' => 3];
?>
<section class="sahifa-bosh">
  <div class="konteyner">
    <h1>Murojaatni kuzatish</h1>
    <p>Fikr yuborilganda berilgan raqamni kiriting va uning holatini hamda ma'muriyat javobini ko'ring.</p>
  </div>
</section>
<main class="konteyner" style="margin-top:28px;max-width:760px">
  <form class="panel kuzatish-forma" method="get" action="kuzatish.php">
    <input type="search" name="raqam" value="<?= e($raqam_matn) ?>" placeholder="Masalan: F-1013 yoki 1013" required>
    <button class="tugma" type="submit">Tekshirish</button>
  </form>

  <?php if ($raqam_matn !== '' && !$fikr): ?>
    <div class="ogohlantirish">#F-<?= $raqam ?: e($raqam_matn) ?> raqamli murojaat topilmadi. Raqamni tekshirib, qaytadan kiriting.</div>
  <?php elseif ($fikr): $b = $bosqichlar[$fikr['holat']]; ?>
    <div class="yon-karta">
      <div class="fikr-bosh" style="margin-bottom:12px">
        <div><b style="font-size:1.2rem">#F-<?= (int)$fikr['id'] ?> · <?= e($fikr['mavzu']) ?></b>
          <div style="color:var(--matn-2)"><?= e($fikr['kategoriya_nomi']) ?> · <?= date('d.m.Y H:i', strtotime($fikr['yaratilgan'])) ?></div></div>
        <?= yulduzlar((int)$fikr['baho']) ?>
      </div>
      <ol class="bosqichlar">
        <li class="<?= $b >= 1 ? 'otdi' : '' ?>"><span>1</span>Qabul qilindi</li>
        <li class="<?= $b >= 2 ? 'otdi' : '' ?>"><span>2</span>Ko'rib chiqilmoqda</li>
        <li class="<?= $b >= 3 ? 'otdi' : '' ?>"><span>3</span>Hal qilindi</li>
      </ol>
      <p style="color:var(--matn-2);margin:14px 0"><?= nl2br(e($fikr['xabar'])) ?></p>
      <?php if ($fikr['javob']): ?>
        <div class="javob"><b>Ma'muriyat javobi</b> (<?= date('d.m.Y H:i', strtotime($fikr['javob_vaqti'])) ?>):<br><?= nl2br(e($fikr['javob'])) ?></div>
      <?php else: ?>
        <div class="javob kutish">Javob hali yozilmagan. Odatda murojaatlar 3 ish kuni ichida ko'rib chiqiladi.</div>
      <?php endif; ?>
    </div>
  <?php endif; ?>
</main>
<?php require __DIR__ . '/includes/footer.php'; ?>
