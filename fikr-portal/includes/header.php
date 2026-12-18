<?php
/**
 * Umumiy sarlavha. Sahifa uni chaqirishdan oldin quyidagilarni belgilaydi:
 *   $sarlavha — <title> uchun sahifa nomi
 *   $faol     — menyudagi faol band (fayl nomi)
 *   $ildiz    — sayt ildiziga nisbiy yo'l ('' yoki '../' — admin papkasi uchun)
 */
$ildiz = $ildiz ?? '';
$faol = $faol ?? '';
$menyu = [
    'index.php'      => 'Bosh sahifa',
    'fikr.php'       => 'Fikr bildirish',
    'fikrlar.php'    => 'Fikrlar',
    'kuzatish.php'   => 'Kuzatish',
    'statistika.php' => 'Statistika',
    'haqida.php'     => 'Loyiha haqida',
];
?>
<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="SmartGaz Fikr — gaz ballonlarini yetkazib berish xizmati haqida fikr, taklif va shikoyat qoldirish portali">
  <meta name="author" content="<?= e(MUALLIF) ?>">
  <title><?= e($sarlavha ?? SAYT_NOMI) ?> | <?= SAYT_NOMI ?></title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%23e8501c'/%3E%3Cpath d='M16 6c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z' fill='%23fff'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="<?= $ildiz ?>css/style.css">
  <script>try { if (localStorage.getItem("mavzu") === "tun") document.documentElement.dataset.mavzu = "tun"; } catch (e) {}</script>
</head>
<body>
  <header class="header">
    <div class="konteyner">
      <a href="<?= $ildiz ?>index.php" class="logo"><svg class="logo-belgi" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#e8501c"/><path d="M16 6c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" fill="#fff"/></svg><span>SmartGaz <small>Fikr</small></span></a>
      <nav>
        <ul class="menyu">
          <?php foreach ($menyu as $fayl => $nom): ?>
            <li><a href="<?= $ildiz . $fayl ?>"<?= $faol === $fayl ? ' class="faol"' : '' ?>><?= e($nom) ?></a></li>
          <?php endforeach; ?>
          <li><a href="<?= $ildiz ?>admin/index.php"<?= $faol === 'admin' ? ' class="faol"' : '' ?>>Admin</a></li>
          <li><a href="<?= SMARTGAZ_URL ?>" class="tashqi" target="_blank" rel="noopener">SmartGaz ↗</a></li>
        </ul>
      </nav>
      <div class="ong">
        <button class="mavzu-tugma" type="button" aria-label="Kunduzgi / tungi rejim">🌙</button>
        <button class="menyu-tugma" type="button" aria-label="Menyu">☰</button>
      </div>
    </div>
  </header>
