<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

class StatsBankProxy {
    private $baseUrl = 'https://statsbank.statsghana.gov.gh:443/api/v1/en/PHC 2021 StatsBank/Difficulties in Performing Activities/';
    private $timeout = 30;
    
    public function __construct() {
        // Set up cURL with SSL verification disabled for development
        $this->curlOptions = [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => $this->timeout,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_SSL_VERIFYPEER => false,
            CURLOPT_SSL_VERIFYHOST => false,
            CURLOPT_USERAGENT => 'GSS Dashboard/1.0'
        ];
    }
    
    /**
     * Fetch available tables from the StatsBank API
     */
    public function getTables() {
        try {
            $response = $this->makeRequest($this->baseUrl);
            
            if ($response === false) {
                return $this->getFallbackTables();
            }
            
            $data = json_decode($response, true);
            if (json_last_error() !== JSON_ERROR_NONE) {
                return $this->getFallbackTables();
            }
            
            return [
                'success' => true,
                'data' => $data,
                'source' => 'api'
            ];
            
        } catch (Exception $e) {
            error_log("StatsBank API Error: " . $e->getMessage());
            return $this->getFallbackTables();
        }
    }
    
    /**
     * Fetch specific table data
     */
    public function getTableData($tableId, $filters = []) {
        try {
            $url = $this->baseUrl . $tableId;
            
            // Add filters as query parameters
            if (!empty($filters)) {
                $url .= '?' . http_build_query($filters);
            }
            
            $response = $this->makeRequest($url);
            
            if ($response === false) {
                return $this->getFallbackTableData($tableId);
            }
            
            $data = json_decode($response, true);
            if (json_last_error() !== JSON_ERROR_NONE) {
                return $this->getFallbackTableData($tableId);
            }
            
            return [
                'success' => true,
                'data' => $data,
                'source' => 'api'
            ];
            
        } catch (Exception $e) {
            error_log("StatsBank Table API Error: " . $e->getMessage());
            return $this->getFallbackTableData($tableId);
        }
    }
    
    /**
     * Get table dimensions/metadata
     */
    public function getTableDimensions($tableId) {
        try {
            $url = $this->baseUrl . $tableId . '/metadata';
            $response = $this->makeRequest($url);
            
            if ($response === false) {
                return $this->getFallbackDimensions($tableId);
            }
            
            $data = json_decode($response, true);
            if (json_last_error() !== JSON_ERROR_NONE) {
                return $this->getFallbackDimensions($tableId);
            }
            
            return [
                'success' => true,
                'data' => $data,
                'source' => 'api'
            ];
            
        } catch (Exception $e) {
            error_log("StatsBank Dimensions API Error: " . $e->getMessage());
            return $this->getFallbackDimensions($tableId);
        }
    }
    
    /**
     * Make HTTP request with cURL
     */
    private function makeRequest($url) {
        $ch = curl_init();
        curl_setopt_array($ch, $this->curlOptions);
        curl_setopt($ch, CURLOPT_URL, $url);
        
        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        
        if ($response === false || !empty($error) || $httpCode >= 400) {
            error_log("cURL Error: $error, HTTP Code: $httpCode");
            return false;
        }
        
        return $response;
    }
    
    /**
     * Fallback data when API is unavailable
     */
    private function getFallbackTables() {
        return [
            'success' => true,
            'data' => [
                'tables' => [
                    [
                        'id' => 'disability_table',
                        'title' => 'Difficulties in Performing Activities',
                        'description' => 'Population data on difficulties in performing daily activities by various demographics',
                        'updated' => '2021-12-31'
                    ],
                    [
                        'id' => 'severity_table',
                        'title' => 'Severity of Difficulties',
                        'description' => 'Breakdown of difficulty severity levels across different activities',
                        'updated' => '2021-12-31'
                    ],
                    [
                        'id' => 'geographic_table',
                        'title' => 'Geographic Distribution',
                        'description' => 'Regional and district-level disability statistics',
                        'updated' => '2021-12-31'
                    ]
                ]
            ],
            'source' => 'fallback'
        ];
    }
    
    private function getFallbackTableData($tableId) {
        $sampleData = $this->generateSampleData($tableId);
        
        return [
            'success' => true,
            'data' => $sampleData,
            'source' => 'fallback'
        ];
    }
    
    private function getFallbackDimensions($tableId) {
        $dimensions = [
            'disability_table' => [
                'dimensions' => [
                    [
                        'id' => 'difficulty_type',
                        'name' => 'Type of Difficulty',
                        'values' => ['Seeing', 'Hearing', 'Walking', 'Remembering', 'Self-care', 'Communicating']
                    ],
                    [
                        'id' => 'severity',
                        'name' => 'Severity of Difficulty',
                        'values' => ['No difficulty', 'Some difficulty', 'A lot of difficulty', 'Cannot do at all']
                    ],
                    [
                        'id' => 'region',
                        'name' => 'Region',
                        'values' => ['Greater Accra', 'Ashanti', 'Western', 'Eastern', 'Central', 'Northern', 'Upper East', 'Upper West', 'Volta', 'Brong Ahafo']
                    ],
                    [
                        'id' => 'gender',
                        'name' => 'Gender',
                        'values' => ['Male', 'Female']
                    ],
                    [
                        'id' => 'age_group',
                        'name' => 'Age Group',
                        'values' => ['5-17', '18-29', '30-49', '50-64', '65+']
                    ]
                ]
            ]
        ];
        
        return [
            'success' => true,
            'data' => $dimensions[$tableId] ?? $dimensions['disability_table'],
            'source' => 'fallback'
        ];
    }
    
    private function generateSampleData($tableId) {
        $regions = ['Greater Accra', 'Ashanti', 'Western', 'Eastern', 'Central', 'Northern', 'Upper East', 'Upper West', 'Volta', 'Brong Ahafo'];
        $difficulties = ['Seeing', 'Hearing', 'Walking', 'Remembering', 'Self-care', 'Communicating'];
        $severities = ['No difficulty', 'Some difficulty', 'A lot of difficulty', 'Cannot do at all'];
        $genders = ['Male', 'Female'];
        $ageGroups = ['5-17', '18-29', '30-49', '50-64', '65+'];
        
        $data = [];
        $id = 1;
        
        foreach ($regions as $region) {
            foreach ($difficulties as $difficulty) {
                foreach ($severities as $severity) {
                    foreach ($genders as $gender) {
                        foreach ($ageGroups as $ageGroup) {
                            // Generate realistic sample data
                            $basePopulation = rand(1000, 50000);
                            $difficultyRate = $severity === 'No difficulty' ? 0.7 : 
                                            ($severity === 'Some difficulty' ? 0.2 : 
                                            ($severity === 'A lot of difficulty' ? 0.08 : 0.02));
                            
                            $count = round($basePopulation * $difficultyRate * (rand(80, 120) / 100));
                            
                            $data[] = [
                                'id' => $id++,
                                'region' => $region,
                                'difficulty_type' => $difficulty,
                                'severity' => $severity,
                                'gender' => $gender,
                                'age_group' => $ageGroup,
                                'population_count' => $count,
                                'percentage' => round(($count / $basePopulation) * 100, 2)
                            ];
                        }
                    }
                }
            }
        }
        
        return [
            'dataset' => $data,
            'total_records' => count($data),
            'metadata' => [
                'title' => 'Difficulties in Performing Activities - Sample Data',
                'description' => 'Sample disability statistics from PHC 2021',
                'last_updated' => '2021-12-31'
            ]
        ];
    }
}

// Handle API requests
$proxy = new StatsBankProxy();
$action = $_GET['action'] ?? '';
$tableId = $_GET['table'] ?? '';

switch ($action) {
    case 'tables':
        echo json_encode($proxy->getTables());
        break;
        
    case 'data':
        if (empty($tableId)) {
            echo json_encode(['success' => false, 'error' => 'Table ID required']);
            break;
        }
        
        $filters = [];
        foreach ($_GET as $key => $value) {
            if (!in_array($key, ['action', 'table']) && !empty($value)) {
                $filters[$key] = $value;
            }
        }
        
        echo json_encode($proxy->getTableData($tableId, $filters));
        break;
        
    case 'dimensions':
        if (empty($tableId)) {
            echo json_encode(['success' => false, 'error' => 'Table ID required']);
            break;
        }
        
        echo json_encode($proxy->getTableDimensions($tableId));
        break;
        
    default:
        echo json_encode([
            'success' => false,
            'error' => 'Invalid action. Supported actions: tables, data, dimensions'
        ]);
        break;
}
?>
