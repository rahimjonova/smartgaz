<?php
/**
 * Fikrlar ro'yxati: qidiruv, kategoriya va baho bo'yicha filtr, saralash, sahifalash.
 * Filtr qiymatlari GET orqali uzatiladi, shuning uchun natija havolasini ulashish mumkin.
 */
require_once __DIR__ . '/includes/functions.php';

$soz     = trim($_GET['q'] ?? '');
$kat_kod = $_GET['kategoriya'] ?? '';
$baho    = (int)($_GET['baho'] ?? 0);
$holat   = $_GET['holat'] ?? '';
$tartib  = $_GET['tartib'] ?? 'yangi';
$sahifa  = max(1, (int)($_GET['sahifa'] ?? 1));

// Saralash uchun faqat ruxsat etilgan ifodalar (foydalanuvchi qiymati SQL'ga to'g'ridan-to'g'ri qo'shilmaydi)
$TARTIBLAR = [
    'yangi'   => ['Avval yangilari', 'yaratilgan DESC'],
    'eski'    => ['Avval eskilari',  'yaratilgan ASC'],
    'yuqori'  => ['Yuqori baho',     'baho DESC, yaratilgan DESC'],
    'past'    => ['Past baho',       'baho ASC, yaratilgan DESC'],
    'foydali' => ['Eng foydali',     'foydali DESC, yaratilgan DESC'],
];
if (!isset($TARTIBLAR[$tartib])) $tartib = 'yangi';

// WHERE shartini parametrlar bilan yig'ish
$shart = [];
$p = [];
if ($soz !== '') {
    $shart[] = '(mavzu LIKE ? OR xabar LIKE ? OR ism LIKE ? OR mahalla LIKE ? OR buyurtma LIKE ? OR id = ?)';
    $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $soz) . '%';
    array_push($p, $like, $like, $like, $like, $like, (int)preg_replace('/\D/', '', $soz));
}
if ($kat_kod !== '')               { $shart[] = 'kategoriya_kod = ?'; $p[] = $kat_kod; }
if ($baho >= 1 && $baho <= 5)      { $shart[] = 'baho = ?';           $p[] = $baho; }
if (isset(HOLATLAR[$holat]))       { $shart[] = 'holat = ?';          $p[] = $holat; }
$where = $shart ? 'WHERE ' . implode(' AND ', $shart) : '';

$jami = (int)q("SELECT COUNT(*) FROM v_fikrlar $where", $p)->fetchColumn();
$sahifalar = max(1, (int)ceil($jami / SAHIFADA));
$sahifa = min($sahifa, $sahifalar);
$offset = ($sahifa - 1) * SAHIFADA;

$fikrlar = q("SELECT * FROM v_fikrlar $where ORDER BY {$TARTIBLAR[$tartib][1]} LIMIT " . SAHIFADA . " OFFSET $offset", $p)->fetchAll();
$ovozlar = ovoz_berilganlar(array_column($fikrlar, 'id'));

function havola(array $o): string
{
    return 'fikrlar.php?' . http_build_query(array_filter(array_merge($_GET, $o), fn($v) => $v !== '' && $v !== 0 && $v !== null));
}

$sarlavha = 'Fikrlar';
$faol = 'fikrlar.php';
require __DIR__ . '/includes/header.php';
?>
<section class="sahifa-bosh">
  <div class="konteyner">
    <h1>Foydalanuvchilar fikrlari</h1>
    <p>Barcha fikrlarni qidiring, kategoriya, baho va holat bo'yicha saralang. Sizga foydali bo'lgan fikrga ovoz bering.</p>
  </div>
</section>
<main class="konteyner" style="margin-top:28px">
  <form class="panel" method="get" action="fikrlar.php" id="filtr">
    <input type="search" name="q" value="<?= e($soz) ?>" placeholder="🔍 Mavzu, matn, ism, mahalla yoki SG-…">
    <select name="kategoriya">
      <option value="">Barcha kategoriyalar</option>
      <?php foreach (kategoriyalar() as $k): ?>
        <option value="<?= e($k['kod']) ?>"<?= $kat_kod === $k['kod'] ? ' selected' : '' ?>><?= e($k['nomi']) ?></option>
      <?php endforeach; ?>
    </select>
    <select name="baho">
      <option value="0">Barcha baholar</option>
      <?php for ($i = 5; $i >= 1; $i--): ?>
        <option value="<?= $i ?>"<?= $baho === $i ? ' selected' : '' ?>><?= str_repeat('★', $i) ?> (<?= $i ?>)</option>
      <?php endfor; ?>
    </select>
    <select name="holat">
      <option value="">Barcha holatlar</option>
      <?php foreach (HOLATLAR as $k => $v): ?>
        <option value="<?= $k ?>"<?= $holat === $k ? ' selected' : '' ?>><?= e($v) ?></option>
      <?php endforeach; ?>
    </select>
    <select name="tartib">
      <?php foreach ($TARTIBLAR as $k => [$nom]): ?>
        <option value="<?= $k ?>"<?= $tartib === $k ? ' selected' : '' ?>><?= e($nom) ?></option>
      <?php endforeach; ?>
    </select>
    <button class="tugma" type="submit">Qidirish</button>
  </form>
  <p class="natija-soni">Topildi: <b><?= $jami ?></b> ta fikr<?php if ($shart): ?> · <a href="fikrlar.php" style="color:var(--asosiy);font-weight:600">Filtrni tozalash</a><?php endif; ?></p>

  <?php if ($fikrlar): ?>
    <div class="fikrlar-tor">
      <?php foreach ($fikrlar as $f) echo fikr_kartasi($f, in_array((int)$f['id'], $ovozlar, true)); ?>
    </div>
  <?php else: ?>
    <p class="bosh-natija" style="display:block">Hech qanday fikr topilmadi. Filtrlarni o'zgartirib ko'ring.</p>
  <?php endif; ?>

  <?php if ($sahifalar > 1): ?>
    <nav class="sahifalash" aria-label="Sahifalar">
      <?php if ($sahifa > 1): ?><a href="<?= e(havola(['sahifa' => $sahifa - 1])) ?>">← Oldingi</a><?php endif; ?>
      <?php for ($i = 1; $i <= $sahifalar; $i++): ?>
        <a href="<?= e(havola(['sahifa' => $i])) ?>"<?= $i === $sahifa ? ' class="faol" aria-current="page"' : '' ?>><?= $i ?></a>
      <?php endfor; ?>
      <?php if ($sahifa < $sahifalar): ?><a href="<?= e(havola(['sahifa' => $sahifa + 1])) ?>">Keyingi →</a><?php endif; ?>
    </nav>
  <?php endif; ?>
</main>
<?php require __DIR__ . '/includes/footer.php'; ?>
