CREATE DATABASE IF NOT EXISTS aws_infra_automation;
USE aws_infra_automation;

-- Users table
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Infrastructure table
CREATE TABLE infrastructure (
    id INT PRIMARY KEY AUTO_INCREMENT,
    project_name VARCHAR(100) NOT NULL,
    environment ENUM('dev', 'staging', 'prod') NOT NULL,
    region VARCHAR(50) NOT NULL,
    os_type VARCHAR(50) NOT NULL,
    instance_type VARCHAR(50) NOT NULL,
    key_pair_name VARCHAR(100) NOT NULL,
    instance_id VARCHAR(50) NULL,
    status ENUM('pending', 'active', 'failed', 'destroyed') DEFAULT 'pending',
    public_ip VARCHAR(15) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default admin user (password: admin123)
INSERT INTO users (username, password_hash) VALUES 
('admin', '$2a$10$IMvX5ebR7qsflYZwgXSnqefKg8BqU6W5q8241Qdi5HKmvVVT/Z3i.');