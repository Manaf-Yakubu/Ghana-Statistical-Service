<?php
// PostgreSQL CSV Import Script for GSS Database
header('Content-Type: text/plain');

require_once 'api/config.php';

echo "=== PostgreSQL CSV Import Script ===\n\n";

try {
    // Get database connection
    $db = Database::getInstance()->getConnection();
    echo "✅ Connected to PostgreSQL database\n\n";
    
    // Define CSV file mappings based on actual CSV headers
    $csvMappings = [
        'districts_2000' => [
            'file' => 'Data/districts_2000.csv',
            'csv_columns' => ['ID', 'district', 'male', 'female', 'total'],
            'db_columns' => ['district_name', 'male_population', 'female_population', 'total_population']
        ],
        'districts_2010' => [
            'file' => 'Data/districts_2010.csv',
            'csv_columns' => ['ID', 'district', 'Male Population', 'Female population', 'Total Population', 'HOUSE HOLDS', 'HOUSES'],
            'db_columns' => ['district_name', 'male_population', 'female_population', 'total_population', 'households']
        ],
        'districts_2021' => [
            'file' => 'Data/districts_2021.csv',
            'csv_columns' => ['ID', 'district', 'Male Population', 'Female population', 'Total Population', 'HOUSE HOLDS', 'Headmale', 'Headfemale'],
            'db_columns' => ['district_name', 'male_population', 'female_population', 'total_population', 'households', 'head_male', 'head_female']
        ],
        'localities_2000' => [
            'file' => 'Data/Localities_2000.csv',
            'csv_columns' => ['ID', 'locality', 'district', 'total', 'male', 'female'],
            'db_columns' => ['locality_name', 'district_name', 'total_population', 'male_population', 'female_population']
        ],
        'localities_2010' => [
            'file' => 'Data/localities _2010.csv',
            'csv_columns' => ['ID', 'locality_name', 'district_name', 'male', 'female', 'totaL', 'household'],
            'db_columns' => ['locality_name', 'district_name', 'male_population', 'female_population', 'total_population', 'households']
        ],
        'localities_2021' => [
            'file' => 'Data/localities_2021.csv',
            'csv_columns' => ['ID', 'Locality_name', 'district', 'malepop', 'fempop', 'totpop', 'hholds', 'headmale', 'headfemale'],
            'db_columns' => ['locality_name', 'district_name', 'male_population', 'female_population', 'total_population', 'households', 'head_male', 'head_female']
        ]
    ];
    
    foreach ($csvMappings as $tableName => $mapping) {
        echo "Processing table: $tableName\n";
        echo "CSV file: {$mapping['file']}\n";
        
        // Check if CSV file exists
        if (!file_exists($mapping['file'])) {
            echo "❌ CSV file not found: {$mapping['file']}\n\n";
            continue;
        }
        
        // Check if table exists
        $stmt = $db->query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '$tableName')");
        if (!$stmt->fetchColumn()) {
            echo "❌ Table $tableName does not exist. Please run database_postgresql.sql first.\n\n";
            continue;
        }
        
        // Clear existing data
        $db->exec("DELETE FROM $tableName");
        echo "🗑️  Cleared existing data from $tableName\n";
        
        // Read and import CSV
        $handle = fopen($mapping['file'], 'r');
        if ($handle === false) {
            echo "❌ Could not open CSV file: {$mapping['file']}\n\n";
            continue;
        }
        
        // Read header row
        $header = fgetcsv($handle);
        if ($header === false) {
            echo "❌ Could not read CSV header\n\n";
            fclose($handle);
            continue;
        }
        
        echo "CSV headers: " . implode(', ', $header) . "\n";
        
        // Prepare insert statement based on database columns
        $dbColumns = $mapping['db_columns'];
        $columnCount = count($dbColumns);
        $placeholders = str_repeat('?,', $columnCount - 1) . '?';
        $columnList = implode(', ', $dbColumns);
        
        $sql = "INSERT INTO $tableName ($columnList) VALUES ($placeholders)";
        $stmt = $db->prepare($sql);
        
        $rowCount = 0;
        $errorCount = 0;
        
        // Process each row
        while (($row = fgetcsv($handle)) !== false) {
            if (empty(array_filter($row))) continue; // Skip empty rows
            
            try {
                // Map CSV columns to database columns
                $cleanedRow = [];
                $csvColumns = $mapping['csv_columns'];
                
                // Skip ID column (index 0) and map remaining columns
                for ($i = 1; $i < count($csvColumns) && $i < count($row); $i++) {
                    if ($i - 1 < count($dbColumns)) {
                        $value = trim($row[$i]);
                        // Clean numeric values by removing commas and handle empty values
                        if (strpos($dbColumns[$i - 1], 'population') !== false || 
                            strpos($dbColumns[$i - 1], 'households') !== false ||
                            strpos($dbColumns[$i - 1], 'head_') !== false) {
                            // Convert empty strings to 0 for numeric fields
                            $cleanedValue = str_replace(',', '', $value);
                            $cleanedRow[] = ($cleanedValue === '' || $cleanedValue === null) ? 0 : (int)$cleanedValue;
                        } else {
                            $cleanedRow[] = $value;
                        }
                    }
                }
                
                // Only execute if we have the right number of columns
                if (count($cleanedRow) == count($dbColumns)) {
                    $stmt->execute($cleanedRow);
                    $rowCount++;
                }
                
            } catch (PDOException $e) {
                $errorCount++;
                if ($errorCount <= 5) { // Only show first 5 errors
                    echo "⚠️  Error inserting row " . ($rowCount + $errorCount) . ": " . $e->getMessage() . "\n";
                }
            }
        }
        
        fclose($handle);
        
        echo "✅ Imported $rowCount rows into $tableName";
        if ($errorCount > 0) {
            echo " ($errorCount errors)";
        }
        echo "\n\n";
    }
    
    // Verify import results
    echo "=== Import Summary ===\n";
    foreach (array_keys($csvMappings) as $tableName) {
        $stmt = $db->query("SELECT COUNT(*) FROM $tableName");
        $count = $stmt->fetchColumn();
        echo "$tableName: $count records\n";
    }
    
    echo "\n✅ CSV import completed successfully!\n";
    
} catch (Exception $e) {
    echo "❌ Error: " . $e->getMessage() . "\n";
}
?>
