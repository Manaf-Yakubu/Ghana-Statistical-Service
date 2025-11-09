<?php
require_once 'config.php';

header('Content-Type: text/plain');

echo "Testing API Endpoints\n";
echo "==================\n\n";

// Test database connection
try {
    $db = Database::getInstance()->getConnection();
    echo "✅ Database connection successful\n\n";
    
    // Test districts endpoint
    echo "Testing districts endpoint...\n";
    $year = '2021';
    $table = 'districts_' . $year;
    
    // Check if table exists
    $stmt = $db->query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '$table')");
    if ($stmt->fetchColumn()) {
        echo "✅ Table '$table' exists\n";
        
        // Test getting districts
        $stmt = $db->query("SELECT * FROM $table LIMIT 5");
        $districts = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo "✅ Found " . count($districts) . " districts (showing first 5):\n";
        print_r($districts);
        
        // Test localities endpoint
        echo "\nTesting localities endpoint...\n";
        $localityTable = 'localities_' . $year;
        
        $stmt = $db->query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '$localityTable')");
        if ($stmt->fetchColumn()) {
            echo "✅ Table '$localityTable' exists\n";
            
            // Test getting localities
            $stmt = $db->query("SELECT * FROM $localityTable LIMIT 5");
            $localities = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo "✅ Found " . count($localities) . " localities (showing first 5):\n";
            print_r($localities);
            
        } else {
            echo "❌ Table '$localityTable' does not exist\n";
        }
        
    } else {
        echo "❌ Table '$table' does not exist\n";
    }
    
} catch (PDOException $e) {
    echo "❌ Database Error: " . $e->getMessage() . "\n";
}

// Test API endpoints
echo "\nTesting API Endpoints:\n";
$endpoints = [
    'districts' => '?action=districts&year=2021',
    'localities' => '?action=localities&locality=Wa&year=2021',
    'localities_by_district' => '?action=localities_by_district&district=Wa&year=2021'
];

foreach ($endpoints as $name => $endpoint) {
    echo "\nTesting $name ($endpoint):\n";
    
    $url = 'http://' . $_SERVER['HTTP_HOST'] . $_SERVER['PHP_SELF'];
    $url = str_replace('test_api.php', 'population.php', $url) . $endpoint;
    
    echo "URL: $url\n";
    
    $response = @file_get_contents($url);
    if ($response === false) {
        $error = error_get_last();
        echo "❌ Error: " . ($error['message'] ?? 'Unknown error') . "\n";
    } else {
        echo "✅ Response received\n";
        echo "Response (first 500 chars): " . substr($response, 0, 500) . "\n";
    }
}
?>
