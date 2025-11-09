-- PostgreSQL Database Setup for Ghana Statistical Service
-- This script creates the database and tables for the GSS system

-- Create database (run this separately if needed)
-- CREATE DATABASE gss_database;

-- Connect to gss_database and run the following:

-- Create districts table for year 2000
CREATE TABLE IF NOT EXISTS districts_2000 (
    id SERIAL PRIMARY KEY,
    district_name VARCHAR(255) NULL,
    male_population INTEGER NULL,
    female_population INTEGER NULL,
    total_population INTEGER NULL,
    households INTEGER NULL,
    head_male INTEGER NULL,
    head_female INTEGER NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create districts table for year 2010
CREATE TABLE IF NOT EXISTS districts_2010 (
    id SERIAL PRIMARY KEY,
    district_name VARCHAR(255) NULL,
    male_population INTEGER NULL,
    female_population INTEGER NULL,
    total_population INTEGER NULL,
    households INTEGER NULL,
    head_male INTEGER NULL,
    head_female INTEGER NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create districts table for year 2021
CREATE TABLE IF NOT EXISTS districts_2021 (
    id SERIAL PRIMARY KEY,
    district_name VARCHAR(255) NULL,
    male_population INTEGER NULL,
    female_population INTEGER NULL,
    total_population INTEGER NULL,
    households INTEGER NULL,
    head_male INTEGER NULL,
    head_female INTEGER NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create localities tables for all years
CREATE TABLE IF NOT EXISTS localities_2000 (
    id SERIAL PRIMARY KEY,
    locality_name VARCHAR(255) NULL,
    district_name VARCHAR(255) NULL,
    male_population INTEGER NULL,
    female_population INTEGER NULL,
    total_population INTEGER NULL,
    households INTEGER NULL,
    head_male INTEGER NULL,
    head_female INTEGER NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS localities_2010 (
    id SERIAL PRIMARY KEY,
    locality_name VARCHAR(255) NULL,
    district_name VARCHAR(255) NULL,
    male_population INTEGER NULL,
    female_population INTEGER NULL,
    total_population INTEGER NULL,
    households INTEGER NULL,
    head_male INTEGER NULL,
    head_female INTEGER NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS localities_2021 (
    id SERIAL PRIMARY KEY,
    locality_name VARCHAR(255) NULL,
    district_name VARCHAR(255) NULL,
    male_population INTEGER NULL,
    female_population INTEGER NULL,
    total_population INTEGER NULL,
    households INTEGER NULL,
    head_male INTEGER NULL,
    head_female INTEGER NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create admin users table for authentication
CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(100) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    is_active BOOLEAN DEFAULT TRUE
);

-- Create activity logs table
CREATE TABLE IF NOT EXISTS activity_logs (
    id SERIAL PRIMARY KEY,
    action VARCHAR(100) NOT NULL,
    details TEXT NULL,
    user_id INTEGER NULL,
    ip_address INET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE SET NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_districts_2000_name ON districts_2000(district_name);
CREATE INDEX IF NOT EXISTS idx_districts_2010_name ON districts_2010(district_name);
CREATE INDEX IF NOT EXISTS idx_districts_2021_name ON districts_2021(district_name);
CREATE INDEX IF NOT EXISTS idx_localities_2000_district ON localities_2000(district_name);
CREATE INDEX IF NOT EXISTS idx_localities_2010_district ON localities_2010(district_name);
CREATE INDEX IF NOT EXISTS idx_localities_2021_district ON localities_2021(district_name);
CREATE INDEX IF NOT EXISTS idx_activity_logs_action ON activity_logs(action);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at);

-- Insert default admin user (password: admin123 - change this!)
INSERT INTO admin_users (username, password_hash, email) 
VALUES ('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@gss.gov.gh')
ON CONFLICT (username) DO NOTHING;

-- Insert sample data for testing (Upper West Region districts)
INSERT INTO districts_2021 (district_name, male_population, female_population, total_population, households, head_male, head_female) VALUES
('Wa Municipal', 52000, 55000, 107000, 18500, 12000, 6500),
('Jirapa', 45000, 48000, 93000, 16200, 10500, 5700),
('Lawra', 38000, 40000, 78000, 13600, 8800, 4800),
('Nadowli-Kaleo', 42000, 44000, 86000, 15000, 9700, 5300),
('Nandom', 35000, 37000, 72000, 12500, 8100, 4400),
('Sissala East', 28000, 30000, 58000, 10100, 6500, 3600),
('Sissala West', 25000, 27000, 52000, 9000, 5800, 3200),
('Wa East', 33000, 35000, 68000, 11800, 7600, 4200),
('Wa West', 30000, 32000, 62000, 10800, 6900, 3900),
('Daffiama Bussie Issa', 22000, 24000, 46000, 8000, 5200, 2800),
('Lambussie Karni', 18000, 20000, 38000, 6600, 4300, 2300)
ON CONFLICT DO NOTHING;

-- Copy similar data for other years (with slight variations)
INSERT INTO districts_2010 (district_name, male_population, female_population, total_population, households, head_male, head_female)
SELECT district_name, 
       ROUND(male_population * 0.85), 
       ROUND(female_population * 0.85), 
       ROUND(total_population * 0.85), 
       ROUND(households * 0.85), 
       ROUND(head_male * 0.85), 
       ROUND(head_female * 0.85)
FROM districts_2021
ON CONFLICT DO NOTHING;

INSERT INTO districts_2000 (district_name, male_population, female_population, total_population, households, head_male, head_female)
SELECT district_name, 
       ROUND(male_population * 0.70), 
       ROUND(female_population * 0.70), 
       ROUND(total_population * 0.70), 
       ROUND(households * 0.70), 
       ROUND(head_male * 0.70), 
       ROUND(head_female * 0.70)
FROM districts_2021
ON CONFLICT DO NOTHING;

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers to automatically update the updated_at column
CREATE TRIGGER update_districts_2000_updated_at BEFORE UPDATE ON districts_2000 FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_districts_2010_updated_at BEFORE UPDATE ON districts_2010 FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_districts_2021_updated_at BEFORE UPDATE ON districts_2021 FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_localities_2000_updated_at BEFORE UPDATE ON localities_2000 FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_localities_2010_updated_at BEFORE UPDATE ON localities_2010 FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_localities_2021_updated_at BEFORE UPDATE ON localities_2021 FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions (adjust as needed)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;
-- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO postgres;

COMMIT;
