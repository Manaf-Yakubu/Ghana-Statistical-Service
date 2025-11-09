<?php
header('Content-Type: text/plain');

try {
    // Test database connection
    $db = new PDO("pgsql:host=localhost;port=5432;dbname=gss_database", 'postgres', '');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "✅ Successfully connected to database\n\n";

    // Check if tables exist
    $tables = ['districts_2000', 'districts_2010', 'districts_2021'];
    
    foreach ($tables as $table) {
        try {
            $stmt = $db->query("SELECT COUNT(*) as count FROM $table");
            $count = $stmt->fetch(PDO::FETCH_ASSOC)['count'];
            echo "✅ Table '$table' exists with $count records\n";
        } catch (PDOException $e) {
            echo "❌ Error accessing table '$table': " . $e->getMessage() . "\n";
        }
    }
    
    // Test the districts API endpoint
    echo "\nTesting districts API endpoint...\n";
    $years = ['2000', '2010', '2021'];
    
    foreach ($years as $year) {
        $url = "http://" . $_SERVER['HTTP_HOST'] . "/Ghana%20Statistical%20Service/api/population.php?action=districts&year=$year";
        echo "\nTesting $url\n";
        
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        
        echo "Status: $httpCode\n";
        
        if ($httpCode === 200) {
            $data = json_decode($response, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                echo "✅ Valid JSON response\n";
                echo "Response sample: " . substr($response, 0, 200) . "...\n";
            } else {
                echo "❌ Invalid JSON: " . json_last_error_msg() . "\n";
                echo "Response: " . htmlspecialchars($response) . "\n";
            }
        } else {
            echo "❌ HTTP Error: $httpCode\n";
            echo "Response: " . htmlspecialchars($response) . "\n";
        }
        
        curl_close($ch);
    }
    
} catch (PDOException $e) {
    echo "❌ Database connection failed: " . $e->getMessage() . "\n";
    
    // Try to connect without database to check if server is running
    try {
        $db = new PDO("mysql:host=localhost", 'root', '');
        echo "✅ MySQL server is running but couldn't connect to database 'gss_database'.\n";
        
        // Check if database exists
        $stmt = $db->query("SHOW DATABASES LIKE 'gss_database'");
        if ($stmt->rowCount() > 0) {
            echo "✅ Database 'gss_database' exists. Check permissions.\n";
        } else {
            echo "❌ Database 'gss_database' does not exist. You need to import the database.\n";
            echo "You can import it by running: mysql -u root -p gss_database < database.sql\n";
        }
    } catch (PDOException $e2) {
        echo "❌ MySQL server is not running or credentials are incorrect.\n";
        echo "Error: " . $e2->getMessage() . "\n";
    }
}
?>
