<?php
/**
 * Administrator paneli: murojaatlar ro'yxati, holatni o'zgartirish, javob yozish, o'chirish.
 * Barcha o'zgartiruvchi amallar POST + CSRF tokeni orqali bajariladi.
 */
require_once __DIR__ . '/../includes/functions.php';
admin_talab();

// ------------------------------------------------------------- amallar (POST)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $id = (int)($_POST['id'] ?? 0);
    $amal = $_POST['amal'] ?? '';
    $qaytish = 'index.php?' . http_build_query(array_intersect_key($_POST, array_flip(['holat', 'q', 'sahifa']))) . '#f' . $id;

    if ($amal === 'saqlash') {
        $holat = $_POST['holat_yangi'] ?? '';
        $javob = trim($_POST['javob'] ?? '');
        if (!isset(HOLATLAR[$holat])) {
            flash('Holat noto\'g\'ri tanlangan', 'xato');
        } elseif (mb_strlen($javob) > 1000) {
            flash('Javob 1000 belgidan oshmasin', 'xato');
        } else {
            $eski = q('SELECT javob FROM fikrlar WHERE id = ?', [$id])->fetchColumn();
            // Diqqat: MySQL SET ifodalarini chapdan o'ngga bajaradi, shuning uchun javob_vaqti
            // eski javob bilan solishtirilishi uchun u javob ustunidan OLDIN yangilanadi.
            q('UPDATE fikrlar SET javob_vaqti = IF(? = \'\', NULL, IF(COALESCE(javob, \'\') = ?, javob_vaqti, NOW())), holat = ?, javob = ? WHERE id = ?',
              [$javob, $javob, $holat, $javob !== '' ? $javob : null, $id]);
            flash('#F-' . $id . ' saqlandi' . ($javob !== '' && $javob !== $eski ? ', javob e\'lon qilindi' : ''));
        }
    } elseif ($amal === 'ochirish') {
        q('DELETE FROM fikrlar WHERE id = ?', [$id]);   // ovozlar ON DELETE CASCADE bilan o'chadi
        flash('#F-' . $id . ' o\'chirildi');
    }
    yonalt($qaytish);
}

// ------------------------------------------------------------- ro'yxat (GET)
$holat = $_GET['holat'] ?? '';
$soz = trim($_GET['q'] ?? '');
$shart = []; $p = [];
if (isset(HOLATLAR[$holat])) { $shart[] = 'holat = ?'; $p[] = $holat; }
if ($soz !== '') {
    $shart[] = '(mavzu LIKE ? OR xabar LIKE ? OR ism LIKE ? OR email LIKE ? OR buyurtma LIKE ? OR mahalla LIKE ? OR id = ?)';
    $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $soz) . '%';
    array_push($p, $like, $like, $like, $like, $like, $like, (int)preg_replace('/\D/', '', $soz));
}
$where = $shart ? 'WHERE ' . implode(' AND ', $shart) : '';
$fikrlar = q("SELECT * FROM v_fikrlar $where ORDER BY FIELD(holat, 'yangi', 'korib', 'hal'), yaratilgan DESC", $p)->fetchAll();

$soni = ['' => 0] + array_fill_keys(array_keys(HOLATLAR), 0);
foreach (q('SELECT holat, COUNT(*) AS n FROM fikrlar GROUP BY holat')->fetchAll() as $r) { $soni[$r['holat']] = (int)$r['n']; $soni[''] += (int)$r['n']; }
$javobsiz = (int)q("SELECT COUNT(*) FROM fikrlar WHERE javob IS NULL AND holat <> 'hal'")->fetchColumn();

$sarlavha = 'Administrator paneli';
$faol = 'admin';
$ildiz = '../';
require __DIR__ . '/../includes/header.php';
?>
<section class="sahifa-bosh">
  <div class="konteyner admin-bosh">
    <div><h1>Administrator paneli</h1><p><?= e(admin()['ism']) ?> · murojaatlarni ko'rib chiqing, holatini o'zgartiring va javob yozing.</p></div>
    <div class="admin-tugmalar">
      <a class="tugma ochiq" href="parol.php">Parolni o'zgartirish</a>
      <a class="tugma ochiq" href="eksport.php">CSV yuklab olish</a>
      <form method="post" action="logout.php"><?= csrf_field() ?><button class="tugma sariq" type="submit">Chiqish</button></form>
    </div>
  </div>
</section>
<main class="konteyner">
  <div class="stat-qator" style="margin-top:-30px">
    <div class="stat"><b><?= $soni['yangi'] ?></b><span>yangi murojaatlar</span></div>
    <div class="stat"><b><?= $soni['korib'] ?></b><span>ko'rib chiqilmoqda</span></div>
    <div class="stat"><b><?= $soni['hal'] ?></b><span>hal qilingan</span></div>
    <div class="stat"><b><?= $javobsiz ?></b><span>javob kutayotganlar</span></div>
  </div>

  <div class="admin-filtr">
    <div class="yorliqlar">
      <a href="index.php"<?= $holat === '' ? ' class="faol"' : '' ?>>Hammasi (<?= $soni[''] ?>)</a>
      <?php foreach (HOLATLAR as $k => $v): ?>
        <a href="index.php?holat=<?= $k ?>"<?= $holat === $k ? ' class="faol"' : '' ?>><?= e($v) ?> (<?= $soni[$k] ?>)</a>
      <?php endforeach; ?>
    </div>
    <form method="get" action="index.php" class="admin-qidiruv">
      <?php if ($holat): ?><input type="hidden" name="holat" value="<?= e($holat) ?>"><?php endif; ?>
      <input type="search" name="q" value="<?= e($soz) ?>" placeholder="Qidirish: matn, ism, mahalla, SG-…">
      <button class="tugma" type="submit">Qidirish</button>
    </form>
  </div>

  <?php if (!$fikrlar): ?>
    <p class="bosh-natija" style="display:block">Murojaat topilmadi.</p>
  <?php endif; ?>
  <div class="admin-royxat">
    <?php foreach ($fikrlar as $f): ?>
      <article class="admin-fikr" id="f<?= (int)$f['id'] ?>">
        <div class="admin-fikr-matn">
          <div class="fikr-bosh">
            <div><b>#F-<?= (int)$f['id'] ?> · <?= e($f['mavzu']) ?></b>
              <small><?= e($f['ism']) ?><?= $f['email'] ? ' · ' . e($f['email']) : '' ?> · <?= date('d.m.Y H:i', strtotime($f['yaratilgan'])) ?> · <?= e($f['kategoriya_nomi']) ?><?= $f['mahalla'] ? ' · ' . e($f['mahalla']) . ' MFY' : '' ?></small></div>
            <?= yulduzlar((int)$f['baho']) ?>
          </div>
          <p><?= nl2br(e($f['xabar'])) ?></p>
          <div style="display:flex;gap:6px;flex-wrap:wrap"><span class="holat <?= e($f['holat']) ?>"><?= e(HOLATLAR[$f['holat']]) ?></span><span class="teg">👍 <?= (int)$f['foydali'] ?></span><?php if ($f['manba'] === 'smartgaz'): ?><span class="teg smartgaz">✔ <?= e($f['buyurtma'] ?: 'SmartGaz') ?></span><?php endif; ?><?php if ($f['javob']): ?><span class="teg">Javob berilgan</span><?php endif; ?></div>
        </div>
        <form method="post" action="index.php" class="admin-amal">
          <?= csrf_field() ?>
          <input type="hidden" name="id" value="<?= (int)$f['id'] ?>">
          <?php if ($holat): ?><input type="hidden" name="holat" value="<?= e($holat) ?>"><?php endif; ?>
          <?php if ($soz !== ''): ?><input type="hidden" name="q" value="<?= e($soz) ?>"><?php endif; ?>
          <label>Holat
            <select name="holat_yangi">
              <?php foreach (HOLATLAR as $k => $v): ?><option value="<?= $k ?>"<?= $f['holat'] === $k ? ' selected' : '' ?>><?= e($v) ?></option><?php endforeach; ?>
            </select></label>
          <label>Javob (foydalanuvchiga ko'rinadi)
            <textarea name="javob" rows="3" maxlength="1000" placeholder="Javob yozing…"><?= e($f['javob']) ?></textarea></label>
          <div class="admin-amal-tugmalar">
            <button class="tugma" type="submit" name="amal" value="saqlash">Saqlash</button>
            <button class="tugma xavfli" type="submit" name="amal" value="ochirish" data-tasdiq="#F-<?= (int)$f['id'] ?> murojaatini butunlay o'chirasizmi?">O'chirish</button>
          </div>
        </form>
      </article>
    <?php endforeach; ?>
  </div>
</main>
<?php require __DIR__ . '/../includes/footer.php'; ?>
