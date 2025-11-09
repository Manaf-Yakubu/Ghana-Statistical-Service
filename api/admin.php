<?php
require_once 'config.php';

$db = Database::getInstance()->getConnection();

// Get request method and parameters
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$pathParts = explode('/', trim($path, '/'));

// Route the request
switch ($method) {
    case 'POST':
        if (isset($_GET['action'])) {
            switch ($_GET['action']) {
                case 'login':
                    adminLogin();
                    break;
                case 'logout':
                    adminLogout();
                    break;
                case 'update_profile':
                    updateProfile();
                    break;
                case 'export':
                    exportData();
                    break;
                case 'report':
                    generateReport();
                    break;
                default:
                    sendError('Invalid action parameter');
            }
        } else {
            sendError('Action parameter required');
        }
        break;
        
    case 'GET':
        if (isset($_GET['action'])) {
            switch ($_GET['action']) {
                case 'check_auth':
                    checkAuth();
                    break;
                case 'stats':
                    getAdminStats();
                    break;
                case 'get_report_data':
                    getReportData();
                    break;
                case 'export':
                    exportData();
                    break;
                default:
                    sendError('Invalid action parameter');
            }
        } else {
            sendError('Action parameter required');
        }
        break;
        
    default:
        sendError('Method not allowed', 405);
}

function adminLogin() {
    global $db;
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        $input = $_POST;
    }
    
    $username = validateInput($input['username'] ?? '');
    $password = $input['password'] ?? '';
    
    if (empty($username) || empty($password)) {
        sendError('Username and password are required');
    }
    
    try {
        $stmt = $db->prepare("
            SELECT id, username, email, password_hash, full_name, role, is_active 
            FROM admin_users 
            WHERE username = :username AND is_active = 1
        ");
        
        $stmt->execute(['username' => $username]);
        $user = $stmt->fetch();
        
        // RE-ENABLE password verification
        if (!$user || !password_verify($password, $user['password_hash'])) {
            logActivity('LOGIN_FAILED', "Failed login attempt for username: $username");
            sendError('Invalid username or password', 401);
        }
        
        // Update last login
        $updateStmt = $db->prepare("
            UPDATE admin_users 
            SET last_login = CURRENT_TIMESTAMP 
            WHERE id = :id
        ");
        $updateStmt->execute(['id' => $user['id']]);
        
        // Start session is already done at the top
        $_SESSION['admin_logged_in'] = true;
        $_SESSION['admin_id'] = $user['id'];
        $_SESSION['admin_username'] = $user['username'];
        $_SESSION['admin_role'] = $user['role'];
        
        // Remove password from response
        unset($user['password_hash']);
        
        logActivity('LOGIN_SUCCESS', "Successful login for user: $username");
        
        sendResponse([
            'message' => 'Login successful',
            'user' => $user,
            'session_id' => session_id()
        ]);
        
    } catch (PDOException $e) {
        logActivity('ERROR', 'Database error in adminLogin: ' . $e->getMessage());
        sendError('Database error occurred');
    }
}

function adminLogout() {
    authenticateAdmin();

    $username = $_SESSION['admin_username'] ?? 'Unknown';
    
    // Destroy session
    session_destroy();
    
    logActivity('LOGOUT', "User logged out: $username");
    
    sendResponse([
        'message' => 'Logout successful'
    ]);
}

function checkAuth() {
    authenticateAdmin(); // Use the new function

    // If authenticateAdmin() passes, we are authenticated.
    sendResponse([
        'authenticated' => true,
        'user' => [
            'id' => $_SESSION['admin_id'],
            'username' => $_SESSION['admin_username'],
            'role' => $_SESSION['admin_role']
        ]
    ]);
}

function getAdminStats($internal = false) {
    global $db;
    
    if (!$internal) {
        authenticateAdmin();
    }
    
    try {
        // Get total records for each table
        $stats = [];
        
        $tables = [
            'localities_2000', 'localities_2010', 'localities_2021',
            'districts_2000', 'districts_2010', 'districts_2021'
        ];
        
        foreach ($tables as $table) {
            $stmt = $db->prepare("SELECT COUNT(*) as count FROM $table");
            $stmt->execute();
            $result = $stmt->fetch();
            $stats[$table] = $result['count'];
        }
        
        // Get total population for each year
        $populationStats = [];
        for ($year = 2000; $year <= 2021; $year += 10) {
            if ($year == 2000 || $year == 2010 || $year == 2021) {
                $stmt = $db->prepare("
                    SELECT 
                        SUM(total_population) as total_pop,
                        SUM(households) as total_households,
                        AVG(total_population) as avg_population
                    FROM districts_$year
                ");
                $stmt->execute();
                $result = $stmt->fetch();
                $populationStats[$year] = [
                    'total_population' => (int)$result['total_pop'],
                    'total_households' => (int)$result['total_households'],
                    'average_population' => round($result['avg_population'])
                ];
            }
        }
        
        // Get recent activity (last 10 log entries)
        $logFile = __DIR__ . '/logs/api.log';
        $recentActivity = [];
        
        if (file_exists($logFile)) {
            $lines = file($logFile);
            $recentLines = array_slice($lines, -10);
            foreach ($recentLines as $line) {
                $recentActivity[] = trim($line);
            }
        }
        
        $responseData = [
            'table_stats' => $stats,
            'population_stats' => $populationStats,
            'recent_activity' => $recentActivity,
            'last_updated' => date('Y-m-d H:i:s')
        ];

        if ($internal) {
            return $responseData;
        }

        sendResponse($responseData);
        
    } catch (PDOException $e) {
        logActivity('ERROR', 'Database error in getAdminStats: ' . $e->getMessage());
        sendError('Database error occurred');
    }
}

function generateReport() {
    authenticateAdmin();
    global $db;

    // Fetch the same stats as the dashboard
    $statsData = getAdminStats(true); 

    // Use FPDF to generate a PDF report
    require('fpdf/fpdf.php');
    $pdf = new FPDF();
    $pdf->AddPage();
    $pdf->SetFont('Arial', 'B', 16);

    $pdf->Cell(0, 10, 'GSS Upper West - Admin Report', 0, 1, 'C');
    $pdf->SetFont('Arial', '', 10);
    $pdf->Cell(0, 10, 'Generated on: ' . date('Y-m-d H:i:s'), 0, 1, 'C');
    $pdf->Ln(10);

    // Table Stats
    $pdf->SetFont('Arial', 'B', 12);
    $pdf->Cell(0, 10, 'Database Table Records', 0, 1);
    $pdf->SetFont('Arial', '', 10);
    foreach ($statsData['table_stats'] as $table => $count) {
        $pdf->Cell(80, 8, str_replace('_', ' ', ucwords($table, '_')) . ':', 0, 0);
        $pdf->Cell(0, 8, number_format($count) . ' records', 0, 1);
    }
    $pdf->Ln(5);

    // Population Stats
    $pdf->SetFont('Arial', 'B', 12);
    $pdf->Cell(0, 10, 'Population Statistics by Year', 0, 1);
    $pdf->SetFont('Arial', '', 10);
    foreach ($statsData['population_stats'] as $year => $data) {
        $pdf->Cell(0, 8, "Year $year:", 0, 1, 'L');
        $pdf->Cell(80, 8, '  - Total Population:', 0, 0);
        $pdf->Cell(0, 8, number_format($data['total_population']), 0, 1);
        $pdf->Cell(80, 8, '  - Total Households:', 0, 0);
        $pdf->Cell(0, 8, number_format($data['total_households']), 0, 1);
        $pdf->Cell(80, 8, '  - Average Population:', 0, 0);
        $pdf->Cell(0, 8, number_format($data['average_population']), 0, 1);
    }
    $pdf->Ln(5);

    // Output the PDF
    $reportDir = __DIR__ . '/reports/';
    if (!is_dir($reportDir)) {
        mkdir($reportDir, 0755, true);
    }
    $filename = 'GSS_Report_' . date('Y-m-d_H-i-s') . '.pdf';
    $pdf->Output('F', $reportDir . $filename);

    logActivity('REPORT_GENERATED', "Report generated: $filename");
    sendResponse(['message' => 'Report generated successfully', 'file' => $filename, 'url' => 'api/reports/' . $filename]);
}

function getReportData() {
    authenticateAdmin();
    global $db;

    $reportType = validateInput($_GET['type'] ?? '');
    $response = ['success' => false, 'message' => 'Invalid report type.'];

    switch ($reportType) {
        case 'population_trends':
            $populationTrends = [];
            $years = [2000, 2010, 2021];
            foreach ($years as $year) {
                try {
                    $stmt = $db->prepare("SELECT SUM(total_population) as total_pop FROM districts_$year");
                    $stmt->execute();
                    $result = $stmt->fetch();
                    $populationTrends[] = ['year' => $year, 'total_population' => (int)$result['total_pop']];
                } catch (PDOException $e) {
                    logActivity('ERROR', "Database error fetching population trends for year $year: " . $e->getMessage());
                    // Continue to next year or handle specific error
                }
            }
            $response = ['success' => true, 'report_type' => 'population_trends', 'data' => $populationTrends];
            break;

        case 'contact_summary':
            try {
                $stmt = $db->prepare("SELECT subject, COUNT(*) as count FROM contact_messages GROUP BY subject ORDER BY count DESC");
                $stmt->execute();
                $contactSummary = $stmt->fetchAll(PDO::FETCH_ASSOC);
                $response = ['success' => true, 'report_type' => 'contact_summary', 'data' => $contactSummary];
            } catch (PDOException $e) {
                logActivity('ERROR', 'Database error fetching contact summary: ' . $e->getMessage());
                $response = ['success' => false, 'message' => 'Database error fetching contact summary.'];
            }
            break;

        default:
            // Handled by initial response
            break;
    }

    sendResponse($response);
}

function updateProfile() {
    authenticateAdmin();
    global $db;

    $input = json_decode(file_get_contents('php://input'), true);
    $adminId = $_SESSION['admin_id'];

    $fullName = validateInput($input['fullName'] ?? '');
    $email = validateInput($input['email'] ?? '');
    $newPassword = $input['newPassword'] ?? '';

    if (empty($fullName) || empty($email)) {
        sendError('Full name and email are required.', 400);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        sendError('Invalid email format.', 400);
    }

    try {
        $params = ['full_name' => $fullName, 'email' => $email, 'id' => $adminId];
        $sql = "UPDATE admin_users SET full_name = :full_name, email = :email";

        if (!empty($newPassword)) {
            $passwordHash = password_hash($newPassword, PASSWORD_DEFAULT);
            $sql .= ", password_hash = :password_hash";
            $params['password_hash'] = $passwordHash;
        }

        $sql .= " WHERE id = :id";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);

        logActivity('PROFILE_UPDATED', "Admin user $adminId updated their profile.");
        sendResponse(['message' => 'Profile updated successfully.']);

    } catch (PDOException $e) {
        logActivity('PROFILE_UPDATE_FAILED', 'Error updating profile: ' . $e->getMessage());
        sendError('Failed to update profile. The email might already be in use.', 500);
    }
}

function exportData() {
    authenticateAdmin();
    global $db;

    $exportType = validateInput($_GET['type'] ?? 'csv');
    $exportRange = validateInput($_GET['range'] ?? 'all');

    if ($exportType !== 'csv') {
        sendError('Only CSV export is currently supported.', 400);
        return;
    }

    $tables = [
        'localities_2000', 'localities_2010', 'localities_2021',
        'districts_2000', 'districts_2010', 'districts_2021'
    ];

    $exportDir = __DIR__ . '/exports/';
    if (!is_dir($exportDir)) {
        mkdir($exportDir, 0755, true);
    }

    $zipFileName = 'GSS_Export_' . date('Y-m-d_H-i-s') . '.zip';
    $zipFilePath = $exportDir . $zipFileName;

    $zip = new ZipArchive();
    if ($zip->open($zipFilePath, ZipArchive::CREATE) !== TRUE) {
        sendError('Could not create zip file.', 500);
    }

    foreach ($tables as $table) {
        try {
            $stmt = $db->query("SELECT * FROM $table");
            $data = $stmt->fetchAll(PDO::FETCH_ASSOC);

            if (empty($data)) continue;

            $csvFileName = "$table.csv";
            $csvFilePath = $exportDir . $csvFileName;
            $fp = fopen($csvFilePath, 'w');

            fputcsv($fp, array_keys($data[0])); // Add header
            foreach ($data as $row) {
                fputcsv($fp, $row);
            }
            fclose($fp);

            $zip->addFile($csvFilePath, $csvFileName);
        } catch (PDOException $e) {
            logActivity('EXPORT_FAILED', "Error exporting table $table: " . $e->getMessage());
        }
    }

    $zip->close();

    // Clean up individual CSV files
    foreach ($tables as $table) {
        $csvFilePath = $exportDir . "$table.csv";
        if (file_exists($csvFilePath)) {
            unlink($csvFilePath);
        }
    }

    logActivity('EXPORT_SUCCESS', "Data exported to $zipFileName");
    sendResponse(['success' => true, 'message' => 'Export successful', 'file' => $zipFileName, 'url' => 'api/exports/' . $zipFileName]);
}

?>
