<?php
/**
 * Fikr bildirish formasi.
 * GET  — formani ko'rsatadi.
 * POST — ma'lumotlarni serverda tekshiradi, bazaga yozadi va natija sahifasiga yo'naltiradi (PRG naqshi).
 */
require_once __DIR__ . '/includes/functions.php';

$kat = kategoriyalar();
$kat_idlar = array_column($kat, 'id');
$xatolar = [];
$q = [   // forma qiymatlari (xato bo'lsa, qayta to'ldiriladi)
    'ism' => '', 'email' => '', 'anonim' => false, 'kategoriya_id' => '',
    'baho' => (int)($_GET['baho'] ?? 0), 'mavzu' => '', 'xabar' => '', 'rozilik' => false,
    'buyurtma' => '', 'mahalla' => '', 'manba' => 'portal',
];
if ($q['baho'] < 0 || $q['baho'] > 5) $q['baho'] = 0;

// SmartGaz platformasidan o'tilganda forma oldindan to'ldiriladi:
// fikr.php?manba=smartgaz&buyurtma=SG-000058&mahalla=Yangiobod&ism=...&kategoriya=yetkazish&baho=5
if (($_GET['manba'] ?? '') === 'smartgaz') {
    $q['manba'] = 'smartgaz';
    $q['ism'] = mb_substr(trim($_GET['ism'] ?? ''), 0, 60);
    $q['buyurtma'] = preg_match('/^SG-\d{6}$/', $_GET['buyurtma'] ?? '') ? $_GET['buyurtma'] : '';
    $q['mahalla'] = in_array($_GET['mahalla'] ?? '', MAHALLALAR, true) ? $_GET['mahalla'] : '';
    foreach ($kat as $k) if ($k['kod'] === ($_GET['kategoriya'] ?? '')) $q['kategoriya_id'] = (int)$k['id'];
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $q['ism']           = trim($_POST['ism'] ?? '');
    $q['email']         = trim($_POST['email'] ?? '');
    $q['anonim']        = isset($_POST['anonim']);
    $q['kategoriya_id'] = (int)($_POST['kategoriya_id'] ?? 0);
    $q['baho']          = (int)($_POST['baho'] ?? 0);
    $q['mavzu']         = trim($_POST['mavzu'] ?? '');
    $q['xabar']         = trim($_POST['xabar'] ?? '');
    $q['rozilik']       = isset($_POST['rozilik']);
    $q['buyurtma']      = strtoupper(trim($_POST['buyurtma'] ?? ''));
    $q['mahalla']       = $_POST['mahalla'] ?? '';
    $q['manba']         = ($_POST['manba'] ?? '') === 'smartgaz' ? 'smartgaz' : 'portal';

    // --- Server tomonida tekshirish (brauzerdagi JavaScript tekshiruvini chetlab o'tish mumkin, bunisini — yo'q)
    if (!$q['anonim'] && mb_strlen($q['ism']) < 2)            $xatolar['ism'] = "Ismingizni kiriting yoki «Anonim» ni belgilang";
    if (mb_strlen($q['ism']) > 60)                              $xatolar['ism'] = 'Ism 60 belgidan oshmasin';
    if ($q['email'] !== '' && !filter_var($q['email'], FILTER_VALIDATE_EMAIL)) $xatolar['email'] = "Elektron pochta noto'g'ri kiritilgan";
    if (!in_array($q['kategoriya_id'], $kat_idlar, true))     $xatolar['kategoriya_id'] = 'Kategoriyani tanlang';
    if ($q['baho'] < 1 || $q['baho'] > 5)                       $xatolar['baho'] = 'Iltimos, 1 dan 5 gacha baho bering';
    if (mb_strlen($q['mavzu']) < 3 || mb_strlen($q['mavzu']) > 80) $xatolar['mavzu'] = "Mavzu 3–80 belgidan iborat bo'lsin";
    $n = mb_strlen($q['xabar']);
    if ($n < 10)              $xatolar['xabar'] = 'Fikringizni batafsilroq yozing (kamida 10 ta belgi)';
    elseif ($n > XABAR_MAKS)  $xatolar['xabar'] = 'Matn ' . XABAR_MAKS . ' belgidan oshmasin';
    if (!$q['rozilik'])       $xatolar['rozilik'] = 'Shartlarga rozilik bildiring';
    if ($q['buyurtma'] !== '' && !preg_match('/^SG-\d{6}$/', $q['buyurtma'])) $xatolar['buyurtma'] = 'Kvitansiya raqami SG-000058 ko\'rinishida bo\'lsin';
    if ($q['mahalla'] !== '' && !in_array($q['mahalla'], MAHALLALAR, true))   $xatolar['mahalla'] = 'Mahallani ro\'yxatdan tanlang';

    // --- Spamdan himoya: bitta sessiyadan juda tez-tez yuborishni cheklash
    $oxirgi = $_SESSION['oxirgi_yuborish'] ?? 0;
    if (!$xatolar && time() - $oxirgi < YUBORISH_ORALIGI) {
        $xatolar['umumiy'] = 'Juda tez yuboryapsiz. ' . (YUBORISH_ORALIGI - (time() - $oxirgi)) . ' soniyadan keyin qayta urinib ko\'ring.';
    }

    if (!$xatolar) {
        q('INSERT INTO fikrlar (ism, email, kategoriya_id, baho, mavzu, xabar, buyurtma, mahalla, manba, ip)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
            $q['anonim'] ? 'Anonim' : $q['ism'],
            $q['email'] !== '' ? $q['email'] : null,
            $q['kategoriya_id'], $q['baho'], $q['mavzu'], $q['xabar'],
            $q['buyurtma'] !== '' ? $q['buyurtma'] : null,
            $q['mahalla'] !== '' ? $q['mahalla'] : null,
            $q['manba'],
            $_SERVER['REMOTE_ADDR'] ?? null,
        ]);
        $id = (int)db()->lastInsertId();
        $_SESSION['oxirgi_yuborish'] = time();
        $_SESSION['yuborilgan'][] = $id;
        yonalt('fikr.php?yuborildi=' . $id);
    }
}

// Muvaffaqiyat sahifasi: faqat shu sessiyada yuborilgan fikr raqami ko'rsatiladi
$yuborildi = (int)($_GET['yuborildi'] ?? 0);
if ($yuborildi && !in_array($yuborildi, $_SESSION['yuborilgan'] ?? [], true)) $yuborildi = 0;

$sarlavha = 'Fikr bildirish';
$faol = 'fikr.php';
require __DIR__ . '/includes/header.php';

$xato = fn(string $k) => isset($xatolar[$k]) ? ' xato' : '';
$xmatn = fn(string $k) => '<div class="xato-matn">' . e($xatolar[$k] ?? '') . '</div>';
?>
<section class="sahifa-bosh">
  <div class="konteyner">
    <h1>Fikr bildirish</h1>
    <p>Gaz yetkazib berish xizmati, haydovchi yoki SmartGaz platformasi haqida fikringizni yozing. «*» belgisi qo'yilgan maydonlar majburiy.</p>
  </div>
</section>
<main class="konteyner">
  <div class="forma-blok">
    <div>
      <?php if ($yuborildi): ?>
        <div class="muvaffaqiyat korinsin">
          <div class="belgi">✅</div>
          <h2>Rahmat! Fikringiz qabul qilindi</h2>
          <p style="color:var(--matn-2);margin-bottom:16px">Murojaat raqami: <code>#F-<?= $yuborildi ?></code><br>Shu raqam orqali holatni va javobni kuzatishingiz mumkin.</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            <a href="kuzatish.php?raqam=<?= $yuborildi ?>" class="tugma">Holatni kuzatish</a>
            <a href="fikr.php" class="tugma ochiq">Yana fikr yozish</a>
          </div>
        </div>
      <?php else: ?>
        <form class="forma" id="fikr-forma" method="post" action="fikr.php" novalidate>
          <?= csrf_field() ?>
          <input type="hidden" name="manba" value="<?= e($q['manba']) ?>">
          <?php if ($q['manba'] === 'smartgaz'): ?>
            <div class="smartgaz-banner">🔥 SmartGaz platformasidan o'tdingiz<?= $q['buyurtma'] ? ' — kvitansiya <b>' . e($q['buyurtma']) . '</b>' : '' ?>. Ma'lumotlar oldindan to'ldirildi.</div>
          <?php endif; ?>
          <?php if (isset($xatolar['umumiy'])): ?><div class="ogohlantirish"><?= e($xatolar['umumiy']) ?></div><?php endif; ?>
          <div class="qator">
            <div class="maydon<?= $xato('ism') ?>" data-maydon="ism"><label for="ism">Ismingiz *</label>
              <input id="ism" name="ism" maxlength="60" value="<?= e($q['ism']) ?>" placeholder="Masalan: Ozoda"<?= $q['anonim'] ? ' disabled' : '' ?>><?= $xmatn('ism') ?></div>
            <div class="maydon<?= $xato('email') ?>" data-maydon="email"><label for="email">Elektron pochta</label>
              <input id="email" name="email" type="email" maxlength="120" value="<?= e($q['email']) ?>" placeholder="ixtiyoriy — javob olish uchun"><?= $xmatn('email') ?></div>
          </div>
          <div class="maydon"><label class="belgilash"><input type="checkbox" id="anonim" name="anonim"<?= $q['anonim'] ? ' checked' : '' ?>> Anonim tarzda yuborish (ism ko'rsatilmaydi)</label></div>
          <div class="qator">
            <div class="maydon<?= $xato('kategoriya_id') ?>" data-maydon="kategoriya_id"><label for="kategoriya_id">Kategoriya *</label>
              <select id="kategoriya_id" name="kategoriya_id">
                <option value="">— Tanlang —</option>
                <?php foreach ($kat as $k): ?>
                  <option value="<?= (int)$k['id'] ?>"<?= (int)$q['kategoriya_id'] === (int)$k['id'] ? ' selected' : '' ?>><?= e($k['nomi']) ?></option>
                <?php endforeach; ?>
              </select><?= $xmatn('kategoriya_id') ?></div>
            <div class="maydon<?= $xato('baho') ?>" data-maydon="baho"><label>Baho *</label>
              <div class="baho-qator">
                <div class="baho-tanlash" id="baho">
                  <?php for ($i = 5; $i >= 1; $i--): ?>
                    <input type="radio" id="baho<?= $i ?>" name="baho" value="<?= $i ?>"<?= $q['baho'] === $i ? ' checked' : '' ?>><label for="baho<?= $i ?>" title="<?= e(BAHO_IZOH[$i]) ?>">★</label>
                  <?php endfor; ?>
                </div>
                <span class="baho-izoh" id="baho-izoh"><?= $q['baho'] ? e(BAHO_IZOH[$q['baho']]) : 'Baho tanlang' ?></span>
              </div><?= $xmatn('baho') ?></div>
          </div>
          <div class="qator">
            <div class="maydon<?= $xato('mahalla') ?>" data-maydon="mahalla"><label for="mahalla">Mahalla</label>
              <select id="mahalla" name="mahalla">
                <option value="">— Ko'rsatilmagan —</option>
                <?php foreach (MAHALLALAR as $m): ?><option<?= $q['mahalla'] === $m ? ' selected' : '' ?>><?= e($m) ?></option><?php endforeach; ?>
              </select><?= $xmatn('mahalla') ?></div>
            <div class="maydon<?= $xato('buyurtma') ?>" data-maydon="buyurtma"><label for="buyurtma">Kvitansiya raqami</label>
              <input id="buyurtma" name="buyurtma" maxlength="9" value="<?= e($q['buyurtma']) ?>" placeholder="ixtiyoriy, masalan SG-000058"><?= $xmatn('buyurtma') ?></div>
          </div>
          <div class="maydon<?= $xato('mavzu') ?>" data-maydon="mavzu"><label for="mavzu">Mavzu *</label>
            <input id="mavzu" name="mavzu" maxlength="80" value="<?= e($q['mavzu']) ?>" placeholder="Qisqacha mavzu"><?= $xmatn('mavzu') ?></div>
          <div class="maydon<?= $xato('xabar') ?>" data-maydon="xabar"><label for="xabar">Fikringiz *</label>
            <textarea id="xabar" name="xabar" rows="6" data-maks="<?= XABAR_MAKS ?>" placeholder="Fikr, taklif yoki shikoyatingizni batafsil yozing…"><?= e($q['xabar']) ?></textarea>
            <div class="belgi-sanoq" id="sanoq"><?= mb_strlen($q['xabar']) ?> / <?= XABAR_MAKS ?></div><?= $xmatn('xabar') ?></div>
          <div class="maydon<?= $xato('rozilik') ?>" data-maydon="rozilik"><label class="belgilash"><input type="checkbox" id="rozilik" name="rozilik"<?= $q['rozilik'] ? ' checked' : '' ?>> Fikrim portalda e'lon qilinishiga roziman</label><?= $xmatn('rozilik') ?></div>
          <button class="tugma" type="submit">Fikrni yuborish</button>
        </form>
      <?php endif; ?>
    </div>

    <aside>
      <div class="yon-karta">
        <h3>Yaxshi fikr qanday yoziladi?</h3>
        <ul>
          <li>Muammoni aniq va qisqa yozing</li>
          <li>Mahalla va kvitansiya raqamini ko'rsating — shunda dispecher buyurtmani tez topadi</li>
          <li>Iloji bo'lsa, yechim taklif qiling</li>
          <li>Hurmat bilan yozing</li>
        </ul>
      </div>
      <div class="yon-karta">
        <h3>Keyin nima bo'ladi?</h3>
        <ul>
          <li>Fikr «Yangi» holatida bazaga yoziladi</li>
          <li>Administrator uni ko'rib chiqadi va javob yozadi</li>
          <li>Holat va javobni «Kuzatish» sahifasida ko'rasiz</li>
        </ul>
      </div>
    </aside>
  </div>
</main>
<?php require __DIR__ . '/includes/footer.php'; ?>
