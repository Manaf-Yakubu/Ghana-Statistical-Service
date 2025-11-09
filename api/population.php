<?php
require_once 'config.php';

$db = Database::getInstance()->getConnection();

// =======================================================================================
// HELPER FUNCTIONS (Only define if not already defined in config.php)
// =======================================================================================

if (!function_exists('sendResponse')) {
    /**
     * Sends a JSON response to the client.
     * @param mixed $data The data to encode and send.
     */
    function sendResponse($data) {
        header('Content-Type: application/json');
        echo json_encode($data);
        exit;
    }
}

if (!function_exists('sendError')) {
    /**
     * Sends a JSON error response to the client.
     * @param string $message The error message.
     * @param int $statusCode The HTTP status code.
     */
    function sendError($message, $statusCode = 400) {
        http_response_code($statusCode);
        // In a production environment, you might want to log the detailed error but send a generic message to the client.
        sendResponse(['error' => $message]);
    }
}

if (!function_exists('validateInput')) {
    /**
     * Sanitizes a user input string.
     * @param string $input The string to sanitize.
     * @return string The sanitized string.
     */
    function validateInput($input) {
        return htmlspecialchars(strip_tags(trim($input)), ENT_QUOTES, 'UTF-8');
    }
}

if (!function_exists('logActivity')) {
    /**
     * Logs an activity or error to the API log file.
     * @param string $action The action being performed (e.g., 'API_REQUEST', 'ERROR').
     * @param string $details A description of the activity.
     */
    function logActivity($action, $details) {
        $logFile = __DIR__ . '/logs/api.log';
        $timestamp = date('Y-m-d H:i:s');
        $ip = $_SERVER['REMOTE_ADDR'];
        $logMessage = "[$timestamp] [$ip] [$action] $details" . PHP_EOL;
        
        if (!file_exists(__DIR__ . '/logs')) {
            mkdir(__DIR__ . '/logs', 0777, true);
        }
        
        file_put_contents($logFile, $logMessage, FILE_APPEND);
    }
}

if (!function_exists('calculateSummary')) {
    /**
     * Calculates summary statistics from a dataset of population records.
     * @param array $data An array of population records.
     * @return array An array containing summary statistics.
     */
    function calculateSummary($data) {
        $summary = [
            'total_male' => 0,
            'total_female' => 0,
            'total_population' => 0,
            'total_households' => 0,
            'total_head_male' => 0,
            'total_head_female' => 0,
            'average_population' => 0,
            'average_households' => 0
        ];
        
        foreach ($data as $row) {
            $summary['total_male'] += ($row['male_population'] ?? 0);
            $summary['total_female'] += ($row['female_population'] ?? 0);
            $summary['total_population'] += ($row['total_population'] ?? 0);
            $summary['total_households'] += ($row['households'] ?? 0);
            $summary['total_head_male'] += ($row['head_male'] ?? 0);
            $summary['total_head_female'] += ($row['head_female'] ?? 0);
        }
        
        $count = count($data);
        if ($count > 0) {
            $summary['average_population'] = round($summary['total_population'] / $count);
            $summary['average_households'] = round($summary['total_households'] / $count);
        }
        
        return $summary;
    }
}

if (!function_exists('cleanPopulationData')) {
    /**
     * Cleans and standardizes population data fields.
     * @param array $data The dataset to clean.
     * @return array The cleaned dataset.
     */
    function cleanPopulationData($data) {
        foreach ($data as &$row) {
            $row['male_population'] = getNullableInt($row['male_population'] ?? null);
            $row['female_population'] = getNullableInt($row['female_population'] ?? null);
            $row['total_population'] = getNullableInt($row['total_population'] ?? null);
            $row['households'] = getNullableInt($row['households'] ?? null);
            $row['head_male'] = getNullableInt($row['head_male'] ?? null);
            $row['head_female'] = getNullableInt($row['head_female'] ?? null);
            
            if (($row['total_population'] === 0 || $row['total_population'] === null) && ($row['male_population'] > 0 || $row['female_population'] > 0)) {
                $row['total_population'] = ($row['male_population'] ?? 0) + ($row['female_population'] ?? 0);
            }
            
            if ($row['total_population'] !== null && $row['total_population'] < 0) $row['total_population'] = null;
            if ($row['male_population'] !== null && $row['male_population'] < 0) $row['male_population'] = null;
            if ($row['female_population'] !== null && $row['female_population'] < 0) $row['female_population'] = null;
            if ($row['households'] !== null && $row['households'] < 0) $row['households'] = null;
        }
        
        return $data;
    }
}

if (!function_exists('getNullableInt')) {
    /**
     * Converts a value to a nullable integer. Returns null for non-positive or empty values.
     * @param mixed $value The value to convert.
     * @return int|null The integer value or null.
     */
    function getNullableInt($value) {
        if ($value === null || $value === '' || trim((string)$value) === '') {
            return null;
        }
        $intVal = intval(preg_replace('/[^0-9.-]/', '', (string)$value));
        return ($intVal > 0) ? $intVal : null;
    }
}

// =======================================================================================
// ROUTING
// =======================================================================================

// Get request method and parameters
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$pathParts = explode('/', trim($path, '/'));

// Route the request based on the HTTP method.
switch ($method) {
    case 'GET':
        // Determine the action from the 'action' query parameter.
        $action = $_GET['action'] ?? '';
        logActivity('API_REQUEST', "Received action: $action with params: " . json_encode($_GET));

        // Route to the appropriate function based on the action.
        switch ($action) {
            case 'locality':
                getLocalityData();
                break;
            case 'district':
                getDistrictData();
                break;
            case 'localities_by_district':
                getLocalitiesByDistrict();
                break;
            case 'localities':
                getAllLocalities();
                break;
            case 'districts':
                $year = $_GET['year'] ?? '';
                if (empty($year)) {
                    // If no year is specified, get all districts from all years
                    $result = getAllDistrictsAllYears();
                } else {
                    // Get districts for a specific year
                    $result = getAllDistricts($year);
                }
                
                // Set proper headers and encode the response
                header('Content-Type: application/json');
                echo json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
                exit;
                break;
            case 'suggest_localities':
                suggestLocalities();
                break;
            case 'suggest_districts':
                suggestDistricts();
                break;
            case 'chart_data':
                getChartData();
                break;
            default:
                sendError('Invalid action parameter');
        }
        break;
        
    default:
        sendError('Method not allowed', 405);
}

/**
 * Retrieves population data for a specific locality and year.
 */
function getLocalityData() {
    global $db;
    
    $localityName = validateInput($_GET['locality'] ?? '');
    $year = validateInput($_GET['year'] ?? '');
    
    if (empty($localityName) || empty($year)) {
        sendError('Locality name and year are required');
    }
    
    // Whitelist the year to prevent SQL injection via table name.
    if (!in_array($year, ['2000', '2010', '2021'])) {
        sendError('Invalid year. Must be 2000, 2010, or 2021');
    }
    
    $tableName = "localities_$year";
    
    try {
        // Check if the table exists and get column information
        $stmt = $db->prepare("SELECT column_name FROM information_schema.columns WHERE table_name = ?");
        $stmt->execute([$tableName]);
        $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        // Build query based on available columns
        $selectFields = [];
        $hasHeadMale = in_array('head_male', $columns);
        $hasHeadFemale = in_array('head_female', $columns);
        
        if ($hasHeadMale && $hasHeadFemale) {
            $selectFields = [
                'locality_name', 'district_name', 'male_population', 'female_population', 
                '(male_population + female_population) AS total_population', 
                'households', 'head_male', 'head_female'
            ];
        } else {
            // Handle CSV data structure
            $selectFields = [
                'locality_name', 'district_name', 'male AS male_population', 'female AS female_population', 
                'totaL AS total_population', 'household AS households',
                'NULL AS head_male', 'NULL AS head_female' // Default values for missing columns
            ];
        }
        
        $sql = "SELECT " . implode(', ', $selectFields) . " FROM $tableName WHERE LOWER(locality_name) LIKE LOWER(:locality_name) ORDER BY total_population DESC";
        
        logActivity('getLocalityData', "Executing SQL: $sql with params: locality_name=$localityName");
        
        $stmt = $db->prepare($sql);
        $stmt->execute(['locality_name' => "%$localityName%"]);
        $data = $stmt->fetchAll();
        
        logActivity('getLocalityData', "Query returned " . count($data) . " rows.");
        
        if (empty($data)) {
            sendResponse([
                'message' => 'No data found for the specified locality',
                'data' => [],
                'year' => $year,
                'locality' => $localityName
            ]);
        }
        
        // Clean and validate the data
        $data = cleanPopulationData($data);
        
        // Calculate summary statistics
        $summary = calculateSummary($data);
        
        sendResponse([
            'data' => $data,
            'summary' => $summary,
            'year' => $year,
            'locality' => $localityName,
            'count' => count($data)
        ]);
        
    } catch (PDOException $e) {
        logActivity('ERROR', 'Database error in getLocalityData: ' . $e->getMessage());
        // Avoid sending detailed SQL errors to the client in production.
        sendError('A database error occurred while fetching locality data.');
    }
}

/**
 * Retrieves population data for a specific district and year.
 */
function getDistrictData() {
    global $db;
    
    $districtName = validateInput($_GET['district'] ?? '');
    $year = validateInput($_GET['year'] ?? '');
    
    if (empty($districtName) || empty($year)) {
        sendError('District name and year are required');
    }
    
    // Whitelist the year to ensure table name is safe.
    if (!in_array($year, ['2000', '2010', '2021'])) {
        sendError('Invalid year. Must be 2000, 2010, or 2021');
    }
    
    $tableName = "districts_$year"; // Directly query the districts table
    
    try {
        // Check if the table exists and get column information
        $stmt = $db->prepare("SELECT column_name FROM information_schema.columns WHERE table_name = ?");
        $stmt->execute([$tableName]);
        $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        // Build query based on available columns
        $selectFields = [];
        $hasHeadMale = in_array('head_male', $columns);
        $hasHeadFemale = in_array('head_female', $columns);
        $hasHouseholds = in_array('households', $columns);
        
        $selectFields[] = 'district_name';
        $selectFields[] = 'male_population';
        $selectFields[] = 'female_population';
        $selectFields[] = '(male_population + female_population) AS total_population';
        $selectFields[] = $hasHouseholds ? 'households' : 'NULL AS households';
        $selectFields[] = $hasHeadMale ? 'head_male' : 'NULL AS head_male';
        $selectFields[] = $hasHeadFemale ? 'head_female' : 'NULL AS head_female';
        
        $sql = "SELECT " . implode(', ', $selectFields) . " FROM $tableName WHERE LOWER(district_name) LIKE LOWER(:district_name)";
        
        logActivity('getDistrictData', "Executing SQL: $sql with params: district_name=$districtName");
        
        $stmt = $db->prepare($sql);
        $stmt->execute(['district_name' => "%$districtName%"]);
        $data = $stmt->fetchAll();
        
        logActivity('getDistrictData', "Query returned " . count($data) . " rows.");
        
        if (empty($data)) {
            sendResponse([
                'message' => 'No data found for the specified district',
                'data' => [],
                'year' => $year,
                'district' => $districtName
            ]);
        }
        
        // Clean and validate the data (should be a single row for district data)
        $cleanedData = cleanPopulationData($data); 
        
        // Since it's district data, we expect one row, sum it up as a summary for consistency
        $summary = calculateSummary($cleanedData); // This will sum up the single row's data
        
        sendResponse([
            'data' => $cleanedData,
            'summary' => $summary,
            'year' => $year,
            'district' => $districtName,
            'count' => count($cleanedData)
        ]);
        
    } catch (PDOException $e) {
        logActivity('ERROR', 'Database error in getDistrictData: ' . $e->getMessage());
        sendError('A database error occurred while fetching district data.');
    }
}

/**
 * Retrieves all localities for a given year.
 */
function getAllLocalities() {
    global $db;
    
    $year = validateInput($_GET['year'] ?? '2021');
    
    if (!in_array($year, ['2000', '2010', '2021'])) {
        sendError('Invalid year. Must be 2000, 2010, or 2021');
    }
    
    $tableName = "localities_$year";
    
    try {
        // Check if the table exists and get column information
        $stmt = $db->prepare("SELECT column_name FROM information_schema.columns WHERE table_name = ?");
        $stmt->execute([$tableName]);
        $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        // Build query based on available columns
        if (in_array('male_population', $columns) && in_array('female_population', $columns)) {
            $sql = "SELECT locality_name, district_name, (male_population + female_population) as total_population FROM $tableName ORDER BY total_population DESC";
        } else {
            // Handle CSV data structure
            $sql = "SELECT locality_name, district_name, totaL as total_population FROM $tableName ORDER BY total_population DESC";
        }
        
        logActivity('getAllLocalities', "Executing SQL: $sql");
        
        $stmt = $db->prepare($sql);
        $stmt->execute();
        $data = $stmt->fetchAll();
        
        logActivity('getAllLocalities', "Query returned " . count($data) . " rows.");
        
        sendResponse([
            'data' => $data,
            'year' => $year,
            'count' => count($data)
        ]);
        
    } catch (PDOException $e) {
        logActivity('ERROR', 'Database error in getAllLocalities: ' . $e->getMessage());
        sendError('A database error occurred while fetching all localities.');
    }
}

/**
 * Retrieves localities filtered by district and/or locality name for a given year.
 */
function getLocalitiesByDistrict() {
    global $db;
    
    $year = validateInput($_GET['year'] ?? '2021');
    $district = validateInput($_GET['district'] ?? '');
    $localityLike = validateInput($_GET['locality'] ?? ''); // optional text filter
    $limitParam = $_GET['limit'] ?? '';
    
    logActivity('getLocalitiesByDistrict', "Params - Year: $year, District: $district, Locality: $localityLike, Limit: $limitParam");

    if (!in_array($year, ['2000', '2010', '2021'])) {
        sendError('Invalid year. Must be 2000, 2010, or 2021');
    }
    
    $tableName = "localities_$year";
    
    try {
        $stmt = $db->prepare("SELECT column_name FROM information_schema.columns WHERE table_name = ?");
        $stmt->execute([$tableName]);
        $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        $selectFields = [];
        if (in_array('head_male', $columns) && in_array('head_female', $columns)) {
            $selectFields = [
                'locality_name', 'district_name', 'male_population', 'female_population', 
                '(male_population + female_population) AS total_population', 
                'households', 'head_male', 'head_female'
            ];
        } else {
            $selectFields = [
                'locality_name', 'district_name', 'male AS male_population', 'female AS female_population', 
                'totaL AS total_population', 'household AS households',
                'NULL AS head_male', 'NULL AS head_female'
            ];
        }
        
        $sql = "SELECT " . implode(', ', $selectFields) . " FROM $tableName";
        $params = [];
        $conditions = [];

        if (!empty($district)) {
            $conditions[] = "UPPER(district_name) = UPPER(:district)";
            $params[':district'] = $district;
        }

        if (!empty($localityLike)) {
            $conditions[] = "UPPER(locality_name) LIKE UPPER(:locality)";
            $params[':locality'] = "%$localityLike%";
        }

        if (!empty($conditions)) {
            $sql .= " WHERE " . implode(' AND ', $conditions);
        }

        $sql .= " ORDER BY total_population DESC";
        
        if ($limitParam !== '' && strtolower((string)$limitParam) !== 'all') {
            $limit = (int)$limitParam;
            if ($limit > 0 && $limit <= 1000) { // safety cap
                $sql .= " LIMIT :limit";
                $params[':limit'] = $limit;
            }
        }
        
        logActivity('getLocalitiesByDistrict', "Executing SQL: $sql with params: " . json_encode($params));
        
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $data = $stmt->fetchAll();
        
        logActivity('getLocalitiesByDistrict', "Query returned " . count($data) . " rows.");
        
        // After fetching data, calculate summary statistics
        $summary = calculateSummary($data);
        
        sendResponse([
            'data' => $data,
            'year' => $year,
            'district' => $district,
            'count' => count($data),
            'summary' => $summary
        ]);
        
    } catch (PDOException $e) {
        logActivity('ERROR', 'Database error in getLocalitiesByDistrict: ' . $e->getMessage());
        sendError('Database error occurred: ' . $e->getMessage());
    }
}

/**
 * Retrieves a list of all districts for a given year.
 * @param string $year The year to query.
 * @return array A response array with district data.
 */
function getAllDistricts($year) {
    global $db;
    
    try {
        // First check if the table exists for the given year
        $tableName = 'districts_' . $year;
        
        // Check if table exists
        $tableCheck = $db->query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '$tableName')");
        if (!$tableCheck->fetchColumn()) {
            return [
                'success' => false,
                'message' => "No data available for year $year",
                'data' => [],
                'count' => 0,
                'year' => $year
            ];
        }
        
        // Get all districts for the specified year with proper error handling
        $sql = "SELECT 
                    COALESCE(NULLIF(TRIM(district_name), ''), 'Unknown') as district_name, 
                    COALESCE(total_population::integer, 0) as total_population,
                    COALESCE(male_population::integer, 0) as male_population,
                    COALESCE(female_population::integer, 0) as female_population,
                    COALESCE(households::integer, 0) as households
                FROM $tableName 
                WHERE district_name IS NOT NULL 
                AND TRIM(COALESCE(district_name, '')) != ''
                ORDER BY district_name ASC";
        
        $stmt = $db->prepare($sql);
        $stmt->execute();
        
        $districts = [];
        $totalPopulation = 0;
        $seenDistricts = []; // To track duplicates
        
        while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
            $districtName = trim($row['district_name']);
            
            // Skip if we've already seen this district (case-insensitive check)
            $lowerName = strtolower($districtName);
            if (in_array($lowerName, $seenDistricts)) {
                continue;
            }
            
            $district = [
                'district_name' => $districtName,
                'total_population' => (int)$row['total_population'],
                'male_population' => (int)$row['male_population'],
                'female_population' => (int)$row['female_population'],
                'households' => (int)$row['households']
            ];
            
            $districts[] = $district;
            $totalPopulation += $district['total_population'];
            $seenDistricts[] = $lowerName;
        }
        
        if (empty($districts)) {
            return [
                'success' => false,
                'message' => 'No districts found',
                'data' => [],
                'count' => 0,
                'year' => $year
            ];
        }
        
        return [
            'success' => true,
            'data' => $districts,
            'count' => count($districts),
            'total_population' => $totalPopulation,
            'year' => $year,
            'last_updated' => date('Y-m-d H:i:s')
        ];
        
    } catch (PDOException $e) {
        error_log("Database Error in getAllDistricts: " . $e->getMessage());
        return [
            'success' => false,
            'message' => 'Database error occurred',
            'error' => 'A database error occurred.', // Generic error for client
            'data' => [],
            'count' => 0,
            'year' => $year
        ];
    }
}

/**
 * Provides auto-suggestions for locality names based on a query string.
 */
function suggestLocalities() {
    global $db;
    
    // Debug: Log all GET parameters
    logActivity('suggestLocalities_DEBUG', "All GET params: " . json_encode($_GET));
    
    $query = validateInput($_GET['query'] ?? $_GET['term'] ?? $_GET['q'] ?? '');
    $year = validateInput($_GET['year'] ?? '2021');
    $limit = intval($_GET['limit'] ?? 50);
    
    logActivity('suggestLocalities_DEBUG', "Processed params: query='$query', year='$year', limit=$limit");
    
    
    if (!in_array($year, ['2000', '2010', '2021'])) {
        sendError('Invalid year. Must be 2000, 2010, or 2021');
    }
    
    $tableName = "localities_$year";
    
    try {
        if (empty($query) || strlen(trim($query)) < 1) {
            sendResponse([
                'suggestions' => [],
                'query' => $query,
                'year' => $year,
                'count' => 0
            ]);
            return;
        }
        
        $stmt = $db->prepare("
            SELECT DISTINCT locality_name, district_name 
            FROM $tableName 
            WHERE UPPER(locality_name) LIKE UPPER(:query) 
            ORDER BY locality_name ASC 
            LIMIT :limit
        ");
        
        $searchQuery = $query . "%";
        logActivity('suggestLocalities', "Executing SQL with params: query='$searchQuery', limit=$limit, original_term='$query'");
        
        $stmt->bindValue(':query', $searchQuery, PDO::PARAM_STR);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->execute();
        
        $suggestions = $stmt->fetchAll();
        
        logActivity('suggestLocalities', "Query returned " . count($suggestions) . " rows.");
        
        sendResponse([
            'suggestions' => $suggestions,
            'query' => $query,
            'year' => $year,
            'count' => count($suggestions)
        ]);
        
    } catch (PDOException $e) {
        logActivity('ERROR', 'Database error in suggestLocalities: ' . $e->getMessage());
        sendError('A database error occurred while fetching suggestions.');
    }
}

/**
 * Provides auto-suggestions for district names based on a query string.
 */
function suggestDistricts() {
    global $db;
    
    $query = validateInput($_GET['q'] ?? '');
    $year = validateInput($_GET['year'] ?? '2021');
    $limit = intval($_GET['limit'] ?? 50);
    
    
    if (!in_array($year, ['2000', '2010', '2021'])) {
        sendError('Invalid year. Must be 2000, 2010, or 2021');
    }
    
    $tableName = "districts_$year";
    
    try {
        $stmt = $db->prepare("
            SELECT DISTINCT district_name, total_population 
            FROM $tableName 
            WHERE district_name LIKE :query 
            ORDER BY district_name ASC 
            LIMIT :limit
        ");
        
        logActivity('suggestDistricts', "Executing SQL: " . $stmt->queryString . " with params: query=$query, limit=$limit");
        
        $stmt->bindValue(':query', "%$query%", PDO::PARAM_STR);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->execute();
        
        $suggestions = $stmt->fetchAll();
        
        logActivity('suggestDistricts', "Query returned " . count($suggestions) . " rows.");
        
        sendResponse([
            'suggestions' => $suggestions,
            'query' => $query,
            'year' => $year,
            'count' => count($suggestions)
        ]);
        
    } catch (PDOException $e) {
        logActivity('ERROR', 'Database error in suggestDistricts: ' . $e->getMessage());
        sendError('A database error occurred while fetching suggestions.');
    }
}

/**
 * Retrieves data formatted for charts based on type, year, and district.
 */
function getChartData() {
    global $db;
    
    $type = validateInput($_GET['type'] ?? '');
    $year = validateInput($_GET['year'] ?? '2021');
    $district = validateInput($_GET['district'] ?? '');
    
    if (!in_array($year, ['2000', '2010', '2021'])) {
        sendError('Invalid year. Must be 2000, 2010, or 2021');
    }
    
    try {
        switch ($type) {
            case 'population_by_district':
                getPopulationByDistrictChart($db, $year);
                break;
            case 'gender_distribution':
                getGenderDistributionChart($db, $year, $district);
                break;
            case 'top_localities':
                getTopLocalitiesChart($db, $year, $district);
                break;
            case 'population_growth':
                getPopulationGrowthChart($db);
                break;
            default:
                sendError('Invalid chart type');
        }
        
    } catch (PDOException $e) {
        logActivity('ERROR', 'Database error in getChartData: ' . $e->getMessage());
        sendError('A database error occurred while fetching chart data.');
    }
}

/**
 * Retrieves data for the 'Population by District' chart.
 * @param PDO $db The database connection object.
 * @param string $year The selected year.
 */
function getPopulationByDistrictChart($db, $year) {
    $tableName = "districts_$year";
    
    $stmt = $db->prepare("
        SELECT district_name, male_population, female_population, total_population 
        FROM $tableName 
        ORDER BY total_population DESC 
        LIMIT 15
    ");
    
    logActivity('getPopulationByDistrictChart', "Executing SQL: " . $stmt->queryString);
    
    $stmt->execute();
    $data = $stmt->fetchAll();
    
    logActivity('getPopulationByDistrictChart', "Query returned " . count($data) . " rows.");
    
    $chartData = [
        'labels' => array_column($data, 'district_name'),
        'datasets' => [
            [
                'label' => 'Male Population',
                'data' => array_column($data, 'male_population'),
                'backgroundColor' => '#3b82f6',
                'borderColor' => '#1e40af',
                'borderWidth' => 1
            ],
            [
                'label' => 'Female Population',
                'data' => array_column($data, 'female_population'),
                'backgroundColor' => '#60a5fa',
                'borderColor' => '#3b82f6',
                'borderWidth' => 1
            ]
        ]
    ];
    
    sendResponse([
        'chartData' => $chartData,
        'type' => 'population_by_district',
        'year' => $year,
        'rawData' => $data
    ]);
}

/**
 * Retrieves data for the 'Gender Distribution' chart.
 * @param PDO $db The database connection object.
 * @param string $year The selected year.
 * @param string $district Optional district to filter by.
 */
function getGenderDistributionChart($db, $year, $district = '') {
    if (!empty($district)) {
        $tableName = "localities_$year";
        $stmt = $db->prepare("
            SELECT 
                SUM(male_population) as total_male,
                SUM(female_population) as total_female
            FROM $tableName 
            WHERE district_name LIKE :district
        ");
        
        logActivity('getGenderDistributionChart', "Executing SQL: " . $stmt->queryString . " with params: district=$district");

        $stmt->execute(['district' => "%$district%"]);
    } else {
        $tableName = "districts_$year";
        $stmt = $db->prepare("
            SELECT 
                SUM(male_population) as total_male,
                SUM(female_population) as total_female
            FROM $tableName
        ");
        
        logActivity('getGenderDistributionChart', "Executing SQL: " . $stmt->queryString);

        $stmt->execute();
    }
    
    $data = $stmt->fetch();
    
    logActivity('getGenderDistributionChart', "Query returned " . count($data) . " rows.");
    
    $chartData = [
        'labels' => ['Male', 'Female'],
        'datasets' => [
            [
                'data' => [$data['total_male'], $data['total_female']],
                'backgroundColor' => ['#3b82f6', '#60a5fa'],
                'borderColor' => ['#1e40af', '#3b82f6'],
                'borderWidth' => 2
            ]
        ]
    ];
    
    sendResponse([
        'chartData' => $chartData,
        'type' => 'gender_distribution',
        'year' => $year,
        'district' => $district,
        'totals' => $data
    ]);
}

/**
 * Retrieves data for the 'Top 10 Localities' chart.
 * @param PDO $db The database connection object.
 * @param string $year The selected year.
 * @param string $district Optional district to filter by.
 */
function getTopLocalitiesChart($db, $year, $district = '') {
    $tableName = "localities_$year";
    $limit = 10;
    
    if (!empty($district)) {
        $stmt = $db->prepare("
            SELECT locality_name, district_name, total_population 
            FROM $tableName 
            WHERE district_name LIKE :district 
            ORDER BY total_population DESC 
            LIMIT :limit
        ");
        
        logActivity('getTopLocalitiesChart', "Executing SQL: " . $stmt->queryString . " with params: district=$district, limit=$limit");

        $stmt->bindValue(':district', "%$district%", PDO::PARAM_STR);
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    } else {
        $stmt = $db->prepare("
            SELECT locality_name, district_name, total_population 
            FROM $tableName 
            ORDER BY total_population DESC 
            LIMIT :limit
        ");
        
        logActivity('getTopLocalitiesChart', "Executing SQL: " . $stmt->queryString . " with params: limit=$limit");

        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    }
    
    $stmt->execute();
    $data = $stmt->fetchAll();
    
    logActivity('getTopLocalitiesChart', "Query returned " . count($data) . " rows.");
    
    $chartData = [
        'labels' => array_map(function($row) {
            return $row['locality_name'] . ' (' . $row['district_name'] . ')';
        }, $data),
        'datasets' => [
            [
                'label' => 'Population',
                'data' => array_column($data, 'total_population'),
                'backgroundColor' => '#1e3a8a',
                'borderColor' => '#1e40af',
                'borderWidth' => 1
            ]
        ]
    ];
    
    sendResponse([
        'chartData' => $chartData,
        'type' => 'top_localities',
        'year' => $year,
        'district' => $district,
        'rawData' => $data
    ]);
}

/**
 * Retrieves a list of all districts from all available years, with the most recent data for each district.
 * @return array A response array with district data from all years.
 */
function getAllDistrictsAllYears()
{
    global $db;
    
    try {
        $years = [2000, 2010, 2021];
        $allDistricts = [];
        
        foreach ($years as $year) {
            $table = 'districts_' . $year;
            
            // Check if table exists
            $stmt = $db->query("SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '$table')");
            if (!$stmt->fetchColumn()) {
                continue;
            }
            
            // Get districts for this year, filtering out empty names
            $stmt = $db->query("SELECT *, '$year' as census_year FROM $table WHERE district_name IS NOT NULL AND TRIM(district_name) != '' AND district_name != '' ORDER BY district_name");
            $districts = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            if (!empty($districts)) {
                $allDistricts = array_merge($allDistricts, $districts);
            }
        }
        
        // Remove duplicates by district_name (keep the most recent year)
        $uniqueDistricts = [];
        foreach ($allDistricts as $district) {
            $name = trim($district['district_name']);
            if (!empty($name) && (!isset($uniqueDistricts[$name]) || $uniqueDistricts[$name]['census_year'] < $district['census_year'])) {
                $uniqueDistricts[$name] = $district;
            }
        }
        
        // Reset array keys and sort by district name
        $uniqueDistricts = array_values($uniqueDistricts);
        
        // Final filter to remove any empty district names
        $filteredDistricts = array_filter($uniqueDistricts, function($district) {
            return !empty(trim($district['district_name']));
        });
        
        usort($filteredDistricts, function($a, $b) {
            return strcmp($a['district_name'], $b['district_name']);
        });
        
        return [
            'success' => true,
            'data' => array_values($filteredDistricts),
            'count' => count($filteredDistricts),
            'message' => 'Successfully retrieved all districts from all years'
        ];
        
    } catch (PDOException $e) {
        logActivity('ERROR', 'Error in getAllDistrictsAllYears: ' . $e->getMessage());
        return [
            'success' => false,
            'message' => 'Failed to retrieve districts: ' . $e->getMessage()
        ];
    }
}

/**
 * Retrieves data for the 'Population Growth Over Time' chart.
 * @param PDO $db The database connection object.
 */
function getPopulationGrowthChart($db)
{
    global $db;
    $years = ['2000', '2010', '2021'];
    $growthData = [];
    
    foreach ($years as $year) {
        $tableName = "districts_$year";
        $stmt = $db->prepare("SELECT SUM(total_population) as total FROM $tableName");
        
        logActivity('getPopulationGrowthChart', "Executing SQL: " . $stmt->queryString);

        $stmt->execute();
        $result = $stmt->fetch();
        $growthData[$year] = $result['total'];
    }
    
    logActivity('getPopulationGrowthChart', "Query returned " . count($growthData) . " rows.");
    
    $chartData = [
        'labels' => $years,
        'datasets' => [
            [
                'label' => 'Total Population',
                'data' => array_values($growthData),
                'backgroundColor' => 'rgba(59, 130, 246, 0.2)',
                'borderColor' => '#3b82f6',
                'borderWidth' => 3,
                'fill' => true,
                'tension' => 0.4
            ]
        ]
    ];
    
    sendResponse([
        'chartData' => $chartData,
        'type' => 'population_growth',
        'growthData' => $growthData
    ]);
}

?>
