import { db } from "./firebaseConfig.js";
import { onAuthReady, logoutUser } from "./authentication.js";
import { doc, getDoc, updateDoc } from "firebase/firestore";

// The fields we store in Firestore (email comes from Auth, not from here)
const fields = ["name", "country", "school", "bio"];
let currentUser = null;
let favourites = [];

onAuthReady(async function (user) {
  if (!user) {
    location.href = "login.html";
  } else {
    currentUser = user;

    // 1. Read the document
    const userDoc = await getDoc(doc(db, "users", user.uid));
    const data = userDoc.data() || {};
    favourites = data.favourites || [];

    // 2. Header: avatar initial, name, email
    showHeader(data.name || user.displayName || user.email, user.email);

    // 3. Pre-populate each input
    fields.forEach((field) => {
      document.getElementById(field + "Input").value = data[field] || "";
    });
    // 4. Display the user's favourite tutorials.
    displayFavourites();
  }
});

// Fill the header: first letter in the circle, name, email
function showHeader(name, email) {
  document.getElementById("avatar").textContent = name.charAt(0).toUpperCase();

  document.getElementById("profileName").textContent = name;
  document.getElementById("profileEmail").textContent = email;
}

// ---- (1) What to do when Edit is clicked ----
function enableEdit() {
  fields.forEach(
    (field) => (document.getElementById(field + "Input").disabled = false),
  );

  document.getElementById("saveBtn").disabled = false;
  document.getElementById("nameInput").focus();
}

// ---- (2) Connect it to the button ----
document.getElementById("editBtn").addEventListener("click", enableEdit);

// ---- (1) What to do when the profile form is submitted ----
async function saveProfile(event) {
  event.preventDefault();

  // Build an object from the inputs
  const updates = {};

  fields.forEach((field) => {
    updates[field] = document.getElementById(field + "Input").value;
  });

  try {
    await updateDoc(doc(db, "users", currentUser.uid), updates);

    // Lock the form again, refresh the header, show a confirmation
    fields.forEach(
      (field) => (document.getElementById(field + "Input").disabled = true),
    );

    document.getElementById("saveBtn").disabled = true;

    showHeader(updates.name, currentUser.email);

    const alertBox = document.getElementById("profileAlert");
    alertBox.textContent = "Profile saved!";
    alertBox.classList.remove("d-none");
  } catch (error) {
    alert(
      `Error saving profile:\n${error.code || ""}\n${error.message || error}`,
    );
  }
}

// ---- (2) Connect it to the form ----
document.getElementById("profileForm").addEventListener("submit", saveProfile);

// Log out when the button is clicked
document.getElementById("logoutBtn").addEventListener("click", logoutUser);

// Display the user's favourite tutorials.
async function displayFavourites() {
  const container = document.getElementById("favourites-container");
  const cardTemplate = document.getElementById("favouriteCardTemplate");

  if (favourites.length === 0) {
    container.innerHTML =
      "<p class='text-muted'>No favourite tutorials yet.</p>";
    return;
  }

  container.innerHTML = "";

  favourites.forEach(async function (favouriteID) {
    const parts = favouriteID.split("/");
    // console.log("favourite: ", favouriteID)

    // Check that this is a tutorial from the database.
    if (
      parts.length === 6 &&
      parts[0] === "apps2"
    ) {
      try {
        const tutorialSnapshot = await getDoc(doc(db, favouriteID));

        if (tutorialSnapshot.exists()) {
          const tutorial = tutorialSnapshot.data();

          // Clone mr Ruegers card template.
          let newCard = cardTemplate.content.cloneNode(true);

          newCard.querySelector("#favourite-title").textContent = parts[5];
          newCard.querySelector("#favourite-description").textContent = parts[3];
          const image = tutorial.step_image[0];
          newCard.querySelector("#favourite-image").src = image.startsWith("data:") ? image : `/images/${image}`;

          newCard.querySelector("#favourite-link").href =
            `app-tutorial.html?category=${parts[1].replaceAll(" ", "-")}&app-id=${parts[3].replaceAll(" ", "-")}&option=${parts[5].replaceAll(" ", "-")}`;

          container.appendChild(newCard);
        }
      } catch (error) {
        console.error("Error loading favourite tutorial:", error);
      }
    }
  });
}
