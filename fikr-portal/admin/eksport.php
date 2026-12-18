<?php
/** Barcha murojaatlarni Excel'da ochiladigan CSV fayl sifatida yuklab berish */
require_once __DIR__ . '/../includes/functions.php';
admin_talab();

header('Content-Type: text/csv; charset=utf-8');
header('Content-Disposition: attachment; filename="fikrlar_' . date('Y-m-d') . '.csv"');

$out = fopen('php://output', 'w');
fwrite($out, "\xEF\xBB\xBF");   // BOM — Excel o'zbekcha harflarni to'g'ri ko'rsatishi uchun
fputcsv($out, ['Raqam', 'Sana', 'Ism', 'Email', 'Mahalla', 'Kvitansiya', 'Manba', 'Kategoriya', 'Baho', 'Mavzu', 'Matn', 'Holat', 'Javob', 'Foydali'], ';');
foreach (q('SELECT * FROM v_fikrlar ORDER BY id')->fetchAll() as $f) {
    fputcsv($out, ['F-' . $f['id'], $f['yaratilgan'], $f['ism'], $f['email'], $f['mahalla'], $f['buyurtma'], $f['manba'], $f['kategoriya_nomi'], $f['baho'],
                   $f['mavzu'], $f['xabar'], HOLATLAR[$f['holat']], $f['javob'], $f['foydali']], ';');
}
fclose($out);
