const loginForm = document.getElementById("loginForm");
const messageElement = document.getElementById("message");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  messageElement.textContent = "Logging in...";

  try {
    const response = await fetch(
      "http://localhost:5000/api/auth/login",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      messageElement.textContent =
        data.message || "Login failed";

      return;
    }

    // Save JWT
    localStorage.setItem("token", data.token);

    // Save logged-in user
    localStorage.setItem(
      "user",
      JSON.stringify(data.user)
    );

    messageElement.textContent =
      "Login successful!";

    // Open chat
    window.location.href = "chat.html";

  } catch (error) {
    console.error(error);

    messageElement.textContent =
      "Unable to connect to server";
  }
});