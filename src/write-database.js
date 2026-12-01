import { db } from "./firebaseConfig.js";
import { collection, getDocs, doc, setDoc, getDoc } from "firebase/firestore";

async function loadCategories() {
  const categorySelect = document.getElementById("appCategory");
  const categories = await getDocs(collection(db, "apps2"));

  categories.forEach((categoryDoc) => {
    const option = document.createElement("option");
    option.value = categoryDoc.id;
    option.textContent = categoryDoc.id;

    categorySelect.appendChild(option);
  });
}

async function loadAppSuggestions() {
  const chosenCategory = document.getElementById("appCategory").value;
  const suggestionList = document.getElementById("appSuggestions");
  suggestionList.innerHTML = "";

  const apps = await getDocs(
    collection(db, "apps2", chosenCategory, "app_selection"),
  );

  apps.forEach((appDoc) => {
    const option = document.createElement("option");
    option.value = appDoc.id;
    suggestionList.appendChild(option);
  });
}

document
  .getElementById("appCategory")
  .addEventListener("change", loadAppSuggestions);

function addStep() {
  const container = document.getElementById("stepsContainer");
  const firstStep = container.querySelector(".step");

  const newStep = firstStep.cloneNode(true);
  newStep.removeAttribute("id");

  newStep.querySelectorAll("input").forEach((input) => {
    input.value = "";
  });

  newStep.querySelector(".step-preview").hidden = true;
  newStep.querySelector(".step-preview").src = "";

  container.appendChild(newStep);
}

document.getElementById("addStepBtn").addEventListener("click", addStep);

function removeStep(event) {
  const removeButton = event.target.closest(".remove-step-btn");
  if (!removeButton) {
    return;
  }

  const container = document.getElementById("stepsContainer");
  if (container.querySelectorAll(".step").length === 1) {
    alert("A tutorial needs at least one step");
    return;
  }

  removeButton.closest(".step").remove();
}

document.getElementById("stepsContainer").addEventListener("click", removeStep);

function showPreview(event) {
  const fileInput = event.target.closest(".step-image");
  if (!fileInput) {
    return;
  }

  const file = fileInput.files[0];
  const preview = fileInput.closest(".step").querySelector(".step-preview");

  if (!file) {
    preview.hidden = true;
    return;
  }

  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
}

document
  .getElementById("stepsContainer")
  .addEventListener("change", showPreview);

function shrinkImage(file) {
  return new Promise((resolve) => {
    const img = new Image();

    img.onload = () => {
      const maxWidth = 600;
      const scale = Math.min(1, maxWidth / img.width);

      const canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL("image/jpeg", 0.7));
    };

    img.onerror = () => {
      URL.revokeObjectURL(img.src);
      resolve(null); // give back "nothing" instead of waiting forever
    };

    img.src = URL.createObjectURL(file);
  });
}

async function saveTutorial(submit) {
  submit.preventDefault();

  const chosenCategory = document.getElementById("appCategory").value;
  const givenAppName = document.getElementById("appName").value.trim();
  const givenTutorialName = document.getElementById("optionName").value.trim();
  const stepTitles = Array.from(document.querySelectorAll(".step-title")).map(
    (input) => input.value,
  );
  const stepDescriptions = Array.from(
    document.querySelectorAll(".step-description"),
  ).map((input) => input.value);
  const stepImages = Array.from(document.querySelectorAll(".step-image")).map(
    (input) => input.value,
  );

  if (
    chosenCategory === "" ||
    givenAppName === "" ||
    givenTutorialName === "" ||
    stepTitles.includes("") ||
    stepDescriptions.includes("") ||
    stepImages.includes("")
  ) {
    alert("Please fill in every box");
    return;
  }

  const imageInputs = Array.from(document.querySelectorAll(".step-image"));
  const stepImageData = await Promise.all(
    imageInputs.map((input) => shrinkImage(input.files[0])),
  );

  if (stepImageData.includes(null)) {
    alert("One of your pictures couldn't be read. Try a .jpg or .png instead.");
    return;
  }

  const totalSize = JSON.stringify(stepImageData).length;
  if (totalSize > 900000) {
    alert(
      "Your pictures are too big together. Try fewer steps or smaller pictures.",
    );
    return;
  }

  try {
    let finalAppName = givenAppName;
    const existingApps = await getDocs(
      collection(db, "apps2", chosenCategory, "app_selection"),
    );
    existingApps.forEach((appDoc) => {
      if (appDoc.id.toLocaleLowerCase() === givenAppName.toLocaleLowerCase())
        finalAppName = appDoc.id;
    });

    const appRef = doc(
      db,
      "apps2",
      chosenCategory,
      "app_selection",
      finalAppName,
    );
    const tutorialRef = doc(
      db,
      "apps2",
      chosenCategory,
      "app_selection",
      finalAppName,
      "app_options",
      givenTutorialName,
    );
    const existingTutorial = await getDoc(tutorialRef);

    if (existingTutorial.exists()) {
      alert("Tutorial Name already Exists");
      return;
    }

    await setDoc(tutorialRef, {
      step_title: stepTitles,
      step_description: stepDescriptions,
      step_image: stepImageData,
    });

    await setDoc(appRef, { name: finalAppName }, { merge: true });

    alert("Your Tutorial was successfully added!");
    document.getElementById("databaseForm").reset();
    document.querySelector(".step-preview").hidden = true;
    document.querySelectorAll(".step").forEach((step, index) => {
      if (index > 0) step.remove();
    });
  } catch (error) {
    console.error(error);
    alert("Something went wrong saving your tutorial. Please try again.");
  }
}

document
  .getElementById("databaseForm")
  .addEventListener("submit", saveTutorial);

loadCategories();
