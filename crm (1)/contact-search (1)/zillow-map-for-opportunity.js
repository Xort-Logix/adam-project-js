
// Opportunities
// Function to add googlemap and Zillow buttons
function addBtngooglemap() {
    // Create a button dynamically
    function createButton(src, alt, className, style) {
        const button = document.createElement("img");
        button.src = src;
        button.alt = alt;
        button.className = className;
        Object.assign(button.style, style);
        return button;
    }

    const googlemapbutton = createButton(
        "https://storage.googleapis.com/msgsndr/3JraClePAct4TMyUcHpH/media/67364c2761a71708afb2145d.webp",
        "googlemape Logo",
        "googlemap",
        { height: "22px", width: "22px", borderRadius: "5px", cursor: "pointer" }
    );

    const zillowButton = createButton(
        "https://storage.googleapis.com/msgsndr/3JraClePAct4TMyUcHpH/media/67364c30c43fabb958fb2128.webp",
        "Zillow Logo",
        "zillow",
        { height: "22px", width: "22px", borderRadius: "5px", cursor: "pointer" }
    );

    const googlemapButton = createButton(
        "https://storage.googleapis.com/msgsndr/3JraClePAct4TMyUcHpH/media/67364c2b637c01b981e03659.webp",
        "Rentometer Logo",
        "rentometer",
        { height: "22px", width: "22px", borderRadius: "35px", cursor: "pointer" }
    );

    // Select all the cards where the buttons will be added
    const cards = document.querySelectorAll(".card .opportunitiesCard.borderColor.hl-card");

    cards.forEach((card) => {
        const descendant = card.querySelector("[data-contact-id]").innerText;
        const checkElemSource = card.querySelector(".hl-card-content>span #source");
        const checkElemValue = card.querySelector(".hl-card-content>span #monetaryValue");

        // Skip if buttons are already added
        if (checkElemSource && checkElemSource.hasAttribute("data-buttons-added")) return;

        // Create wrapper dynamically
        let wrapper = card.querySelector(".wrapper-buttons-Opportunities");
        if (!wrapper) {
            wrapper = document.createElement("div");
            wrapper.className = "wrapper-buttons-Opportunities";
        }

        if (descendant && checkElemSource) {
            checkElemSource.setAttribute("data-buttons-added", "true");

            // Append wrapper if not already added
            if (!card.querySelector(".wrapper-buttons-Opportunities")) {
                checkElemSource.insertAdjacentElement("beforeend", wrapper);
            }

            // Add Google Map button
            if (!wrapper.querySelector(".googlemap")) {
                const googlemapClone = googlemapbutton.cloneNode(true);
                wrapper.appendChild(googlemapClone);

                googlemapClone.addEventListener("click", () =>
                    handleButtonClick(descendant, "googlemap")
                );
            }

            // Add Zillow button
            if (!wrapper.querySelector(".zillow")) {
                const zillowClone = zillowButton.cloneNode(true);
                wrapper.appendChild(zillowClone);

                zillowClone.addEventListener("click", () =>
                    zillowHandleButtonClick(descendant, "Zillow")
                );
            }

            // Add Rentometer button
            if (!wrapper.querySelector(".rentometer")) {
                const rentoMeterButton = googlemapButton.cloneNode(true);
                wrapper.appendChild(rentoMeterButton);

                rentoMeterButton.addEventListener("click", () => {
                    window.open("https://www.rentometer.com/", "_blank");
                });
            }
        } else if (descendant && checkElemValue) {
            if (!card.querySelector(".wrapper-buttons-Opportunities")) {
                checkElemValue.insertAdjacentElement("beforeend", wrapper);
            }

            if (!wrapper.querySelector(".googlemap")) {
                const googlemapClone = googlemapbutton.cloneNode(true);
                wrapper.appendChild(googlemapClone);

                googlemapClone.addEventListener("click", () =>
                    handleButtonClick(descendant, "googlemap")
                );
            }

            if (!wrapper.querySelector(".zillow")) {
                const zillowClone = zillowButton.cloneNode(true);
                wrapper.appendChild(zillowClone);

                zillowClone.addEventListener("click", () =>
                    zillowHandleButtonClick(descendant, "Zillow")
                );
            }

            if (!wrapper.querySelector(".rentometer")) {
                const rentoMeterButton = googlemapButton.cloneNode(true);
                wrapper.appendChild(rentoMeterButton);

                rentoMeterButton.addEventListener("click", () => {
                    window.open("https://www.rentometer.com/", "_blank");
                });
            }
        } else {
            console.warn(
                "No element with 'data-contact-id' or target element found within this card."
            );
        }
    });


    // Handle googlemap button clicks
    async function handleButtonClick(descendant, type) {
        const address = descendant;
        console.log(address, "address")
        await getGeocode(address);
    }

    // Handle Zillow button clicks
    async function zillowHandleButtonClick(descendant, type) {
        const address = descendant;
        console.log(address, "address")
        await getZillowLocation(address);
    }
}

// Open Google Maps with the given address
async function getGeocode(address) {
    if (address) {
        const url = `https://www.google.com/maps?q=${encodeURIComponent(address.trim())}`;
        window.open(url, "_blank");
    } else {
        console.error("Invalid address provided for geocoding.");
    }
}

// Open Zillow with the given address
async function getZillowLocation(address) {
    if (address) {
        const url = `https://www.zillow.com/homes/${encodeURIComponent(address.trim())}_rb/`;
        window.open(url, "_blank");
    } else {
        console.error("Invalid address provided for Zillow lookup.");
    }
}

// Observe changes to dynamically add buttons
const observer = new MutationObserver(() => {
    if (window.location.href.includes("opportunities/list")) {
        waitForTheElement(".card .opportunitiesCard.borderColor.hl-card", addBtngooglemap);
    }
});

observer.observe(document.body, {
    subtree: true,
    childList: true,
});

// Utility function to wait for elements
function waitForTheElement(selector, callback) {
    const interval = setInterval(() => {
        const elements = document.querySelector(selector);
        if (elements) {
            clearInterval(interval);
            callback(elements);
        }
    }, 100);

    setTimeout(() => {
        clearInterval(interval); // Failsafe to stop interval after 5 seconds
    }, 12000);
}

// Start observing changes
addBtngooglemap();

