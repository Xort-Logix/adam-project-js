// Simple value checker
function checkValue() {
    const valueElement = document.querySelector('#contact\\.what_kind_of_work_you_want .hr-base-selection-input__content');
    const value = valueElement ? valueElement.textContent.trim() : "No value found";
    console.log("📊 Current value:", value);
    return value;
}

// Watch for value changes
let lastValue = '';
setInterval(() => {
    const currentValue = checkValue();
    if (currentValue !== lastValue) {
        console.log("🔄 Value changed from:", lastValue, "to:", currentValue);
        lastValue = currentValue;
    }
}, 1000);

console.log("👁️ Watching dropdown value every second...");
checkValue();