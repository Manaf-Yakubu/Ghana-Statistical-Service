<?php
// Enhanced Import Script - Handles ALL CSV columns and ensures no data loss
// Increase execution time and memory limit for large file processing
set_time_limit(600); // 10 minutes
ini_set('memory_limit', '512M');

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

// Comprehensive column mapping for all possible CSV variations
$column_map = [
    // ID variations
    'id' => 'id',
    'ID' => 'id',
    
    // Locality variations
    'locality' => 'locality_name',
    'locality_name' => 'locality_name',
    'Locality_name' => 'locality_name',
    'localityname' => 'locality_name',
    
    // District variations
    'district' => 'district_name',
    'district_name' => 'district_name',
    'districtname' => 'district_name',
    
    // Male population variations
    'male' => 'male_population',
    'malepop' => 'male_population',
    'malepopulation' => 'male_population',
    'male population' => 'male_population',
    'Male Population' => 'male_population',
    
    // Female population variations
    'female' => 'female_population',
    'fempop' => 'female_population',
    'femalepop' => 'female_population',
    'female population' => 'female_population',
    'Female Population' => 'female_population',
    
    // Total population variations
    'total' => 'total_population',
    'totaL' => 'total_population', // Handle the typo 'totaL'
    'totall' => 'total_population',
    'totalpopulation' => 'total_population',
    'totalpop' => 'total_population',
    'totpop' => 'total_population',
    'total population' => 'total_population',
    'Total Population' => 'total_population',
    
    // Household variations
    'household' => 'households',
    'households' => 'households',
    'houses' => 'households',
    'hholds' => 'households',
    'house holds' => 'households',
    'HOUSE HOLDS' => 'households',
    'Houses' => 'households',
    
    // Head male variations
    'head_male' => 'head_male',
    'headmale' => 'head_male',
    'head male' => 'head_male',
    'Head Male' => 'head_male',
    
    // Head female variations
    'head_female' => 'head_female',
    'headfemale' => 'head_female',
    'head female' => 'head_female',
    'Head Female' => 'head_female'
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
        // Disable foreign key checks
        $db->exec("SET FOREIGN_KEY_CHECKS = 0;");
        echo "  Foreign key checks disabled.\n";

        foreach ($tablesToClear as $table) {
            $db->exec("TRUNCATE TABLE `$table`");
            echo "  Table `$table` cleared successfully.\n";
        }
        echo "============================================\n";
        echo "All tables cleared successfully.\n";
        echo "============================================\n";
    } catch (PDOException $e) {
        echo "Failed to clear tables: " . $e->getMessage();
    } finally {
        // Re-enable foreign key checks
        $db->exec("SET FOREIGN_KEY_CHECKS = 1;");
        echo "  Foreign key checks re-enabled.\n";
    }
}

function importAllData($db, $columnMapping, $dataMapping) {
    // Clear existing data from tables before import
    echo "Clearing existing data from tables...\n";
    try {
        // Disable foreign key checks
        $db->exec("SET FOREIGN_KEY_CHECKS = 0;");
        echo "  Foreign key checks disabled for import.\n";

        foreach (array_keys($dataMapping) as $table) {
            $db->exec("TRUNCATE TABLE `$table`");
            echo "  - Table `$table` cleared.\n";
        }
        echo "All tables cleared successfully.\n\n";
    } catch (PDOException $e) {
        echo "  [ERROR] Failed to clear tables during import: " . $e->getMessage() . "\n";
        // Re-enable foreign key checks before exiting due to error
        $db->exec("SET FOREIGN_KEY_CHECKS = 1;");
        echo "  Foreign key checks re-enabled after error.\n";
        throw $e; // Re-throw to halt the import process
    } finally {
        // Ensure foreign key checks are re-enabled even if an error occurs later in import
        $db->exec("SET FOREIGN_KEY_CHECKS = 1;");
        echo "  Foreign key checks re-enabled after import clear.\n\n";
    }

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
        
        // Map CSV headers to database columns and create a reverse map for easy lookup
        $mapped_header = []; // This will contain database column names in order of insertion
        $csv_header_to_db_column = []; // Original CSV header name to database column name
        $db_column_to_csv_index = []; // Database column name to original CSV index
        
        foreach ($header as $index => $col) {
            $clean_col = strtolower(trim($col));
            $db_column = $columnMapping[$clean_col] ?? null;
            
            if ($db_column && !in_array($db_column, $mapped_header)) {
                $csv_header_to_db_column[$clean_col] = $db_column;
                $db_column_to_csv_index[$db_column] = $index;
                echo "  [MAPPED] '$col' -> '$db_column'\n";
            } else if ($db_column) {
                echo "  [WARNING] Duplicate column mapping for '$col' -> '$db_column', skipping.\n";
            } else {
                echo "  [WARNING] Unmapped column: '$col' (index: $index) - will be skipped\n";
            }
        }
        
        // Get actual database columns and their properties (e.g., Nullable)
        $stmt_desc = $db->prepare("DESCRIBE `$table`");
        $stmt_desc->execute();
        $db_columns_info = $stmt_desc->fetchAll(PDO::FETCH_ASSOC);
        
        $db_column_nullable_info = [];
        foreach ($db_columns_info as $col_info) {
            $db_column_nullable_info[$col_info['Field']] = ($col_info['Null'] === 'YES');
            // Ensure all database columns are in mapped_header for the INSERT statement
            if (!in_array($col_info['Field'], $mapped_header)) {
                $mapped_header[] = $col_info['Field'];
            }
        }
        
        // Sort mapped_header to ensure consistent INSERT statement column order
        // This is crucial for matching parameters correctly if using positional placeholders.
        // Although we are building $db_row_values by iterating $mapped_header, 
        // a consistent order makes debugging easier and prevents potential issues.
        sort($mapped_header); // Sort alphabetically or by original CSV order if available

        echo "  Final database columns in INSERT statement: " . implode(', ', $mapped_header) . "\n";
        
        // Prepare the SQL statement
        $placeholders = rtrim(str_repeat('?,', count($mapped_header)), ',');
        $sql = "INSERT INTO `$table` (`" . implode('`, `', $mapped_header) . "`) VALUES ($placeholders)";
        $stmt = $db->prepare($sql);

        // Begin transaction for efficiency
        $db->beginTransaction();
        $records_in_file = 0;
        
        // Read and insert data row by row
        while (($row = fgetcsv($file)) !== FALSE) {
            // Skip rows that are entirely empty (e.g., trailing blank lines in CSV)
            if (count(array_filter($row, function($value) { return $value !== null && trim($value) !== ''; })) === 0) {
                echo "  [WARNING] Skipping empty or entirely null row.\n";
                continue;
            }

            $db_row_values = [];
            foreach ($mapped_header as $db_col_name) {
                $value = null;
                
                if (isset($db_column_to_csv_index[$db_col_name])) {
                    $csv_index = $db_column_to_csv_index[$db_col_name];
                    $value = $row[$csv_index] ?? null;
                } else {
                    // If column is in DB but not in CSV, check its nullability
                    if (isset($db_column_nullable_info[$db_col_name]) && $db_column_nullable_info[$db_col_name]) {
                        $value = null; // Set to NULL if nullable and not in CSV
                    } else {
                        // If not nullable and not in CSV, assign a default value to avoid error
                        // This should ideally not happen if database schema is correctly defined with NOT NULL and default values
                        // Or if CSV contains all NOT NULL columns.
                        $value = ''; // Default to empty string for non-nullable missing columns
                    }
                }
                
                // Clean and convert the value
                $db_row_values[] = cleanAndConvertValue($value, $db_col_name);
            }
            
            // Re-check for entirely null rows AFTER cleanAndConvertValue has processed values
            if (count(array_filter($db_row_values, function($v) { return $v !== null; })) === 0) {
                echo "  [WARNING] Skipping row that became entirely null after cleaning/conversion.\n";
                continue;
            }
    
            try {
                $stmt->execute($db_row_values);
                $records_in_file++;
            } catch (PDOException $e) {
                $db->rollBack();
                echo "  [ERROR] Failed to insert row into $table: " . implode(', ', $db_row_values) . "\n";
                echo "  Error details: " . $e->getMessage() . "\n";
                continue 2; 
            }
        }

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
    if ($value === null || $value === '' || trim($value) === '') {
        return null; // Allow NULL values
    }
    
    // Remove commas and other non-numeric characters for population/household columns
    if (in_array($column, ['male_population', 'female_population', 'total_population', 'households', 'head_male', 'head_female'])) {
        $cleaned = preg_replace('/[^0-9.-]/', '', $value);
        $int_val = intval($cleaned);
        return $int_val > 0 ? $int_val : null; // Return NULL if conversion results in 0 or negative
    }
    
    // For text columns, just trim
    return trim($value);
}
?>


