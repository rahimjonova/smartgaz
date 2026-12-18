<?php
/**
 * Statistika: barcha ko'rsatkichlar SQL agregat funksiyalari (COUNT, AVG, SUM, GROUP BY) bilan hisoblanadi.
 */
require_once __DIR__ . '/includes/functions.php';

$st = statistika();

// Kategoriyalar bo'yicha soni va o'rtacha baho (LEFT JOIN — fikri yo'q kategoriya ham chiqadi)
$kat = q('SELECT k.nomi, COUNT(f.id) AS soni, COALESCE(AVG(f.baho), 0) AS ortacha
          FROM kategoriyalar k LEFT JOIN fikrlar f ON f.kategoriya_id = k.id
          GROUP BY k.id, k.nomi ORDER BY k.id')->fetchAll();
$kat_maks = max(1, ...array_map(fn($r) => (int)$r['soni'], $kat));

// Baholar taqsimoti
$baholar = array_fill(1, 5, 0);
foreach (q('SELECT baho, COUNT(*) AS soni FROM fikrlar GROUP BY baho')->fetchAll() as $r) $baholar[(int)$r['baho']] = (int)$r['soni'];
$baho_maks = max(1, ...$baholar);

// Oxirgi 7 kun
$kunlik = [];
foreach (q('SELECT DATE(yaratilgan) AS kun, COUNT(*) AS soni FROM fikrlar
            WHERE yaratilgan >= CURDATE() - INTERVAL 6 DAY GROUP BY DATE(yaratilgan)')->fetchAll() as $r) $kunlik[$r['kun']] = (int)$r['soni'];
$KUN_NOMI = ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'];
$kunlar = [];
for ($i = 6; $i >= 0; $i--) {
    $t = strtotime("-$i day");
    $kunlar[] = ['nom' => $KUN_NOMI[(int)date('w', $t)], 'soni' => $kunlik[date('Y-m-d', $t)] ?? 0];
}
$kun_maks = max(1, ...array_column($kunlar, 'soni'));

// Holatlar
$holat = ['yangi' => 0, 'korib' => 0, 'hal' => 0];
foreach (q('SELECT holat, COUNT(*) AS soni FROM fikrlar GROUP BY holat')->fetchAll() as $r) $holat[$r['holat']] = (int)$r['soni'];
$jami = max(1, $st['soni']);
$a = $holat['yangi'] / $jami * 100;
$b = $a + $holat['korib'] / $jami * 100;
$RANG = ['yangi' => '#f2b134', 'korib' => '#1d4f8f', 'hal' => '#158a52'];

// Mahallalar bo'yicha: soni, o'rtacha baho, hal qilinganlar, SmartGaz kvitansiyasi orqali kelganlar
$mahallalar = q("SELECT COALESCE(mahalla, 'Ko''rsatilmagan') AS nomi, COUNT(*) AS soni, AVG(baho) AS ortacha,
                        SUM(holat = 'hal') AS hal, SUM(manba = 'smartgaz') AS smartgaz
                 FROM fikrlar GROUP BY mahalla ORDER BY mahalla IS NULL, soni DESC")->fetchAll();
$smartgaz_ulush = (int)round(q("SELECT COALESCE(SUM(manba = 'smartgaz') / COUNT(*) * 100, 0) FROM fikrlar")->fetchColumn());

$sarlavha = 'Statistika';
$faol = 'statistika.php';
require __DIR__ . '/includes/header.php';
?>
<section class="sahifa-bosh">
  <div class="konteyner">
    <h1>Statistika</h1>
    <p>Ko'rsatkichlar har safar sahifa ochilganda ma'lumotlar bazasidan SQL so'rovlar bilan hisoblanadi.</p>
  </div>
</section>
<main class="konteyner">
  <div class="stat-qator" style="margin-top:-30px">
    <div class="stat"><b><?= $st['soni'] ?></b><span>jami fikrlar</span></div>
    <div class="stat"><b><?= number_format($st['ortacha'], 1) ?></b><span>o'rtacha baho (5 dan)</span></div>
    <div class="stat"><b><?= $st['mamnun'] ?>%</b><span>4–5 baho berganlar</span></div>
    <div class="stat"><b><?= $st['hal'] ?>%</b><span>hal qilinganlar</span></div>
  </div>
  <p class="izoh" style="text-align:center">Fikrlarning <b><?= $smartgaz_ulush ?> foizi</b> SmartGaz kvitansiyasidagi «Xizmatni baholash» tugmasi orqali kelgan.</p>
  <div class="grafiklar" style="margin-top:24px">
    <div class="grafik"><h3>Kategoriyalar bo'yicha</h3>
      <?php foreach ($kat as $r): ?>
        <div class="ustun-qator"><span><?= e($r['nomi']) ?></span><div class="ustun"><i style="width:<?= round($r['soni'] / $kat_maks * 100) ?>%"></i></div><b><?= (int)$r['soni'] ?></b></div>
      <?php endforeach; ?>
      <p class="izoh">O'rtacha baho: <?= implode(' · ', array_map(fn($r) => e($r['nomi']) . ' — ' . number_format($r['ortacha'], 1), $kat)) ?></p>
    </div>
    <div class="grafik"><h3>Baholar taqsimoti</h3>
      <?php for ($i = 5; $i >= 1; $i--): ?>
        <div class="ustun-qator"><span><?= str_repeat('★', $i) ?></span><div class="ustun sariq"><i style="width:<?= round($baholar[$i] / $baho_maks * 100) ?>%"></i></div><b><?= $baholar[$i] ?></b></div>
      <?php endfor; ?>
    </div>
    <div class="grafik"><h3>Oxirgi 7 kun</h3>
      <div class="kunlar">
        <?php foreach ($kunlar as $k): ?>
          <div class="kun"><b><?= $k['soni'] ?></b><i style="height:<?= round($k['soni'] / $kun_maks * 100) ?>%"></i><small><?= $k['nom'] ?></small></div>
        <?php endforeach; ?>
      </div>
    </div>
    <div class="grafik"><h3>Murojaatlar holati</h3>
      <div style="display:grid;grid-template-columns:auto 1fr;gap:24px;align-items:center">
        <div class="halqa" style="background:conic-gradient(<?= $RANG['yangi'] ?> 0 <?= $a ?>%, <?= $RANG['korib'] ?> <?= $a ?>% <?= $b ?>%, <?= $RANG['hal'] ?> <?= $b ?>% 100%)">
          <div><span><b><?= $st['soni'] ?></b><small>jami</small></span></div></div>
        <div>
          <?php foreach (HOLATLAR as $k => $v): ?>
            <div class="ustun-qator" style="grid-template-columns:16px 1fr 40px"><i style="width:14px;height:14px;border-radius:4px;background:<?= $RANG[$k] ?>"></i><span><?= e($v) ?></span><b><?= $holat[$k] ?></b></div>
          <?php endforeach; ?>
        </div>
      </div>
    </div>
    <div class="grafik keng"><h3>Mahallalar bo'yicha</h3>
      <div class="jadval-orama"><table class="jadval">
        <thead><tr><th>Mahalla</th><th>Fikrlar</th><th>O'rtacha baho</th><th>Hal qilingan</th><th>SmartGaz orqali</th></tr></thead>
        <tbody>
        <?php foreach ($mahallalar as $r): ?>
          <tr><td><b><?= e($r['nomi']) ?></b></td><td><?= (int)$r['soni'] ?></td><td><?= yulduzlar((int)round($r['ortacha'])) ?> <?= number_format($r['ortacha'], 1) ?></td>
              <td><?= (int)$r['hal'] ?> / <?= (int)$r['soni'] ?></td><td><?= (int)$r['smartgaz'] ?></td></tr>
        <?php endforeach; ?>
        </tbody></table></div>
    </div>
  </div>
</main>
<?php require __DIR__ . '/includes/footer.php'; ?>
