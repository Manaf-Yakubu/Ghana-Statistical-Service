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
    $district = isset($_GET['district']) ? trim($_GET['district']) : '';
    $year = isset($_GET['year']) ? (int)$_GET['year'] : 2021;
    
    // Validate year
    if (!in_array($year, [2000, 2010, 2021])) {
        $year = 2021; // Default to 2021 if invalid
    }
    
    $table = "localities_$year";
    
    // Simple query to get districts with summary
    $query = "SELECT 
                district_name,
                COUNT(*) as locality_count,
                SUM(total_population) as total_population,
                SUM(male_population) as male_population,
                SUM(female_population) as female_population,
                SUM(households) as total_households,
                SUM(head_male) as total_head_male,
                SUM(head_female) as total_head_female
              FROM $table";
    
    $params = [];
    
    if (!empty($district)) {
        $query .= " WHERE district_name LIKE ?";
        $params[] = "%$district%";
    }
    
    $query .= " GROUP BY district_name";
    $query .= " ORDER BY district_name ASC";
    $query .= " LIMIT 100"; // Add a reasonable limit
    
    // Execute query
    $stmt = $db->prepare($query);
    $stmt->execute($params);
    $districts = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Calculate summary
    $summary = [
        'total_districts' => count($districts),
        'total_population' => 0,
        'total_male' => 0,
        'total_female' => 0,
        'total_households' => 0,
        'total_head_male' => 0,
        'total_head_female' => 0
    ];
    
    foreach ($districts as $district) {
        $summary['total_population'] += (int)($district['total_population'] ?? 0);
        $summary['total_male'] += (int)($district['male_population'] ?? 0);
        $summary['total_female'] += (int)($district['female_population'] ?? 0);
        $summary['total_households'] += (int)($district['total_households'] ?? 0);
        $summary['total_head_male'] += (int)($district['total_head_male'] ?? 0);
        $summary['total_head_female'] += (int)($district['total_head_female'] ?? 0);
    }
    
    // Return response
    echo json_encode([
        'success' => true,
        'data' => $districts,
        'summary' => $summary,
        'year' => $year,
        'count' => count($districts)
    ], JSON_PRETTY_PRINT);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'trace' => $e->getTraceAsString()
    ], JSON_PRETTY_PRINT);
}
