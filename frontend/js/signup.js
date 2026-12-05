const signupForm =
  document.getElementById("signupForm");

const messageElement =
  document.getElementById("message");


signupForm.addEventListener(
  "submit",
  async (event) => {

    event.preventDefault();

    const name =
      document.getElementById("name").value;

    const email =
      document.getElementById("email").value;

    const password =
      document.getElementById("password").value;


    messageElement.textContent =
      "Creating account...";


    try {

      const response = await fetch(
        "http://localhost:5000/api/auth/signup",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            name,
            email,
            password,
          }),
        }
      );


      const data =
        await response.json();


      if (!response.ok) {

        messageElement.textContent =
          data.message || "Signup failed";

        return;
      }


      messageElement.textContent =
        "Signup successful!";


      setTimeout(() => {

        window.location.href =
          "login.html";

      }, 1000);


    } catch (error) {

      console.error(error);

      messageElement.textContent =
        "Unable to connect to server";
    }

  }
);