<?php
require_once __DIR__ . '/../includes/functions.php';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    unset($_SESSION['admin']);
    session_regenerate_id(true);
    flash('Tizimdan chiqdingiz');
}
yonalt('../index.php');
