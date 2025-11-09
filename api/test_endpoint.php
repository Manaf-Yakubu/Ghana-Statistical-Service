<?php
header('Content-Type: application/json');

// Simulate the districts endpoint
try {
    $year = $_GET['year'] ?? '2021';
    $table = 'districts_' . $year;
    
    // Connect to database
    $db = new PDO("pgsql:host=localhost;port=5432;dbname=gss_database", 'postgres', '');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Check if table exists
    $stmt = $db->query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '$table')");
    if (!$stmt->fetchColumn()) {
        throw new Exception("Table '$table' does not exist");
    }
    
    // Get districts
    $stmt = $db->query("SELECT * FROM $table");
    $districts = $stmt->fetchAll();
    
    // Return JSON response
    echo json_encode([
        'success' => true,
        'data' => $districts,
        'count' => count($districts),
        'year' => $year
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'file' => $e->getFile(),
        'line' => $e->getLine()
    ]);
}
