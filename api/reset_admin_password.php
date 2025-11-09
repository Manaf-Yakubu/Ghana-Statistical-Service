<?php
require_once 'config.php';

// This is a temporary script to reset the admin password.
// Please delete this file after running it once.

$db = Database::getInstance()->getConnection();

$usernameToReset = 'admin';
$newPassword = 'admin123';

// Generate a new password hash
$passwordHash = password_hash($newPassword, PASSWORD_DEFAULT);

if (!$passwordHash) {
    die('Failed to hash the password. Please check your PHP installation.');
}

try {
    $stmt = $db->prepare("UPDATE admin_users SET password_hash = :password_hash WHERE username = :username");
    $stmt->execute([
        ':password_hash' => $passwordHash,
        ':username' => $usernameToReset
    ]);

    if ($stmt->rowCount() > 0) {
        echo "Password for user '{$usernameToReset}' has been reset successfully.<br>";
        echo "You can now log in with the password: <strong>{$newPassword}</strong><br>";
        echo "<strong style='color:red;'>IMPORTANT: Please delete this file ({__FILE__}) immediately.</strong>";
    } else {
        echo "Could not find user '{$usernameToReset}'. Please check the username.";
    }

} catch (PDOException $e) {
    die('Database error: ' . $e->getMessage());
}
