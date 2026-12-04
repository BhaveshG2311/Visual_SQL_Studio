CREATE DATABASE IF NOT EXISTS college_demo;
USE college_demo;

CREATE TABLE IF NOT EXISTS students (
  student_id INT PRIMARY KEY AUTO_INCREMENT,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE,
  city VARCHAR(80),
  admission_year INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS subjects (
  subject_id INT PRIMARY KEY AUTO_INCREMENT,
  subject_name VARCHAR(100) NOT NULL,
  department VARCHAR(80),
  credits INT NOT NULL DEFAULT 3
);
CREATE TABLE IF NOT EXISTS enrollments (
  enrollment_id INT PRIMARY KEY AUTO_INCREMENT,
  student_id INT NOT NULL,
  subject_id INT NOT NULL,
  enrolled_on DATE,
  marks DECIMAL(5,2),
  CONSTRAINT fk_enrollment_student FOREIGN KEY (student_id) REFERENCES students(student_id),
  CONSTRAINT fk_enrollment_subject FOREIGN KEY (subject_id) REFERENCES subjects(subject_id)
);
INSERT INTO students (full_name,email,city,admission_year) VALUES
('Rahul Sharma','rahul@example.com','Mumbai',2024),('Priya Shah','priya@example.com','Pune',2023),('Aman Verma','aman@example.com','Mumbai',2024),('Sara Khan','sara@example.com','Thane',2022)
ON DUPLICATE KEY UPDATE full_name=VALUES(full_name);
INSERT INTO subjects (subject_name,department,credits) VALUES
('Computer Science','Technology',4),('Mathematics','Science',3),('Database Systems','Technology',4),('Physics','Science',3);
INSERT INTO enrollments (student_id,subject_id,enrolled_on,marks) VALUES
(1,1,'2026-06-01',88),(2,2,'2026-06-02',91),(3,1,'2026-06-03',76),(1,3,'2026-06-04',93),(4,3,'2026-06-05',84);
