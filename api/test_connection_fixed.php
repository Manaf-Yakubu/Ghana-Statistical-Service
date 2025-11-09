<?php
// Test script to verify database connection and API endpoints
header('Content-Type: text/plain');

echo "=== Testing Database Connection ===\n";

try {
    // Test database connection
    require_once 'config.php';
    $db = Database::getInstance()->getConnection();
    echo "✅ Database connection successful!\n";
    
    // Test if tables exist
    $tables = ['districts_2021', 'localities_2021'];
    foreach ($tables as $table) {
        $stmt = $db->query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '$table')");
        if ($stmt->fetchColumn()) {
            echo "✅ Table '$table' exists\n";
            
            // Count rows in the table
            $count = $db->query("SELECT COUNT(*) as count FROM $table")->fetch(PDO::FETCH_ASSOC)['count'];
            echo "   - Contains $count records\n";
            
            // Show first record
            $first = $db->query("SELECT * FROM $table LIMIT 1")->fetch(PDO::FETCH_ASSOC);
            echo "   - First record: " . json_encode($first, JSON_PRETTY_PRINT) . "\n";
            
        } else {
            echo "❌ Table '$table' does not exist\n";
        }
    }
    
    // Test API endpoints
    echo "\n=== Testing API Endpoints ===\n";
    testEndpoint('districts', '?action=districts&year=2021');
    testEndpoint('localities', '?action=localities&locality=Wa&year=2021');
    
} catch (PDOException $e) {
    echo "❌ Database Error: " . $e->getMessage() . "\n";
    echo "Connection details: " . 
         "host=" . DB_HOST . ", " .
         "dbname=" . DB_NAME . ", " .
         "user=" . DB_USER . "\n";
}

function testEndpoint($name, $endpoint) {
    echo "\nTesting $name endpoint ($endpoint):\n";
    
    $url = 'http://' . $_SERVER['HTTP_HOST'] . dirname($_SERVER['PHP_SELF']) . '/population.php' . $endpoint;
    echo "URL: $url\n";
    
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    
    if (curl_errno($ch)) {
        echo "❌ cURL Error: " . curl_error($ch) . "\n";
    } else {
        echo "✅ HTTP Status: $httpCode\n";
        echo "Response: " . substr($response, 0, 500) . (strlen($response) > 500 ? '...' : '') . "\n";
        
        // Try to decode JSON to check if it's valid
        $json = json_decode($response, true);
        if (json_last_error() === JSON_ERROR_NONE) {
            echo "✅ Valid JSON response\n";
            echo "Response structure: " . json_encode(array_keys($json)) . "\n";
        } else {
            echo "❌ Invalid JSON: " . json_last_error_msg() . "\n";
        }
    }
    
    curl_close($ch);
}

echo "\n=== Test Complete ===\n";
?>
