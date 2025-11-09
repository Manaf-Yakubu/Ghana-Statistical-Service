<?php
require_once 'config.php';

header('Content-Type: application/json');

$db = Database::getInstance()->getConnection();

// Ensure it's a POST request
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Create messages table if it doesn't exist
    createContactMessagesTable($db);

    // Get form data
    $firstName = validateInput($_POST['first_name'] ?? '');
    $lastName = validateInput($_POST['last_name'] ?? '');
    $email = validateInput($_POST['email'] ?? '');
    $phone = validateInput($_POST['phone_number'] ?? '');
    $subject = validateInput($_POST['subject'] ?? '');
    $message = validateInput($_POST['message'] ?? '');

    // Basic validation
    if (empty($firstName) || empty($lastName) || empty($email) || empty($subject) || empty($message)) {
        sendError('All required fields must be filled.', 400);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        sendError('Invalid email format.', 400);
    }

    try {
        $stmt = $db->prepare("INSERT INTO contact_messages (first_name, last_name, email, phone_number, subject, message) VALUES (:first_name, :last_name, :email, :phone_number, :subject, :message)");
        $stmt->execute([
            ':first_name' => $firstName,
            ':last_name' => $lastName,
            ':email' => $email,
            ':phone_number' => $phone,
            ':subject' => $subject,
            ':message' => $message
        ]);

        sendResponse(['success' => true, 'message' => 'Message saved successfully.']);

    } catch (PDOException $e) {
        logActivity('ERROR', 'Database error saving contact message: ' . $e->getMessage());
        sendError('Database error occurred: ' . $e->getMessage());
    }
} else if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    authenticateAdmin(); // Add authentication check
    // Handle GET requests for fetching messages
    try {
        $stmt = $db->prepare("SELECT id, first_name, last_name, email, phone_number, subject, message, created_at FROM contact_messages ORDER BY created_at DESC");
        $stmt->execute();
        $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);

        sendResponse(['success' => true, 'messages' => $messages]);

    } catch (PDOException $e) {
        logActivity('ERROR', 'Database error fetching contact messages: ' . $e->getMessage());
        sendError('Database error occurred: ' . $e->getMessage());
    }
} else {
    sendError('Method not allowed', 405);
}

function createContactMessagesTable($db) {
    $sql = "
    CREATE TABLE IF NOT EXISTS contact_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        first_name VARCHAR(255) NOT NULL,
        last_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone_number VARCHAR(20),
        subject VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    ";
    $db->exec($sql);
}

?>
