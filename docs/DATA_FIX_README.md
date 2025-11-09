# Data Fix Guide for Ghana Statistical Service

## Issues Identified

The system was experiencing inaccurate data display (showing values like 1 and 2 instead of proper population numbers) due to several data structure mismatches:

### 1. CSV Column Name Mismatches

**Localities CSV (2010):**
- Expected: `male_population`, `female_population`, `total_population`, `households`
- Actual: `male`, `female`, `totaL` (note the capital L), `household`

**Districts CSV (2010):**
- Expected: `male_population`, `female_population`, `total_population`, `households`
- Actual: `Male Population`, `Female population`, `Total Population`, `HOUSE HOLDS`

### 2. Missing Columns
- CSV files are missing `head_male` and `head_female` columns
- These are required by the database schema

### 3. Data Type Issues
- Population numbers in CSV contain commas (e.g., "1,024")
- Some values might not be properly converted to integers

## Files Fixed

### 1. `api/population.php`
- Added dynamic column detection using `DESCRIBE` queries
- Implemented proper column mapping for different data structures
- Added data cleaning and validation function
- Enhanced error handling with detailed error messages

### 2. `api/import_data.php`
- Fixed CSV column mapping to handle actual column names
- Added missing column handling with default values
- Implemented proper data type conversion
- Added better error reporting and debugging

### 3. `test_data.php`
- Created test script to verify database data integrity
- Helps debug any remaining issues

## How to Fix the Data

### Step 1: Clear Existing Data
```bash
# Run the import script with clear action
php api/import_data.php?action=clear
```

### Step 2: Re-import Data
```bash
# Run the import script to re-import all data
php api/import_data.php
```

### Step 3: Verify Data
```bash
# Run the test script to verify data integrity
php test_data.php
```

## Expected Results

After fixing, the system should:

1. **Display accurate population numbers** instead of 1, 2, etc.
2. **Handle all three census years** (2000, 2010, 2021) correctly
3. **Map CSV columns properly** to database columns
4. **Provide meaningful error messages** if issues occur

## Data Structure After Fix

### Localities Table Structure
```sql
- id (auto-increment)
- locality_name
- district_name
- male_population (from CSV 'male' column)
- female_population (from CSV 'female' column)
- total_population (from CSV 'totaL' column)
- households (from CSV 'household' column)
- head_male (default: 0)
- head_female (default: 0)
```

### Districts Table Structure
```sql
- id (auto-increment)
- district_name (from CSV 'district' column)
- male_population (from CSV 'Male Population' column)
- female_population (from CSV 'Female population' column)
- total_population (from CSV 'Total Population' column)
- households (from CSV 'HOUSE HOLDS' column)
- head_male (default: 0)
- head_female (default: 0)
```

## Troubleshooting

### If data still shows incorrectly:
1. Check the database directly: `SELECT * FROM localities_2010 LIMIT 5;`
2. Verify CSV files are in the correct location
3. Check file permissions for the Data/ directory
4. Review the import logs in `api/logs/api.log`

### Common Issues:
- **Permission denied**: Ensure web server can read CSV files
- **File not found**: Check file paths in `data_mapping` array
- **Database connection**: Verify database credentials in `config.php`

## Testing the Fix

1. **Navigate to the population data page**
2. **Enter a locality name** (e.g., "Wa Central")
3. **Select year 2010**
4. **Verify the displayed population numbers** are realistic (not 1, 2, etc.)
5. **Check summary cards** show proper totals
6. **Verify charts** display correct data

## Support

If issues persist after following this guide:
1. Check the browser console for JavaScript errors
2. Review the API logs in `api/logs/api.log`
3. Test the API directly: `api/population.php?action=locality&locality=Wa%20Central&year=2010`
