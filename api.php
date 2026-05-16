<?php
header('Content-Type: application/json');
require 'config.php';

$action = $_POST['action'] ?? '';

if ($action == 'register') {
    $nama = $_POST['nama'];
    $username = $_POST['username'];
    $password = password_hash($_POST['password'], PASSWORD_DEFAULT); 
    $gender = $_POST['gender'] ?? 'L'; 
    $role = 'mahasiswa';
    
    $pairing_code = 'KOS-' . strtoupper(substr(md5(uniqid()), 0, 4));

    $stmt = $conn->prepare("SELECT id FROM users WHERE username = ?");
    $stmt->bind_param("s", $username);
    $stmt->execute();
    $cek = $stmt->get_result();
    if ($cek->num_rows > 0) {
        echo json_encode(["status" => "error", "message" => "Username sudah digunakan!"]);
        exit;
    }

    $stmt = $conn->prepare("INSERT INTO users (nama, username, password, gender, role, pairing_code) VALUES (?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("ssssss", $nama, $username, $password, $gender, $role, $pairing_code);
    
    if ($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Akun berhasil dibuat!", "pairing_code" => $pairing_code]);
    } else {
        echo json_encode(["status" => "error", "message" => "Gagal membuat akun."]);
    }
    $stmt->close();
}

elseif ($action == 'login_mahasiswa') {
    $username = $_POST['username'];
    $password = $_POST['password'];

    $stmt = $conn->prepare("SELECT id, nama, password, gender, pairing_code, current_streak FROM users WHERE username = ? AND role = 'mahasiswa'");
    $stmt->bind_param("s", $username);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $user = $result->fetch_assoc();
        if (password_verify($password, $user['password'])) {
            echo json_encode([
                "status" => "success", 
                "user_id" => $user['id'],
                "nama" => $user['nama'],
                "gender" => $user['gender'], 
                "pairing_code" => $user['pairing_code'],
                "current_streak" => $user['current_streak']
            ]);
        } else {
            echo json_encode(["status" => "error", "message" => "Password salah!"]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "Username tidak ditemukan!"]);
    }
    $stmt->close();
}

elseif ($action == 'submit_log') {
    $user_id = (int)$_POST['user_id'];
    $sleep = (int)$_POST['sleep'];
    $veggie = $_POST['veggie'];
    $mood = $_POST['mood'];

    $cek = $conn->query("SELECT id FROM daily_logs WHERE user_id = $user_id AND tanggal = CURRENT_DATE");
    
    if ($cek->num_rows > 0) {
        $stmt = $conn->prepare("UPDATE daily_logs SET sleep_hours=?, veggie_intake=?, mood=?, is_validated=0, parent_message=NULL WHERE user_id=? AND tanggal=CURRENT_DATE");
        $stmt->bind_param("issi", $sleep, $veggie, $mood, $user_id);
    } else {
        $stmt = $conn->prepare("INSERT INTO daily_logs (user_id, sleep_hours, veggie_intake, mood, is_validated) VALUES (?, ?, ?, ?, 0)");
        $stmt->bind_param("iiss", $user_id, $sleep, $veggie, $mood);
    }

    if ($stmt->execute()) {
        echo json_encode(["status" => "success", "message" => "Jurnal berhasil disimpan!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Gagal menyimpan data."]);
    }
    $stmt->close();
} 

elseif ($action == 'get_parent_status') {
    $pairing_code = $_POST['pairing_code'];

    $stmt = $conn->prepare("SELECT id, nama, gender, emergency_status, emergency_message, current_streak, no_sos FROM users WHERE pairing_code = ? AND role = 'mahasiswa'");
    $stmt->bind_param("s", $pairing_code);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows == 0) {
        echo json_encode(["status" => "error", "message" => "Kode pairing tidak valid."]);
        exit;
    }

    $anak = $result->fetch_assoc();
    $anak_id = $anak['id'];
    $no_sos_anak = $anak['no_sos'] ?? '+628000000000';
    
    $emergency_status = (int)$anak['emergency_status'];
    $emergency_message = $anak['emergency_message'];

    $today_log = $conn->query("SELECT is_validated FROM daily_logs WHERE user_id = $anak_id AND tanggal = CURRENT_DATE");
    $needs_validation = false;
    if ($today_log->num_rows > 0) {
        $log_data = $today_log->fetch_assoc();
        if ($log_data['is_validated'] == 0) {
            $needs_validation = true; 
        }
    }

    $logs = $conn->query("SELECT sleep_hours, veggie_intake, mood FROM daily_logs WHERE user_id = $anak_id ORDER BY tanggal DESC LIMIT 3");
    if ($logs->num_rows == 0) {
         echo json_encode([
             "status" => "success", "anak_id" => $anak_id, "nama" => $anak['nama'], 
             "color_code" => "yellow", "desc" => "Belum ada catatan kesehatan minggu ini.", 
             "needs_validation" => false, "emergency_status" => $emergency_status, "emergency_message" => $emergency_message, "current_streak" => (int)$anak['current_streak'],
             "no_sos" => $no_sos_anak
         ]);
         exit;
    }
    
    $total_sleep = 0; $count = 0;
    while($row = $logs->fetch_assoc()) { $total_sleep += $row['sleep_hours']; $count++; }
    $avg_sleep = $total_sleep / $count;

    if ($avg_sleep >= 6) {
        $color = 'green';
        $desc = "Pola tidur dan nutrisi {$anak['nama']} cukup teratur.";
    } elseif ($avg_sleep >= 4) {
        $color = 'yellow';
        $desc = "Indikator stamina menurun. Kemungkinan karena kurang istirahat.";
    } else {
        $color = 'red';
        $desc = "Pola hidup sangat tidak teratur. Indikator menunjukkan akumulasi kurang tidur.";
    }

    if ($anak['gender'] == 'P') {
        $q_mens = $conn->query("SELECT start_date FROM menstrual_logs WHERE user_id = $anak_id ORDER BY start_date DESC LIMIT 1");
        if ($q_mens->num_rows > 0) {
            $mens = $q_mens->fetch_assoc();
            $diff_days = round((time() - strtotime($mens['start_date'])) / 86400);
            if ($diff_days >= 0 && $diff_days <= 5) {
                $color = ($color == 'red') ? 'red' : 'yellow'; 
                $desc = "Sistem mencatat ada fluktuasi siklus fisik alami minggu ini. Berikan semangat ekstra.";
            }
        }
    }

    $q_trend = $conn->query("SELECT tanggal, sleep_hours, veggie_intake, mood FROM daily_logs WHERE user_id = $anak_id ORDER BY tanggal DESC LIMIT 7");
    $trend_data = [];
    while($r = $q_trend->fetch_assoc()) {
        $s = 0;
        if ($r['sleep_hours'] >= 7) $s += 50; elseif ($r['sleep_hours'] >= 5) $s += 30; else $s += 10;
        if ($r['veggie_intake'] == 'good') $s += 30; elseif ($r['veggie_intake'] == 'low') $s += 15; else $s += 0;
        if ($r['mood'] == 'excellent' || $r['mood'] == 'good') $s += 20; elseif ($r['mood'] == 'tired') $s += 10; else $s += 0;
        
        if ($s >= 70) $c = 'success'; elseif ($s >= 40) $c = 'warning'; else $c = 'danger';
        $trend_data[] = ["tanggal" => date('d M', strtotime($r['tanggal'])), "color" => $c, "score" => $s];
    }
    $trend_data = array_reverse($trend_data); 

    $last_log = "Belum ada";
    $q_last = $conn->query("SELECT tanggal FROM daily_logs WHERE user_id = $anak_id ORDER BY tanggal DESC LIMIT 1");
    if($q_last->num_rows > 0) { $last_log = date('d F Y', strtotime($q_last->fetch_assoc()['tanggal'])); }

    $q_finance = $conn->query("SELECT SUM(nominal) as total_out FROM keuangan WHERE user_id = $anak_id AND jenis = 'pengeluaran' AND tanggal >= DATE(NOW() - INTERVAL 7 DAY)");
    $finance_weekly = 0;
    if($q_finance && $q_finance->num_rows > 0) {
        $f = $q_finance->fetch_assoc();
        $finance_weekly = (float)($f['total_out'] ?? 0);
    }

    echo json_encode([
        "status" => "success",
        "anak_id" => $anak_id, 
        "nama" => $anak['nama'],
        "current_streak" => (int)$anak['current_streak'], 
        "color_code" => $color,
        "desc" => $desc,
        "needs_validation" => $needs_validation,
        "trend" => $trend_data,
        "last_log" => $last_log,
        "finance_weekly" => $finance_weekly,
        "emergency_status" => $emergency_status,
        "emergency_message" => $emergency_message,
        "no_sos" => $no_sos_anak
    ]);
}

elseif ($action == 'get_monthly_report') {
    $pairing_code = $_POST['pairing_code'];
    
    // Ambil bulan dan tahun dari POST, jika tidak ada maka gunakan bulan sekarang
    $pilihan_bulan = isset($_POST['bulan']) ? (int)$_POST['bulan'] : (int)date('m');
    $pilihan_tahun = isset($_POST['tahun']) ? (int)$_POST['tahun'] : (int)date('Y');

    $stmt = $conn->prepare("SELECT id FROM users WHERE pairing_code = ? AND role = 'mahasiswa'");
    $stmt->bind_param("s", $pairing_code);
    $stmt->execute();
    $res = $stmt->get_result();
    if ($res->num_rows == 0) {
        echo json_encode(["status" => "error", "message" => "Kode tidak valid."]);
        exit;
    }
    $anak_id = $res->fetch_assoc()['id'];

    // Query Pengeluaran berdasarkan bulan & tahun pilihan
    $q_uang = $conn->query("SELECT SUM(nominal) as total FROM keuangan WHERE user_id = $anak_id AND jenis = 'pengeluaran' AND MONTH(tanggal) = $pilihan_bulan AND YEAR(tanggal) = $pilihan_tahun");
    $pengeluaran = $q_uang->fetch_assoc()['total'] ?? 0;

    // Query Tidur berdasarkan bulan & tahun pilihan
    $q_tidur = $conn->query("SELECT AVG(sleep_hours) as avg_sleep FROM daily_logs WHERE user_id = $anak_id AND MONTH(tanggal) = $pilihan_bulan AND YEAR(tanggal) = $pilihan_tahun");
    $avg_sleep = round($q_tidur->fetch_assoc()['avg_sleep'] ?? 0, 1);

    // Query Mood dominan
    $q_mood = $conn->query("SELECT mood, COUNT(mood) as jml FROM daily_logs WHERE user_id = $anak_id AND MONTH(tanggal) = $pilihan_bulan AND YEAR(tanggal) = $pilihan_tahun GROUP BY mood ORDER BY jml DESC LIMIT 1");
    $dominant_mood = "Belum Ada";
    if ($q_mood && $q_mood->num_rows > 0) {
        $mood_raw = $q_mood->fetch_assoc()['mood'];
        $mood_map = ['excellent' => 'Sangat Baik 😆', 'good' => 'Biasa Saja 🙂', 'tired' => 'Agak Capek 😮‍💨', 'stressed' => 'Sangat Stres 🤯'];
        $dominant_mood = $mood_map[$mood_raw] ?? 'Biasa Saja 🙂';
    }

    $bulan_indo = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    $nama_bulan = $bulan_indo[$pilihan_bulan] . ' ' . $pilihan_tahun;

    echo json_encode([
        "status" => "success",
        "pengeluaran" => $pengeluaran,
        "avg_sleep" => $avg_sleep,
        "dominant_mood" => $dominant_mood,
        "bulan" => $nama_bulan
    ]);
}

elseif ($action == 'get_finances') {
    $user_id = (int)$_POST['user_id'];
    
    $q_balance = $conn->query("SELECT 
        SUM(CASE WHEN jenis = 'pemasukan' THEN nominal ELSE 0 END) as total_in,
        SUM(CASE WHEN jenis = 'pengeluaran' THEN nominal ELSE 0 END) as total_out
        FROM keuangan WHERE user_id = $user_id AND MONTH(tanggal) = MONTH(CURRENT_DATE)");
    $bal = $q_balance->fetch_assoc();
    
    $total_in = (float)($bal['total_in'] ?? 0);
    $total_out = (float)($bal['total_out'] ?? 0);
    $saldo = $total_in - $total_out;

    $q_history = $conn->query("SELECT id, jenis, nominal, keterangan, tanggal FROM keuangan WHERE user_id = $user_id ORDER BY tanggal DESC, id DESC LIMIT 30");
    $history = [];
    while($r = $q_history->fetch_assoc()) { $history[] = $r; }

    echo json_encode([
        "status" => "success", 
        "saldo" => $saldo, 
        "total_in" => $total_in,
        "total_out" => $total_out,
        "history" => $history
    ]);
}

elseif ($action == 'export_finance_csv') {
    $user_id = (int)$_POST['user_id'];
    $bulan = (int)$_POST['bulan'];
    $tahun = (int)$_POST['tahun'];

    // Header untuk memberi tahu browser bahwa ini adalah file download
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename=Laporan_KosCare_' . $bulan . '_' . $tahun . '.csv');

    $output = fopen('php://output', 'w');
    fputcsv($output, ['Tanggal', 'Jenis', 'Keterangan', 'Nominal (Rp)']);

    $query = "SELECT tanggal, jenis, keterangan, nominal 
              FROM keuangan 
              WHERE user_id = $user_id 
              AND MONTH(tanggal) = $bulan 
              AND YEAR(tanggal) = $tahun 
              ORDER BY tanggal ASC";
    
    $result = $conn->query($query);

    while ($row = $result->fetch_assoc()) {
        $row['nominal'] = number_format($row['nominal'], 0, ',', '.');
        fputcsv($output, $row);
    }
    
    fclose($output);
    exit; 
}

elseif ($action == 'validate_streak') {
    $pairing_code = $_POST['pairing_code'];
    $msg = $conn->real_escape_string($_POST['message'] ?? 'Semangat terus ya! ❤️');
    $today = date('Y-m-d');

    $stmt = $conn->prepare("SELECT id, current_streak, last_log_date FROM users WHERE pairing_code = ? AND role = 'mahasiswa'");
    $stmt->bind_param("s", $pairing_code);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows > 0) {
        $anak = $result->fetch_assoc();
        $anak_id = $anak['id'];
        $streak = (int)$anak['current_streak'];
        $last_date = $anak['last_log_date'];

        $cek_log = $conn->query("SELECT id FROM daily_logs WHERE user_id = $anak_id AND tanggal = '$today' AND is_validated = 0");
        
        if ($cek_log->num_rows > 0) {
            if ($last_date == date('Y-m-d', strtotime('-1 day'))) { $streak++; } 
            elseif ($last_date != $today) { $streak = 1; }
            
            $conn->query("UPDATE users SET current_streak = $streak, last_log_date = '$today' WHERE id = $anak_id");
            $conn->query("UPDATE daily_logs SET is_validated = 1, parent_message = '$msg' WHERE user_id = $anak_id AND tanggal = '$today'");

            echo json_encode(["status" => "success", "new_streak" => $streak]);
        } else {
            echo json_encode(["status" => "error", "message" => "Jurnal sudah divalidasi atau belum diisi oleh anak."]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "Kode pairing tidak ditemukan."]);
    }
    $stmt->close(); 
}

elseif ($action == 'check_student_updates') {
    $user_id = (int)$_POST['user_id'];
    $today = date('Y-m-d');

    $stmt = $conn->query("SELECT is_validated, sleep_hours, veggie_intake, mood, parent_message FROM daily_logs WHERE user_id = $user_id AND tanggal = '$today'");
    
    $is_validated = 0; $stamina = 0; $has_log = false; $parent_message = "";

    if ($stmt->num_rows > 0) {
        $has_log = true;
        $log = $stmt->fetch_assoc();
        $is_validated = (int)$log['is_validated'];
        $parent_message = $log['parent_message'] ?? 'Semangat terus ya! ❤️'; 
        
        $sleep = (int)$log['sleep_hours']; $veggie = $log['veggie_intake']; $mood = $log['mood'];
        
        if ($sleep >= 7) $stamina += 50; elseif ($sleep >= 5) $stamina += 30; else $stamina += 10;
        if ($veggie == 'good') $stamina += 30; elseif ($veggie == 'low') $stamina += 15; else $stamina += 0;
        if ($mood == 'excellent' || $mood == 'good') $stamina += 20; elseif ($mood == 'tired') $stamina += 10; else $stamina += 0;
    }

    $q_user = $conn->query("SELECT current_streak, emergency_status FROM users WHERE id = $user_id");
    $streak = 0;
    $emergency_status = 0;
    if ($q_user->num_rows > 0) {
        $u = $q_user->fetch_assoc();
        $streak = (int)$u['current_streak'];
        $emergency_status = (int)$u['emergency_status'];
    }

    echo json_encode(["status" => "success", "is_validated" => $is_validated, "current_streak" => $streak, "stamina" => $stamina, "has_log" => $has_log, "parent_message" => $parent_message, "emergency_status" => $emergency_status]);
}

elseif ($action == 'add_transaction') {
    $user_id = (int)$_POST['user_id'];
    $jenis = $_POST['jenis']; 
    $nominal = (float)$_POST['nominal'];
    $keterangan = $conn->real_escape_string($_POST['keterangan']);
    $today = date('Y-m-d');

    $stmt = $conn->prepare("INSERT INTO keuangan (user_id, jenis, nominal, keterangan, tanggal) VALUES (?, ?, ?, ?, ?)");
    $stmt->bind_param("isdss", $user_id, $jenis, $nominal, $keterangan, $today);
    
    if ($stmt->execute()) { echo json_encode(["status" => "success"]); } 
    else { echo json_encode(["status" => "error", "message" => "Gagal mencatat transaksi."]); }
    $stmt->close();
}

elseif ($action == 'delete_transaction') {
    $trx_id = (int)$_POST['trx_id'];
    $stmt = $conn->prepare("DELETE FROM keuangan WHERE id = ?");
    $stmt->bind_param("i", $trx_id);
    $stmt->execute();
    echo json_encode(["status" => "success"]);
}

elseif ($action == 'get_finance_chart') {
    $user_id = (int)$_POST['user_id'];
    $query = "SELECT tanggal, SUM(nominal) as total_pengeluaran FROM keuangan WHERE user_id = $user_id AND jenis = 'pengeluaran' AND tanggal >= DATE(NOW() - INTERVAL 7 DAY) GROUP BY tanggal ORDER BY tanggal ASC";
    $result = $conn->query($query);
    
    $labels = []; $data_out = [];
    while ($row = $result->fetch_assoc()) {
        $labels[] = date('d M', strtotime($row['tanggal']));
        $data_out[] = $row['total_pengeluaran'];
    }
    echo json_encode(["status" => "success", "labels" => $labels, "data" => $data_out]);
}

elseif ($action == 'log_menstruation') {
    $user_id = (int)$_POST['user_id']; $today = date('Y-m-d');
    
    // Otomatis buat tabel jika belum ada!
    $conn->query("CREATE TABLE IF NOT EXISTS menstrual_logs (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT, start_date DATE)");
    
    $cek = $conn->query("SELECT id FROM menstrual_logs WHERE user_id = $user_id AND start_date = '$today'");
    if($cek && $cek->num_rows == 0){ $conn->query("INSERT INTO menstrual_logs (user_id, start_date) VALUES ($user_id, '$today')"); }
    echo json_encode(["status" => "success", "message" => "Siklus dicatat secara privat."]);
}

elseif ($action == 'get_cycle_prediction') {
    $user_id = (int)$_POST['user_id'];

    // Otomatis buat tabel jika belum ada!
    $conn->query("CREATE TABLE IF NOT EXISTS menstrual_logs (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT, start_date DATE)");

    $q_mens = $conn->query("SELECT start_date FROM menstrual_logs WHERE user_id = $user_id ORDER BY start_date DESC LIMIT 1");
    if ($q_mens && $q_mens->num_rows > 0) {
        $last_cycle = $q_mens->fetch_assoc()['start_date'];
        $next_start = date('Y-m-d', strtotime($last_cycle . ' + 28 days'));
        $next_end = date('Y-m-d', strtotime($next_start . ' + 4 days'));
        $bulan = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        $format_last = date('d', strtotime($last_cycle)) . ' ' . $bulan[(int)date('m', strtotime($last_cycle))] . ' ' . date('Y', strtotime($last_cycle));
        $format_start = date('d', strtotime($next_start)) . ' ' . $bulan[(int)date('m', strtotime($next_start))] . ' ' . date('Y', strtotime($next_start));
        $format_end = date('d', strtotime($next_end)) . ' ' . $bulan[(int)date('m', strtotime($next_end))] . ' ' . date('Y', strtotime($next_end));
        echo json_encode(["status" => "success", "has_data" => true, "last_cycle" => $format_last, "next_start" => $format_start, "next_end" => $format_end]);
    } else { echo json_encode(["status" => "success", "has_data" => false]); }
}

elseif ($action == 'send_chat') {
    $user_id = (int)$_POST['user_id'];
    $sender_role = $_POST['sender_role']; 
    $message = $conn->real_escape_string($_POST['message']);

    if (!empty($message)) {
        $conn->query("INSERT INTO chats (user_id, sender_role, message) VALUES ($user_id, '$sender_role', '$message')");
        echo json_encode(["status" => "success"]);
    } else {
        echo json_encode(["status" => "error"]);
    }
}

elseif ($action == 'get_chats') {
    $user_id = (int)$_POST['user_id'];
    $result = $conn->query("SELECT sender_role, message, DATE_FORMAT(waktu, '%H:%i') as jam FROM chats WHERE user_id = $user_id ORDER BY waktu ASC");
    $chats = [];
    while ($row = $result->fetch_assoc()) {
        $chats[] = $row;
    }
    echo json_encode(["status" => "success", "data" => $chats]);
}

elseif ($action == 'trigger_sos') {
    $user_id = (int)$_POST['user_id'];
    $msg = $conn->real_escape_string($_POST['message']);
    
    $conn->query("UPDATE users SET emergency_status = 1, emergency_message = '$msg' WHERE id = $user_id");
    echo json_encode(["status" => "success"]);
}

elseif ($action == 'resolve_sos') {
    $pairing_code = $_POST['pairing_code'];
    
    $conn->query("UPDATE users SET emergency_status = 0, emergency_message = NULL WHERE pairing_code = '$pairing_code'");
    echo json_encode(["status" => "success"]);
}

elseif ($action == 'update_profile') {
    $user_id = (int)$_POST['user_id'];
    $nama = $conn->real_escape_string($_POST['nama']);
    $no_sos = isset($_POST['no_sos']) ? $conn->real_escape_string($_POST['no_sos']) : null;
    $password_baru = $_POST['password'];

    if (!empty($password_baru)) {
        $pw_hashed = password_hash($password_baru, PASSWORD_DEFAULT);
        $stmt = $conn->prepare("UPDATE users SET nama = ?, no_sos = ?, password = ? WHERE id = ?");
        $stmt->bind_param("sssi", $nama, $no_sos, $pw_hashed, $user_id);
    } else {
        $stmt = $conn->prepare("UPDATE users SET nama = ?, no_sos = ? WHERE id = ?");
        $stmt->bind_param("ssi", $nama, $no_sos, $user_id);
    }

    if ($stmt->execute()) {
        echo json_encode(["status" => "success", "nama" => $nama, "no_sos" => $no_sos]);
    } else {
        echo json_encode(["status" => "error", "message" => "Gagal memperbarui profil."]);
    }
    $stmt->close();
}

elseif ($action == 'get_todos') {
    $user_id = (int)$_POST['user_id'];
    $result = $conn->query("SELECT * FROM todo_list WHERE user_id = $user_id ORDER BY is_done ASC, id DESC");
    $todos = [];
    while ($row = $result->fetch_assoc()) {
        $todos[] = $row;
    }
    echo json_encode(["status" => "success", "data" => $todos]);
}

elseif ($action == 'add_todo') {
    $user_id = (int)$_POST['user_id'];
    $task = $conn->real_escape_string($_POST['task']);
    $stmt = $conn->prepare("INSERT INTO todo_list (user_id, task) VALUES (?, ?)");
    $stmt->bind_param("is", $user_id, $task);
    if ($stmt->execute()) {
        echo json_encode(["status" => "success"]);
    } else {
        echo json_encode(["status" => "error"]);
    }
    $stmt->close();
}

elseif ($action == 'toggle_todo') {
    $id = (int)$_POST['id'];
    $is_done = (int)$_POST['is_done'];
    $conn->query("UPDATE todo_list SET is_done = $is_done WHERE id = $id");
    echo json_encode(["status" => "success"]);
}

elseif ($action == 'delete_todo') {
    $id = (int)$_POST['id'];
    $conn->query("DELETE FROM todo_list WHERE id = $id");
    echo json_encode(["status" => "success"]);
}

elseif ($action == 'get_master_makanan') {
    $cek_tabel = $conn->query("SHOW TABLES LIKE 'master_makanan'");
    if ($cek_tabel->num_rows > 0) {
        $count_res = $conn->query("SELECT COUNT(*) as jml FROM master_makanan");
        if ($count_res && $count_res->fetch_assoc()['jml'] < 40) {
            $conn->query("DROP TABLE master_makanan");
        }
    }

    $conn->query("CREATE TABLE IF NOT EXISTS master_makanan (
        id_makanan VARCHAR(50) PRIMARY KEY, nama_menu VARCHAR(100), kategori VARCHAR(50), kalori INT
    )");

    $cek_isi = $conn->query("SELECT COUNT(*) as jml FROM master_makanan");
    if ($cek_isi && $cek_isi->fetch_assoc()['jml'] == 0) {
        $sql_insert = "INSERT INTO master_makanan (id_makanan, nama_menu, kategori, kalori) VALUES
        ('nasi_putih', 'Nasi Putih (1 Centong/Porsi)', '🍱 Makanan Berat', 204),
        ('nasi_padang_rendang', 'Nasi Padang Lauk Rendang', '🍱 Makanan Berat', 650),
        ('nasi_padang_ayam', 'Nasi Padang Ayam Bakar/Gulai', '🍱 Makanan Berat', 600),
        ('nasi_goreng_biasa', 'Nasi Goreng Biasa', '🍱 Makanan Berat', 450),
        ('nasi_goreng_spesial', 'Nasi Goreng Spesial (+Telur & Ayam)', '🍱 Makanan Berat', 600),
        ('nasi_ayam_geprek', 'Nasi Ayam Geprek', '🍱 Makanan Berat', 550),
        ('nasi_ayam_penyet', 'Nasi Ayam Penyet', '🍱 Makanan Berat', 500),
        ('nasi_pecel_lele', 'Nasi Pecel Lele', '🍱 Makanan Berat', 520),
        ('nasi_uduk', 'Nasi Uduk (Tanpa Lauk)', '🍱 Makanan Berat', 260),
        ('nasi_kuning', 'Nasi Kuning (Tanpa Lauk)', '🍱 Makanan Berat', 250),
        ('nasi_rames', 'Nasi Rames Sayur + Lauk Standar', '🍱 Makanan Berat', 450),
        ('nasi_gila', 'Nasi Gila (Nasi + Tumisan Sosis Telur)', '🍱 Makanan Berat', 580),
        ('indomie_goreng', 'Indomie Goreng Instan', '🍱 Makanan Berat', 380),
        ('indomie_goreng_telur', 'Indomie Goreng + Telur', '🍱 Makanan Berat', 450),
        ('indomie_kuah', 'Indomie Kuah Instan', '🍱 Makanan Berat', 320),
        ('indomie_kuah_telur', 'Indomie Kuah + Telur', '🍱 Makanan Berat', 390),
        ('bubur_ayam', 'Bubur Ayam Porsi Lengkap', '🍱 Makanan Berat', 350),
        ('bakso_sapi', 'Bakso Sapi/Urat (1 Porsi dg Mie)', '🍱 Makanan Berat', 400),
        ('mie_ayam', 'Mie Ayam Pangsit', '🍱 Makanan Berat', 450),
        ('soto_ayam', 'Soto Ayam + Nasi Putih', '🍱 Makanan Berat', 450),
        ('soto_daging', 'Soto Daging/Betawi + Nasi', '🍱 Makanan Berat', 550),
        ('telur_dadar', 'Telur Dadar', '🥗 Sayur & Lauk', 150),
        ('telur_ceplok', 'Telur Ceplok (Mata Sapi)', '🥗 Sayur & Lauk', 130),
        ('telur_rebus', 'Telur Rebus (1 Butir)', '🥗 Sayur & Lauk', 80),
        ('telur_asin', 'Telur Asin', '🥗 Sayur & Lauk', 140),
        ('ayam_goreng', 'Ayam Goreng Bagian Paha/Dada', '🥗 Sayur & Lauk', 250),
        ('ayam_bakar', 'Ayam Bakar Kecap', '🥗 Sayur & Lauk', 200),
        ('ikan_nila_goreng', 'Ikan Nila/Mujaher Goreng', '🥗 Sayur & Lauk', 220),
        ('ikan_lele_goreng', 'Ikan Lele Goreng (1 Ekor)', '🥗 Sayur & Lauk', 180),
        ('tahu_goreng', 'Tahu Goreng (1 Buah)', '🥗 Sayur & Lauk', 70),
        ('tempe_goreng', 'Tempe Goreng (1 Potong)', '🥗 Sayur & Lauk', 70),
        ('orek_tempe', 'Orek Tempe Manis (1 Porsi Kecil)', '🥗 Sayur & Lauk', 150),
        ('perkedel_kentang', 'Perkedel Kentang (1 Buah)', '🥗 Sayur & Lauk', 80),
        ('sayur_sop', 'Sayur Sop Bening (1 Mangkuk)', '🥗 Sayur & Lauk', 80),
        ('sayur_asem', 'Sayur Asem (1 Mangkuk)', '🥗 Sayur & Lauk', 90),
        ('sayur_lodeh', 'Sayur Lodeh (1 Mangkuk)', '🥗 Sayur & Lauk', 150),
        ('tumis_kangkung', 'Tumis Kangkung / Cah Kangkung', '🥗 Sayur & Lauk', 120),
        ('capcay', 'Capcay Kuah/Goreng', '🥗 Sayur & Lauk', 150),
        ('gado_gado', 'Gado-Gado (Tanpa Nasi/Lontong)', '🥗 Sayur & Lauk', 300),
        ('ketoprak', 'Ketoprak Jakarta', '🥗 Sayur & Lauk', 400),
        ('sate_ayam', 'Sate Ayam Bumbu Kacang (10 Tusuk)', '🥗 Sayur & Lauk', 350),
        ('gorengan_bakwan', 'Bakwan / Bala-Bala (1 Buah)', '🍘 Camilan', 140),
        ('gorengan_tahu_isi', 'Tahu Isi / Gehu (1 Buah)', '🍘 Camilan', 130),
        ('gorengan_pisang', 'Pisang Goreng (1 Buah)', '🍘 Camilan', 150),
        ('martabak_telur', 'Martabak Telur (1 Potong)', '🍘 Camilan', 120),
        ('martabak_manis', 'Martabak Manis / Terang Bulan (1 Potong)', '🍘 Camilan', 250),
        ('roti_bakar', 'Roti Bakar Cokelat Keju (1 Porsi)', '🍘 Camilan', 450),
        ('siomay', 'Siomay Bandung (Campur 5 Biji)', '🍘 Camilan', 300),
        ('batagor', 'Batagor (1 Porsi)', '🍘 Camilan', 400),
        ('cilok', 'Cilok Bumbu Kacang (10 Biji)', '🍘 Camilan', 250),
        ('cireng', 'Cireng (1 Buah)', '🍘 Camilan', 70),
        ('seblak', 'Seblak Kerupuk Pedas (1 Porsi)', '🍘 Camilan', 350),
        ('basreng', 'Basreng (Bakso Goreng Pedas - 1 Bungkus)', '🍘 Camilan', 200),
        ('kerupuk_putih', 'Kerupuk Putih Kaleng (1 Buah)', '🍘 Camilan', 65),
        ('biskuit', 'Biskuit / Roma Kelapa (3 Keping)', '🍘 Camilan', 130),
        ('buah_pisang', 'Buah Pisang (1 Buah)', '🍘 Camilan', 90),
        ('buah_apel', 'Buah Apel (1 Buah)', '🍘 Camilan', 95),
        ('air_mineral', 'Air Mineral / Air Putih', '🥤 Minuman', 0),
        ('es_teh_manis', 'Es Teh Manis', '🥤 Minuman', 120),
        ('es_teh_tawar', 'Es Teh Tawar', '🥤 Minuman', 5),
        ('es_jeruk', 'Es Jeruk Manis', '🥤 Minuman', 110),
        ('kopi_hitam', 'Kopi Hitam (Pakai Gula)', '🥤 Minuman', 80),
        ('kopi_susu', 'Kopi Susu / Kopi Kenangan', '🥤 Minuman', 180),
        ('susu_uht', 'Susu UHT / Kotak 200ml', '🥤 Minuman', 130),
        ('susu_beruang', 'Susu Bear Brand', '🥤 Minuman', 120),
        ('boba_milk_tea', 'Boba Milk Tea (Brown Sugar)', '🥤 Minuman', 350),
        ('thai_tea', 'Thai Tea', '🥤 Minuman', 250),
        ('jus_alpukat', 'Jus Alpukat (Pakai Gula & Susu Kental)', '🥤 Minuman', 250),
        ('jus_mangga', 'Jus Mangga', '🥤 Minuman', 150),
        ('wedang_jahe', 'Wedang Jahe', '🥤 Minuman', 80)";
        $conn->query($sql_insert);
    }

    $res = $conn->query("SELECT * FROM master_makanan ORDER BY kategori ASC, nama_menu ASC");
    $data = [];
    if($res) { while($r = $res->fetch_assoc()) { $data[] = $r; } }
    
    echo json_encode(["status" => "success", "data" => $data]);
}

elseif ($action == 'submit_food_log') {
    $user_id = (int)$_POST['user_id'];
    $id_makanan = $_POST['id_makanan'];
    $porsi = (float)$_POST['porsi'];
    $harga = !empty($_POST['harga']) ? (float)$_POST['harga'] : 0;

    $q_kalori = $conn->query("SELECT kalori, nama_menu FROM master_makanan WHERE id_makanan = '$id_makanan'");
    if($q_kalori && $q_kalori->num_rows > 0) {
        $dt = $q_kalori->fetch_assoc();
        $kalori_dasar = (int)$dt['kalori'];
        $nama_label = $dt['nama_menu'];
    } else {
        $kalori_dasar = 0;
        $nama_label = ucwords(str_replace('_', ' ', $id_makanan));
    }
    
    $total_kalori = $kalori_dasar * $porsi;

    $warna_css = 'bg-success';
    if ($total_kalori > 600) { $warna_css = 'bg-danger'; } 
    elseif ($total_kalori >= 400) { $warna_css = 'bg-warning text-dark'; }

    $conn->query("CREATE TABLE IF NOT EXISTS riwayat_makanan (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT,
        nama_menu VARCHAR(100),
        porsi FLOAT,
        total_kalori INT,
        harga DECIMAL(10,2),
        warna_kategori VARCHAR(50),
        tanggal DATE DEFAULT CURRENT_DATE
    )");

    $stmt = $conn->prepare("INSERT INTO riwayat_makanan (user_id, nama_menu, porsi, total_kalori, harga, warna_kategori, tanggal) VALUES (?, ?, ?, ?, ?, ?, CURRENT_DATE)");
    $stmt->bind_param("isdids", $user_id, $nama_label, $porsi, $total_kalori, $harga, $warna_css);
    $stmt->execute();
    $stmt->close();

    if ($harga > 0) {
        $keterangan_uang = "Makan: " . $nama_label;
        $stmt_uang = $conn->prepare("INSERT INTO keuangan (user_id, jenis, nominal, keterangan, tanggal) VALUES (?, 'pengeluaran', ?, ?, CURRENT_DATE)");
        $stmt_uang->bind_param("ids", $user_id, $harga, $keterangan_uang);
        $stmt_uang->execute();
        $stmt_uang->close();
    }

    echo json_encode(["status" => "success"]);
}

elseif ($action == 'get_food_logs') {
    $user_id = (int)$_POST['user_id'];
    
    $conn->query("CREATE TABLE IF NOT EXISTS riwayat_makanan (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT, nama_menu VARCHAR(100), porsi FLOAT, total_kalori INT, harga DECIMAL(10,2), warna_kategori VARCHAR(50), tanggal DATE DEFAULT CURRENT_DATE)");
    
    $res = $conn->query("SELECT * FROM riwayat_makanan WHERE user_id = $user_id AND tanggal = CURRENT_DATE ORDER BY id DESC");
    $data = [];
    if($res) { while($row = $res->fetch_assoc()) { $data[] = $row; } }
    
    echo json_encode(["status" => "success", "data" => $data]);
}

elseif ($action == 'set_target_kalori') {
    $user_id = (int)$_POST['user_id'];
    $bb = (float)$_POST['bb'];
    $tb = (float)$_POST['tb'];
    $umur = (int)$_POST['umur'];
    $gender = $_POST['gender'];
    $goal = $_POST['goal'];

    if ($gender == 'L') {
        $bmr = (10 * $bb) + (6.25 * $tb) - (5 * $umur) + 5;
    } else {
        $bmr = (10 * $bb) + (6.25 * $tb) - (5 * $umur) - 161;
    }

    $tdee = $bmr * 1.375;

    if ($goal == 'cutting') { $target = $tdee - 500; }
    elseif ($goal == 'bulking') { $target = $tdee + 500; }
    else { $target = $tdee; }

    $target = round($target);

    $conn->query("CREATE TABLE IF NOT EXISTS target_kalori_users (
        user_id INT PRIMARY KEY, bb FLOAT, tb FLOAT, umur INT, gender VARCHAR(1), goal VARCHAR(20), target INT
    )");

    $stmt = $conn->prepare("REPLACE INTO target_kalori_users (user_id, bb, tb, umur, gender, goal, target) VALUES (?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("iddissi", $user_id, $bb, $tb, $umur, $gender, $goal, $target);
    $stmt->execute();
    $stmt->close();

    echo json_encode(["status" => "success", "target" => $target]);
}

elseif ($action == 'get_kalori_progress') {
    $user_id = (int)$_POST['user_id'];
    
    $target = 2000; 
    $cek_target = $conn->query("SELECT target FROM target_kalori_users WHERE user_id = $user_id");
    if ($cek_target && $cek_target->num_rows > 0) {
        $target = $cek_target->fetch_assoc()['target'];
    }

    $total_konsumsi = 0;
    $conn->query("CREATE TABLE IF NOT EXISTS riwayat_makanan (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT, nama_menu VARCHAR(100), porsi FLOAT, total_kalori INT, harga DECIMAL(10,2), warna_kategori VARCHAR(50), tanggal DATE DEFAULT CURRENT_DATE)");
    
    $cek_konsumsi = $conn->query("SELECT SUM(total_kalori) as total FROM riwayat_makanan WHERE user_id = $user_id AND tanggal = CURRENT_DATE");
    if ($cek_konsumsi && $cek_konsumsi->num_rows > 0) {
        $total_konsumsi = $cek_konsumsi->fetch_assoc()['total'] ?? 0;
    }

    echo json_encode(["status" => "success", "target" => $target, "terkonsumsi" => $total_konsumsi]);
}

elseif ($action == 'delete_food_log') {
    $id = (int)$_POST['id'];
    
    $stmt = $conn->prepare("DELETE FROM riwayat_makanan WHERE id = ?");
    $stmt->bind_param("i", $id);
    
    if ($stmt->execute()) {
        echo json_encode(["status" => "success"]);
    } else {
        echo json_encode(["status" => "error"]);
    }
    $stmt->close();
}

$conn->close();
?>