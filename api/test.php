<?php
// Simple test script to verify PHP is working
header('Content-Type: application/json');

try {
    // Test database connection
    require_once 'config.php';
    $db = Database::getInstance()->getConnection();
    
    // Test database query - using backticks to quote the reserved word
    $stmt = $db->query("SELECT NOW() as `current_time`");
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'success' => true,
        'message' => 'API is working!',
        'server_time' => date('Y-m-d H:i:s'),
        'database_time' => $result['current_time'] ?? 'N/A',
        'php_version' => phpversion(),
        'server_software' => $_SERVER['SERVER_SOFTWARE'] ?? 'N/A'
    ], JSON_PRETTY_PRINT);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'trace' => $e->getTraceAsString()
    ], JSON_PRETTY_PRINT);
}
