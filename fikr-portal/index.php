<?php
require_once __DIR__ . '/includes/functions.php';

$st = statistika();
$songgi = q('SELECT * FROM v_fikrlar ORDER BY yaratilgan DESC LIMIT 3')->fetchAll();
$ovozlar = ovoz_berilganlar(array_column($songgi, 'id'));

$sarlavha = 'Bosh sahifa';
$faol = 'index.php';
require __DIR__ . '/includes/header.php';
?>
<main>
  <section class="hero">
    <div class="konteyner">
      <div>
        <span class="kicker">SmartGaz · Fikr portali</span>
        <h1>Gaz qanday yetkazildi? <span>Fikringizni yozing</span></h1>
        <p>Gaz ballonini yetkazib berish, haydovchi muomalasi, navbat tartibi yoki SmartGaz platformasi haqida fikr, taklif va shikoyatingizni qoldiring. Har bir murojaat raqamlanadi, bazada saqlanadi va dispecher javob beradi.</p>
        <div class="hero-tugmalar">
          <a href="fikr.php" class="tugma sariq">Fikr bildirish</a>
          <a href="kuzatish.php" class="tugma ochiq">Murojaatni kuzatish</a>
        </div>
      </div>
      <div class="hero-karta">
        <h3>Oxirgi ballon qanday yetkazildi?</h3>
        <p class="kichik">Yulduzni bosing — forma shu baho bilan ochiladi</p>
        <div class="baho-tanlash">
          <?php for ($i = 1; $i <= 5; $i++): ?>
            <a href="fikr.php?baho=<?= $i ?>" class="yongan" aria-label="<?= $i ?> yulduz" title="<?= e(BAHO_IZOH[$i]) ?>">★</a>
          <?php endfor; ?>
        </div>
        <p class="kichik" style="margin:14px 0 0">Fikr qoldirish 2 daqiqadan kam vaqt oladi. Anonim yozish ham mumkin.</p>
      </div>
    </div>
  </section>

  <section class="konteyner">
    <div class="stat-qator">
      <div class="stat"><b><?= $st['soni'] ?></b><span>jami fikrlar</span></div>
      <div class="stat"><b><?= number_format($st['ortacha'], 1) ?> / 5</b><span>o'rtacha baho</span></div>
      <div class="stat"><b><?= $st['mamnun'] ?>%</b><span>mamnun foydalanuvchilar</span></div>
      <div class="stat"><b><?= $st['hal'] ?>%</b><span>hal qilingan murojaatlar</span></div>
    </div>
  </section>

  <section class="bolim">
    <div class="konteyner">
      <div class="bolim-sarlavha"><h2>Qanday ishlaydi?</h2></div>
      <div class="qadamlar">
        <div class="qadam"><div class="raqam">1</div><h3>Formani to'ldiring</h3><p>SmartGaz kvitansiyasidagi «Xizmatni baholash» tugmasini bosing yoki shu yerda formani to'ldiring.</p></div>
        <div class="qadam"><div class="raqam">2</div><h3>Raqam oling</h3><p>Fikr bazaga yoziladi va unga #F-1013 kabi noyob raqam beriladi.</p></div>
        <div class="qadam"><div class="raqam">3</div><h3>Javobni kuzating</h3><p>«Kuzatish» sahifasida raqam orqali holatni va ma'muriyat javobini ko'ring.</p></div>
      </div>
    </div>
  </section>

  <section class="bolim" style="padding-top:0">
    <div class="konteyner">
      <div class="bolim-sarlavha">
        <h2>So'nggi fikrlar</h2>
        <a href="fikrlar.php" class="tugma ochiq">Barchasi →</a>
      </div>
      <div class="fikrlar-tor">
        <?php foreach ($songgi as $f) echo fikr_kartasi($f, in_array((int)$f['id'], $ovozlar, true)); ?>
      </div>
    </div>
  </section>
</main>
<?php require __DIR__ . '/includes/footer.php'; ?>
