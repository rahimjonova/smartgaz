<?php $ildiz = $ildiz ?? ''; ?>
  <footer class="footer">
    <div class="konteyner">
      <div>
        <h4>SmartGaz Fikr portali</h4>
        <p>SmartGaz elektron navbat platformasining fikr bildirish qismi. Har bir fikr ma'lumotlar bazasida saqlanadi, dispecher va ma'muriyat tomonidan ko'rib chiqiladi.</p>
        <p style="margin-top:8px"><a href="<?= SMARTGAZ_URL ?>" target="_blank" rel="noopener" style="color:#fff;font-weight:600">SmartGaz platformasiga o'tish ↗</a></p>
      </div>
      <div>
        <h4>Sahifalar</h4>
        <ul>
          <li><a href="<?= $ildiz ?>fikr.php">Fikr bildirish</a></li>
          <li><a href="<?= $ildiz ?>kuzatish.php">Murojaatni kuzatish</a></li>
          <li><a href="<?= $ildiz ?>statistika.php">Statistika</a></li>
        </ul>
      </div>
      <div>
        <h4>Aloqa</h4>
        <ul>
          <li>+998 71 000 00 00</li>
          <li>fikr@smartgaz.uz</li>
          <li>Dush–Jum, 9:00–18:00</li>
        </ul>
      </div>
      <div class="mualliflik">
        <span>© <?= date('Y') ?> SmartGaz. Veb tizimlari fanidan mustaqil ta'lim loyihasi. PHP <?= PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION ?> + MySQL</span>
        <span>Muallif: <?= e(MUALLIF) ?></span>
      </div>
    </div>
  </footer>
  <?= flash_chiqar() ?>
  <script src="<?= $ildiz ?>js/main.js"></script>
</body>
</html>
