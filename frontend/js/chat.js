const token =
  localStorage.getItem("token");

const user =
  JSON.parse(
    localStorage.getItem("user")
  );


/*
  CHECK LOGIN
*/

if (!token || !user) {

  window.location.href =
    "login.html";

}


/*
  HTML ELEMENTS
*/

const currentUserName =
  document.getElementById(
    "currentUserName"
  );

const conversationList =
  document.getElementById(
    "conversationList"
  );

const messageContainer =
  document.getElementById(
    "messageContainer"
  );

const messageForm =
  document.getElementById(
    "messageForm"
  );

const messageInput =
  document.getElementById(
    "messageInput"
  );

const chatTitle =
  document.getElementById(
    "chatTitle"
  );

const connectionStatus =
  document.getElementById(
    "connectionStatus"
  );

const logoutButton =
  document.getElementById(
    "logoutButton"
  );


/*
  SHOW USER
*/

currentUserName.textContent =
  user.name;


/*
  CURRENT CONVERSATION
*/

let currentConversationId =
  null;


/*
  CONNECT SOCKET.IO
*/

const socket = io(
  "http://localhost:5000",
  {
    auth: {
      token: token,
    },
  }
);


/*
  SOCKET CONNECTED
*/

socket.on("connect", () => {

  console.log(
    "Socket connected:",
    socket.id
  );

  connectionStatus.textContent =
    "Online";

});


/*
  SOCKET CONNECTION ERROR
*/

socket.on("connect_error", (error) => {

  console.error(
    "Socket connection error:",
    error.message
  );

  connectionStatus.textContent =
    "Socket connection failed";

});


/*
  SOCKET DISCONNECTED
*/

socket.on("disconnect", () => {

  connectionStatus.textContent =
    "Offline";

});


/*
  ROOM JOINED
*/

socket.on("roomJoined", (data) => {

  console.log(
    "Joined room:",
    data.conversationId
  );

});


/*
  RECEIVE REAL-TIME MESSAGE
*/

socket.on("message", (message) => {

  console.log(
    "Real-time message:",
    message
  );


  /*
    Only display the message
    if it belongs to the
    currently opened conversation.
  */

  if (
    message.conversationId ===
    currentConversationId
  ) {

    displayMessage(message);

  }

});


/*
  LOAD CONVERSATIONS
*/

async function loadConversations() {

  try {

    const response =
      await fetch(
        "http://localhost:5000/api/conversations",
        {
          method: "GET",

          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );


    const data =
      await response.json();


    if (!response.ok) {

      console.error(
        data.message
      );

      return;

    }


    conversationList.innerHTML = "";


    if (
      data.conversations.length === 0
    ) {

      conversationList.innerHTML =
        "<p>No conversations</p>";

      return;

    }


    data.conversations.forEach(
      (conversation) => {

        createConversationElement(
          conversation
        );

      }
    );

  } catch (error) {

    console.error(
      "Conversation error:",
      error
    );

  }

}


/*
  CREATE CONVERSATION ELEMENT
*/

function createConversationElement(
  conversation
) {

  const button =
    document.createElement(
      "button"
    );


  button.classList.add(
    "conversation-item"
  );


  /*
    Find the other users.
  */

  const names =
    conversation.participants
      .map((participant) => {

        return participant.name;

      })
      .join(", ");


  button.textContent =
    names;


  button.addEventListener(
    "click",
    () => {

      openConversation(
        conversation
      );

    }
  );


  conversationList.appendChild(
    button
  );

}


/*
  OPEN CONVERSATION
*/

async function openConversation(
  conversation
) {

  /*
    Leave previous room
  */

  if (currentConversationId) {

    socket.emit(
      "leaveRoom",
      currentConversationId
    );

  }


  currentConversationId =
    conversation._id;


  /*
    Show conversation name
  */

  const names =
    conversation.participants
      .map((participant) => {

        return participant.name;

      })
      .join(", ");


  chatTitle.textContent =
    names;


  /*
    Join new Socket.IO room
  */

  socket.emit(
    "joinRoom",
    currentConversationId
  );


  /*
    Load old messages
  */

  await loadMessages(
    currentConversationId
  );

}


/*
  LOAD MESSAGES
*/

async function loadMessages(
  conversationId
) {

  try {

    const response =
      await fetch(
        `http://localhost:5000/api/messages/${conversationId}`,
        {
          method: "GET",

          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );


    const data =
      await response.json();


    if (!response.ok) {

      console.error(
        data.message
      );

      return;

    }


    messageContainer.innerHTML =
      "";


    data.messages.forEach(
      (message) => {

        displayMessage(
          message
        );

      }
    );


    /*
      Scroll to bottom
    */

    scrollToBottom();

  } catch (error) {

    console.error(
      "Message loading error:",
      error
    );

  }

}


/*
  DISPLAY MESSAGE
*/

function displayMessage(
  message
) {

  /*
    Prevent duplicate message
    when necessary.
  */

  const existingMessage =
    document.querySelector(
      `[data-message-id="${message._id}"]`
    );


  if (existingMessage) {

    return;

  }


  const messageElement =
    document.createElement(
      "div"
    );


  messageElement.classList.add(
    "message"
  );


  /*
    Determine sender
  */

  const senderId =
    message.sender?._id ||
    message.sender;


  if (
    senderId === user.id
  ) {

    messageElement.classList.add(
      "my-message"
    );

  } else {

    messageElement.classList.add(
      "other-message"
    );

  }


  messageElement.dataset.messageId =
    message._id || "";


  const senderName =
    message.sender?.name ||
    "User";


  messageElement.innerHTML = `
    <div class="sender">
      ${senderName}
    </div>

    <div class="text">
      ${escapeHtml(message.text)}
    </div>
  `;


  messageContainer.appendChild(
    messageElement
  );


  scrollToBottom();

}


/*
  SEND MESSAGE
*/

messageForm.addEventListener(
  "submit",
  async (event) => {

    event.preventDefault();


    const text =
      messageInput.value.trim();


    if (!text) {

      return;

    }


    if (!currentConversationId) {

      alert(
        "Please select a conversation first."
      );

      return;

    }


    try {

      /*
        STEP 1:
        Save message to MongoDB
      */

      const response =
        await fetch(
          "http://localhost:5000/api/messages",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",

              Authorization:
                `Bearer ${token}`,
            },

            body: JSON.stringify({
              conversationId:
                currentConversationId,

              text: text,
            }),
          }
        );


      const data =
        await response.json();


      if (!response.ok) {

        alert(
          data.message ||
          "Message failed"
        );

        return;

      }


      /*
        STEP 2:
        Send saved message
        through Socket.IO
      */

      socket.emit(
        "sendMessage",
        data.data
      );


      /*
        Clear input
      */

      messageInput.value = "";


    } catch (error) {

      console.error(
        "Send message error:",
        error
      );

    }

  }
);


/*
  HTML ESCAPE

  Prevents message text from
  being inserted as raw HTML.
*/

function escapeHtml(text) {

  const div =
    document.createElement(
      "div"
    );

  div.textContent =
    text;

  return div.innerHTML;

}


/*
  SCROLL DOWN
*/

function scrollToBottom() {

  messageContainer.scrollTop =
    messageContainer.scrollHeight;

}


/*
  LOGOUT
*/

logoutButton.addEventListener(
  "click",
  () => {

    localStorage.removeItem(
      "token"
    );

    localStorage.removeItem(
      "user"
    );

    socket.disconnect();

    window.location.href =
      "login.html";

  }
);


/*
  LOAD CONVERSATIONS
*/

loadConversations();