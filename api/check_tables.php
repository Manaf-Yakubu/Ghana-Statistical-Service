<?php
header('Content-Type: text/plain');

try {
    // Include database configuration
    require_once 'config.php';
    
    // Get database connection
    $db = Database::getInstance()->getConnection();
    
    echo "=== Database Connection Test ===\n";
    echo "✅ Successfully connected to database: " . DB_NAME . "\n\n";
    
    // List all tables
    echo "=== Database Tables ===\n";
    $tables = $db->query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'")->fetchAll(PDO::FETCH_COLUMN);
    
    if (empty($tables)) {
        echo "❌ No tables found in the database.\n";
        exit;
    }
    
    foreach ($tables as $table) {
        echo "\n📊 Table: $table\n";
        echo str_repeat("-", 50) . "\n";
        
        // Get row count
        try {
            $count = $db->query("SELECT COUNT(*) FROM `$table`")->fetchColumn();
            echo "Row count: $count\n";
            
            // Get table structure
            $columns = $db->query("DESCRIBE `$table`")->fetchAll(PDO::FETCH_ASSOC);
            
            echo "\nTable Structure:\n";
            foreach ($columns as $col) {
                echo "- {$col['Field']} ({$col['Type']})\n";
            }
            
            // Show sample data for districts tables
            if (strpos($table, 'districts_') === 0 || strpos($table, 'localities_') === 0) {
                $sample = $db->query("SELECT * FROM `$table` LIMIT 3")->fetchAll(PDO::FETCH_ASSOC);
                echo "\nSample Data (first 3 records):\n";
                foreach ($sample as $row) {
                    // Use JSON_PRETTY_PRINT if available, otherwise use regular JSON
                    if (defined('JSON_PRETTY_PRINT')) {
                        echo json_encode($row, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n";
                    } else {
                        echo json_encode($row) . "\n";
                    }
                    echo "-".str_repeat("-", 49)."\n";
                }
            }
            
        } catch (PDOException $e) {
            echo "❌ Error accessing table: " . $e->getMessage() . "\n";
        }
        
        echo "\n" . str_repeat("=", 50) . "\n";
    }
    
    // Add a function to check localities table structure
    function checkLocalitiesTable($db, $year) {
        $table = "localities_$year";
        echo "\n=== Checking $table Structure ===\n";
        
        try {
            // Check if table exists
            $stmt = $db->query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '$table')");
            $exists = $stmt->fetchColumn();
            if (!$exists) {
                echo "❌ Table $table does not exist.\n";
                return;
            }
            
            // Get sample data
            $sample = $db->query("SELECT * FROM `$table` LIMIT 1")->fetch(PDO::FETCH_ASSOC);
            
            if ($sample) {
                echo "✅ Table $table exists with data. Sample row fields:\n";
                foreach (array_keys($sample) as $field) {
                    echo "- $field\n";
                }
                
                // Count total records
                $count = $db->query("SELECT COUNT(*) FROM `$table`")->fetchColumn();
                echo "\nTotal records: $count\n";
                
                // Show a few sample locality names
                $localities = $db->query("SELECT DISTINCT locality_name FROM `$table` LIMIT 5")->fetchAll(PDO::FETCH_COLUMN);
                echo "\nSample localities:\n";
                echo implode("\n", array_map(function($loc) { return "- $loc"; }, $localities));
                
            } else {
                echo "ℹ️ Table $table exists but is empty.\n";
            }
            
        } catch (PDOException $e) {
            echo "❌ Error checking $table: " . $e->getMessage() . "\n";
        }
    }
    
    // Check localities tables for all years
    checkLocalitiesTable($db, '2000');
    checkLocalitiesTable($db, '2010');
    checkLocalitiesTable($db, '2021');
    
} catch (PDOException $e) {
    echo "❌ Database Connection Failed: " . $e->getMessage() . "\n";
    echo "Connection details: " . 
         "host=" . DB_HOST . ", " .
         "dbname=" . DB_NAME . ", " .
         "user=" . DB_USER . "\n";
}
?>
