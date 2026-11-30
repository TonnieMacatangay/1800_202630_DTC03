import { db } from "./firebaseConfig.js";
import {
    collection,
    getDocs,
    doc,
    setDoc
} from "firebase/firestore";

async function loadCategories() {
    const categorySelect = document.getElementById("appCategory");
    const categories = await getDocs(collection(db, "apps2"));
    
    categories.forEach((categoryDoc) => {
        const option= document.createElement("option");
        option.value = categoryDoc.id;
        option.textContent = categoryDoc.id;

        categorySelect.appendChild(option);
    });

}

async function loadAppSuggestions() {
    const chosenCategory = document.getElementById("appCategory").value;
    const suggestionList = document.getElementById("appSuggestions");
    suggestionList.innerHTML = "";
    
    const apps = await getDocs(collection(db, "apps2", chosenCategory, "app_selection"));
    
    apps.forEach((appDoc) => {
        const option = document.createElement("option");
        option.value = appDoc.id;
        suggestionList.appendChild(option)    
    });
}

document.getElementById("appCategory").addEventListener("change", loadAppSuggestions);



function addStep() {
    const container = document.getElementById("stepsContainer");
    const firstStep = container.querySelector(".step");

    const newStep = firstStep.cloneNode(true);
    newStep.removeAttribute("id");

    newStep.querySelectorAll("input").forEach((input) => {
        input.value = "";
    });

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

async function saveTutorial(submit) {
    submit.preventDefault();

    const chosenCategory = document.getElementById("appCategory").value;
    const givenAppName = document.getElementById("appName").value;
    const givenTutorialName = document.getElementById("optionName").value;
    const stepTitles = Array.from(document.querySelectorAll(".step-title")).map((input) => input.value);
    const stepDescriptions = Array.from(document.querySelectorAll(".step-description")).map((input) => input.value);
    const stepImages = Array.from(document.querySelectorAll(".step-image")).map((input) => input.value);
    
    
    
    if (chosenCategory === "" || givenAppName === "" || givenTutorialName === "" ||
        stepTitles.includes("") || stepDescriptions.includes("") || stepImages.includes("")) 
        {
            alert("Please fill in every box");
            return;
        }
        
    let finalAppName = givenAppName;
    const existingApps = await getDocs(collection(db, "apps2", chosenCategory, "app_selection"));
    existingApps.forEach((appDoc) => {
        if (appDoc.id.toLocaleLowerCase() === givenAppName.toLocaleLowerCase())
        finalAppName = appDoc.id;
    })
        
    const appRef = doc(db, "apps2", chosenCategory, "app_selection", finalAppName);
    const tutorialRef = doc(db, "apps2", chosenCategory, "app_selection", finalAppName, "app_options", givenTutorialName );
    const existingTutorial = await getDoc(tutorialRef);
    
    if (existingTutorial.exists()) {
        alert("Tutorial Name already Exists");
        return
    }

    await setDoc(tutorialRef, {
        step_title: stepTitles,
        step_description: stepDescriptions,
        step_image: stepImages,
    });

    await setDoc(appRef, { name: finalAppName }, { merge: true });
    
    alert("Your Tutorial was successfully added!")
    document.getElementById("databaseForm").reset();
    document.querySelectorAll(".step").forEach((step, index) => {
    if (index > 0) step.remove();
});
}

document.getElementById("databaseForm").addEventListener("submit", saveTutorial);


loadCategories()