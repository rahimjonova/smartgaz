<?php
require_once __DIR__ . '/includes/functions.php';
$sarlavha = 'Loyiha haqida';
$faol = 'haqida.php';
require __DIR__ . '/includes/header.php';
?>
<section class="sahifa-bosh">
  <div class="konteyner">
    <h1>Loyiha haqida</h1>
    <p>«Veb tizimlari» fanidan mustaqil ta'lim topshirig'i: foydalanuvchi fikr bildirish formasi bo'lgan veb-portal — SmartGaz platformasining PHP + MySQL qismi.</p>
  </div>
</section>
<main class="konteyner" style="margin-top:32px">
  <div class="ikki-ustun">
    <div class="yon-karta">
      <h3>Loyiha maqsadi</h3>
      <p style="color:var(--matn-2)">SmartGaz — qishloq hududlarida gaz ballonlari uchun elektron navbat platformasi. Fikr portali uning xizmat sifatini nazorat qiluvchi qismi: fuqarolar gaz yetkazilgandan keyin baho beradi, shikoyat yoki taklif yozadi, dispecher esa javob beradi va holatni yuritadi.</p>
      <h3 style="margin-top:18px">Arxitektura</h3>
      <ul>
        <li><b>SmartGaz platformasi:</b> HTML, CSS, JavaScript (Vercel) — navbat, marshrut, kvitansiya; kvitansiyadan portalga havola</li>
        <li><b>Mijoz qismi:</b> HTML5, CSS3, JavaScript — forma, yulduzli baho, tungi rejim</li>
        <li><b>Server qismi:</b> PHP <?= PHP_MAJOR_VERSION ?> — tekshiruv, sessiya, administrator paneli</li>
        <li><b>Ma'lumotlar bazasi:</b> MySQL — 4 ta jadval, tashqi kalitlar, VIEW</li>
      </ul>
      <h3 style="margin-top:18px">Texnologiyalar</h3>
      <div class="texnologiyalar">
        <span class="teg">HTML5</span><span class="teg">CSS3</span><span class="teg">JavaScript</span>
        <span class="teg">PHP</span><span class="teg">MySQL</span><span class="teg">PDO</span><span class="teg">XAMPP</span><span class="teg">Vercel</span>
      </div>
      <h3 style="margin-top:18px">Muallif</h3>
      <p style="color:var(--matn-2)"><?= e(MUALLIF) ?></p>
    </div>
    <div>
      <h3 style="margin-bottom:12px">Ko'p beriladigan savollar</h3>
      <div class="faq">
        <div class="faq-element"><button class="faq-savol" type="button">SmartGaz bilan qanday bog'langan? <span>+</span></button><div class="faq-javob">Ballon topshirilgach, SmartGaz kvitansiyasida «Xizmatni baholash» tugmasi chiqadi. U shu portalni ism, mahalla va kvitansiya raqami oldindan to'ldirilgan holda ochadi.</div></div>
        <div class="faq-element"><button class="faq-savol" type="button">Anonim fikr yozsa bo'ladimi? <span>+</span></button><div class="faq-javob">Ha. Formada «Anonim tarzda yuborish» belgisini qo'ying — ismingiz bazaga yozilmaydi.</div></div>
        <div class="faq-element"><button class="faq-savol" type="button">Fikrim qayerda saqlanadi? <span>+</span></button><div class="faq-javob">Serverdagi MySQL ma'lumotlar bazasining «fikrlar» jadvalida. Uni barcha foydalanuvchilar ko'radi, administrator esa holatini o'zgartirib, javob yozadi.</div></div>
        <div class="faq-element"><button class="faq-savol" type="button">Javobni qayerdan ko'raman? <span>+</span></button><div class="faq-javob">«Kuzatish» sahifasida murojaat raqamini (masalan, F-1013) kiriting. Javob fikrlar ro'yxatida ham ko'rinadi.</div></div>
        <div class="faq-element"><button class="faq-savol" type="button">Ma'lumotlarim xavfsizmi? <span>+</span></button><div class="faq-javob">Barcha so'rovlar tayyorlangan ifodalar (PDO) bilan bajariladi, matnlar ekranlanadi, formalar CSRF tokeni bilan himoyalangan, administrator paroli xesh ko'rinishida saqlanadi.</div></div>
      </div>
    </div>
  </div>
</main>
<?php require __DIR__ . '/includes/footer.php'; ?>
