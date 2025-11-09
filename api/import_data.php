<?php
// Increase execution time and memory limit for large file processing
set_time_limit(600); // 10 minutes
ini_set('memory_limit', '256M');

// Include database configuration
require_once 'config.php';

// Define the mapping of CSV files to database tables
$data_mapping = [
    'districts_2000' => 'Data/districts_2000.csv',
    'districts_2010' => 'Data/districts_2010.csv',
    'districts_2021' => 'Data/districts_2021.csv',
    'localities_2000' => 'Data/Localities_2000.csv',
    'localities_2010' => 'Data/localities _2010.csv', // Note the space in filename
    'localities_2021' => 'Data/localities_2021.csv'
];

// Define column mapping for CSV headers to database columns
$column_map = [
    // District and Locality Names
    'id' => 'id',
    'district' => 'district_name',
    'districtname' => 'district_name',
    'locality' => 'locality_name',
    'localityname' => 'locality_name',
    'locality_name' => 'locality_name',
    'district_name' => 'district_name',

    // Population variations - handle the actual CSV column names
    'male' => 'male_population',
    'malepopulation' => 'male_population',
    'malepop' => 'male_population',
    'male population' => 'male_population',
    'female' => 'female_population',
    'femalepopulation' => 'female_population',
    'fempop' => 'female_population',
    'female population' => 'female_population',
    'total' => 'total_population',
    'totall' => 'total_population', // Handle the typo 'totaL'
    'totalpopulation' => 'total_population',
    'totalpop' => 'total_population',
    'totpop' => 'total_population',
    'total population' => 'total_population',

    // Household variations
    'household' => 'households',
    'households' => 'households',
    'houses' => 'households',
    'hholds' => 'households',
    'house holds' => 'households',
    'households' => 'households',
];

// --- Main Execution ---
try {
    // Get PDO instance
    $pdo = Database::getInstance()->getConnection();
    echo "Database connection successful.\n";

    if (isset($_GET['action']) && $_GET['action'] == 'clear') {
        clearAllTables($pdo);
    } else {
        importAllData($pdo, $column_map, $data_mapping);
    }

} catch (PDOException $e) {
    // Catch connection errors
    http_response_code(500);
    echo json_encode(['error' => 'Database operation failed: ' . $e->getMessage()]);
} catch (Exception $e) {
    // Catch other general errors
    http_response_code(500);
    echo json_encode(['error' => 'An unexpected error occurred: ' . $e->getMessage()]);
}

function clearAllTables($db) {
    $years = ['2000', '2010', '2021'];
    $tablesToClear = [];
    foreach ($years as $year) {
        $tablesToClear[] = "localities_$year";
        $tablesToClear[] = "districts_$year";
    }

    try {
        foreach ($tablesToClear as $table) {
            $db->exec("TRUNCATE TABLE `$table`");
            echo "Table `$table` cleared successfully.<br>";
        }
        echo "============================================\n";
        echo "All tables cleared successfully.\n";
        echo "============================================\n";
    } catch (PDOException $e) {
        echo "Failed to clear tables: " . $e->getMessage();
    }
}

function importAllData($db, $columnMapping, $dataMapping) {
    // Clear existing data from tables before import
    echo "Clearing existing data from tables...\n";
    foreach (array_keys($dataMapping) as $table) {
        $db->exec("TRUNCATE TABLE `$table`");
        echo "  - Table `$table` cleared.\n";
    }
    echo "All tables cleared successfully.\n\n";

    // Process each file
    $total_records_imported = 0;
    foreach ($dataMapping as $table => $file_path) {
        echo "--- Processing file: $file_path for table: $table ---\n";
        
        if (!file_exists($file_path)) {
            echo "  [ERROR] File not found: $file_path. Skipping.\n\n";
            continue;
        }

        $file = fopen($file_path, 'r');
        if (!$file) {
            echo "  [ERROR] Could not open file: $file_path. Skipping.\n\n";
            continue;
        }

        // Check for and skip UTF-8 BOM
        if (fgets($file, 4) !== "\xef\xbb\xbf") {
            rewind($file);
        }

        // Get header row to determine columns
        $header = fgetcsv($file);
        if (!$header) {
            echo "  [ERROR] Could not read header from $file_path. Skipping.\n\n";
            fclose($file);
            continue;
        }
        
        echo "  Original CSV headers: " . implode(', ', $header) . "\n";
        
        // Map CSV headers to database columns
        $mapped_header = [];
        $csv_to_db_mapping = [];
        
        foreach ($header as $index => $col) {
            $clean_col = strtolower(trim($col));
            $db_column = $columnMapping[$clean_col] ?? null;
            
            if ($db_column && !in_array($db_column, $mapped_header)) {
                $mapped_header[] = $db_column;
                $csv_to_db_mapping[$index] = $db_column;
            } else if ($db_column) {
                echo "  [WARNING] Duplicate column mapping for '$col' -> '$db_column', skipping.\n";
            } else {
                echo "  [WARNING] Unmapped column: '$col' (index: $index)\n";
            }
        }
        
        // Add missing required columns with default values
        $required_columns = [];
        
        if (strpos($table, 'districts_') === 0) {
            // Districts table structure
            $required_columns = ['id', 'district_name', 'male_population', 'female_population', 'total_population', 'households', 'head_male', 'head_female'];
        } else {
            // Localities table structure
            $required_columns = ['id', 'locality_name', 'district_name', 'male_population', 'female_population', 'total_population', 'households', 'head_male', 'head_female'];
        }
        
        $missing_columns = array_diff($required_columns, $mapped_header);
        
        if (!empty($missing_columns)) {
            echo "  Adding missing columns: " . implode(', ', $missing_columns) . "\n";
            foreach ($missing_columns as $col) {
                $mapped_header[] = $col;
            }
        }
        
        echo "  Final database columns: " . implode(', ', $mapped_header) . "\n";
        
        // Prepare the SQL statement
        $placeholders = rtrim(str_repeat('?,', count($mapped_header)), ',');
        $sql = "INSERT INTO `$table` (`" . implode('`, `', $mapped_header) . "`) VALUES ($placeholders)";
        $stmt = $db->prepare($sql);

        // Begin transaction for efficiency
        $db->beginTransaction();
        $records_in_file = 0;
        
        // Read and insert data row by row
        while (($row = fgetcsv($file)) !== FALSE) {
            // Skip empty rows
            if (count(array_filter($row)) == 0) {
                continue;
            }

            // Build the data row for database insertion
            $db_row = [];
            foreach ($mapped_header as $col) {
                if (isset($csv_to_db_mapping[array_search($col, $mapped_header)])) {
                    // This column exists in CSV, get the value
                    $csv_index = array_search($col, array_values($csv_to_db_mapping));
                    $value = $row[$csv_index] ?? null;
                } else {
                    // This is a missing column, provide default value
                    switch ($col) {
                        case 'id':
                            $value = null; // Auto-increment
                            break;
                        case 'head_male':
                        case 'head_female':
                            $value = 0; // Default to 0 for missing head data
                            break;
                        default:
                            $value = 0;
                    }
                }
                
                // Clean and convert the value
                $value = cleanAndConvertValue($value, $col);
                $db_row[] = $value;
            }
            
            try {
                $stmt->execute($db_row);
                $records_in_file++;
            } catch (PDOException $e) {
                // If a row fails, rollback and report error, but continue to next file
                $db->rollBack();
                echo "  [ERROR] Failed to insert row: " . implode(', ', $db_row) . "\n";
                echo "  Error details: " . $e->getMessage() . "\n";
                // Continue to the next file
                continue 2; 
            }
        }

        // Commit the transaction
        $db->commit();
        fclose($file);
        
        echo "  Successfully imported $records_in_file records into `$table`.\n\n";
        $total_records_imported += $records_in_file;
    }

    echo "============================================\n";
    echo "Data import completed successfully.\n";
    echo "Total records imported across all files: $total_records_imported\n";
    echo "============================================\n";
}

function cleanAndConvertValue($value, $column) {
    if ($value === null || $value === '') {
        return 0;
    }
    
    // Remove commas and other non-numeric characters for population/household columns
    if (in_array($column, ['male_population', 'female_population', 'total_population', 'households', 'head_male', 'head_female'])) {
        $value = preg_replace('/[^0-9.-]/', '', $value);
        return intval($value) ?: 0;
    }
    
    // For text columns, just trim
    return trim($value);
}
?>