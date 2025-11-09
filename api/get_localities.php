<?php
require_once 'config.php';

header('Content-Type: application/json');

// Enable CORS
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    // Get database connection
    $db = Database::getInstance()->getConnection();
    
    // Get query parameters
    $locality = isset($_GET['locality']) ? trim($_GET['locality']) : '';
    $year = isset($_GET['year']) ? (int)$_GET['year'] : 2021;
    
    // Validate year
    if (!in_array($year, [2000, 2010, 2021])) {
        $year = 2021; // Default to 2021 if invalid
    }
    
    $table = "localities_$year";
    
    // Simple search query
    $query = "SELECT * FROM $table";
    $params = [];
    
    if (!empty($locality)) {
        $query .= " WHERE locality_name LIKE ?";
        $params[] = "%$locality%";
    }
    
    $query .= " ORDER BY locality_name ASC";
    $query .= " LIMIT 100"; // Add a reasonable limit
    
    // Execute query
    $stmt = $db->prepare($query);
    $stmt->execute($params);
    $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Calculate summary
    $summary = [
        'total_population' => 0,
        'total_male' => 0,
        'total_female' => 0,
        'total_households' => 0,
        'total_head_male' => 0,
        'total_head_female' => 0
    ];
    
    foreach ($results as $row) {
        $summary['total_population'] += (int)($row['total_population'] ?? 0);
        $summary['total_male'] += (int)($row['male_population'] ?? 0);
        $summary['total_female'] += (int)($row['female_population'] ?? 0);
        $summary['total_households'] += (int)($row['households'] ?? 0);
        $summary['total_head_male'] += (int)($row['head_male'] ?? 0);
        $summary['total_head_female'] += (int)($row['head_female'] ?? 0);
    }
    
    // Return response
    echo json_encode([
        'success' => true,
        'data' => $results,
        'summary' => $summary,
        'year' => $year,
        'count' => count($results)
    ], JSON_PRETTY_PRINT);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'trace' => $e->getTraceAsString()
    ], JSON_PRETTY_PRINT);
}
