// ============================================
// PEHLE SARE FUNCTIONS DEFINE KARO
// ============================================

function checkforformula404() {
    return new Promise((resolve) => {
        const formula404 = document.createElement('script');
        formula404.id = 'formulaloadedf404';
        formula404.src = "https://scripts.jdfunnel.com/script.php?id=webworker_init404formula";
        formula404.onload = function () {
            resolve();
        };
        if (typeof init_formula_404 === 'undefined') {
            document.head.append(formula404);
        } else {
            resolve();
        }
    })
}

function getLocationId() {
    const match = location.href.match(/location\/([^/]+)/);
    return match?.[1] || "";
}

async function browserFile() {
    try {
        let [file] = await showOpenFilePicker({type: {accept: "application/csv"}, multiple: false});
        file = await file.getFile();
        return file;
    } catch (err) {
        throw err;
    }
}

const csvColumnMapping = {
    "Record ID": "recordId",
    "Deal Name": "dealName",
    "Associated Contact": "associatedContact",
    "Deal Stage": "dealStage",
    "Is closed lost": "isClosedLost",
    "Is Closed Won": "isClosedWon",
    "Pipeline": "pipeline",
    "Amount": "amount",
    "Close Date": "closeDate",
    "Deal owner": "dealOwner",
    "Associated Call": "associatedCall",
    "Associated Company (Primary)": "associatedCompanyPrimary",
    "Associated Company": "associatedCompany",
    "Associated Note": "associatedNote",
    "Associated Meeting": "associatedMeeting",
    "Associated Task": "associatedTask",
    "Deal Tags": "dealTags",
    "Associated Contact IDs": "associatedContactIDs",
    "Associated Call IDs": "associatedCallIDs",
    "Associated Company IDs (Primary)": "associatedCompanyIDsPrimary",
    "Associated Company IDs": "associatedCompanyIDs",
    "Associated Note IDs": "associatedNoteIDs",
    "Associated Meeting IDs": "associatedMeetingIDs",
    "Associated Task IDs": "associatedTaskIDs"
}

async function convertCsvToJson(csvFile, columnMapping = csvColumnMapping) {
    try {
        if (!(csvFile instanceof File)) throw new Error("CSV File not supported");
        const text = await csvFile.text();
        let [columns, ...rows] = text.split('\n').filter(r => r.trim());
        
        columns = columns.split(',').map(col => col.replace(/"/g, '').trim());
        columns = columns.map(column => columnMapping[column] || column);
        
        rows = rows.map(row => {
            const values = [];
            let current = '';
            let inQuotes = false;
            
            for (let char of row) {
                if (char === '"') {
                    inQuotes = !inQuotes;
                } else if (char === ',' && !inQuotes) {
                    values.push(current);
                    current = '';
                } else {
                    current += char;
                }
            }
            values.push(current);
            
            return values.map(v => v.replace(/"/g, '').trim());
        });

        return rows.map(row => {
            let obj = {};
            columns.forEach((col, i) => {
                obj[col] = row[i] || "";
            });
            return obj;
        });
    } catch (err) {
        console.error("CSV Parse Error:", err);
        throw err;
    }
}

function serializeJson(json) {
    return json.map((row) => {
        let contacts = [];
        if (row.associatedContact) {
            const emailMatch = row.associatedContact.match(/\(([^)]+)\)/);
            const email = emailMatch ? emailMatch[1] : null;
            const name = row.associatedContact.split('(')[0].trim();
            
            if (email) {
                contacts = [{
                    name: name,
                    email: email
                }];
            }
        }

        const notes = row.associatedNote ? row.associatedNote.split(';').map(n => n.trim()).filter(Boolean) : [];
        const tasks = row.associatedTask ? row.associatedTask.split(';').map(t => t.trim()).filter(Boolean) : [];
        const tags = row.dealTags ? row.dealTags.split(';').map(t => t.trim()).filter(Boolean) : [];

        return {
            ...row,
            notes,
            tasks,
            tags,
            contacts,
            companyName: row.associatedCompanyPrimary || row.associatedCompany || "",
            pipeline: row.pipeline || "Default Pipeline"
        };
    });
}

function filterJsonBasedOnContact(json) {
    return json.filter((row) => row.contacts && row.contacts.length && row.contacts[0].email);
}

function getMissingContact(json) {
    return json.filter((row) => !(row.contacts && row.contacts.length && row.contacts[0].email));
}

async function getContactByEmail(email = "", locationId = LOCATION_ID) {
    if (!email || !locationId) throw new Error("email | location is missing");
    const {contacts} = await rest_api_call("contacts/search/2", "POST", {
        "filters": [],
        "locationId": locationId,
        "page": 1,
        "pageLimit": 20,
        "sort": [],
        "query": email
    }, {json: true});
    return contacts[0];
}

async function createContact(details, locationId = LOCATION_ID) {
    if (isMissing(details, ['email', "name"])) throw new Error("unable to create contact, reason: missing details");
    const {contact} = await rest_api_call("contacts/", "POST", {
        locationId,
        name: details.name,
        email: details.email
    }, {json: true});
    return contact;
}

async function upsertContact(details) {
    try {
        let contact = await getContactByEmail(details.email);
        if (contact) {
            return contact;
        }
        contact = await createContact(details);
        return contact;
    } catch (err) {
        throw err;
    }
}

function isMissing(obj, keys = []) {
    return keys.some(key => !obj?.[key]);
}

function getTomorrowAt8AM() {
    const now = new Date();
    const tomorrowAt8 = new Date(Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + 2,
        8, 0, 0
    ));
    return tomorrowAt8.toISOString().replace('.000', '');
}

async function createTasks(contactId, taskDescriptions = []) {
    if (taskDescriptions.length === 0) return [contactId];
    if (!Array.isArray(taskDescriptions)) taskDescriptions = [taskDescriptions];
    await Promise.allSettled(taskDescriptions.map(taskDescription => rest_api_call(`contacts/${contactId}/tasks`, "POST", {
        title: "task",
        body: taskDescription,
        completed: false,
        dueDate: getTomorrowAt8AM()
    }, {json: true})));
    return ["task created successfully"];
}

async function createNotes(contactId, notes = []) {
    if (notes.length === 0) return [contactId];
    if (!Array.isArray(notes)) notes = [notes];
    await Promise.allSettled(notes.map(note => rest_api_call(`contacts/${contactId}/notes`, "POST", {
        "body": note
    }, {json: true})))
    return ["Notes created successfully"];
}

async function addTags(contactId, tags = []) {
    if (tags.length === 0) return [contactId];
    await rest_api_call(`contacts/${contactId}/tags`, "POST", {
        tags
    }, {json: true})
    return ["tags added successfully"];
}

async function getPipelines(locationId = LOCATION_ID) {
    const {pipelines} = await rest_api_call("opportunities/pipelines?locationId=" + locationId, "GET");
    return pipelines;
}

// ============================================
// 🔥 FIXED PIPELINE FUNCTION - YAHI ADD KIYA HAI
// ============================================
function getPipelineDetails(pipelines = [], name, stageName = "") {
    // Agar pipeline name nahi hai to default first pipeline le lo
    if (!name || name === "") {
        if (pipelines && pipelines.length > 0) {
            return {pipelineId: pipelines[0].id, pipelineStageId: pipelines[0].stages[0]?.id};
        }
        throw new Error("No pipelines available");
    }
    
    // 🔥 SPECIAL FIX FOR ENSOL EMS - YEH ADD KIYA HAI
    if (name.includes("Ensol") || name.includes("EMS") || name.includes("Energy")) {
        const ensolPipeline = pipelines.find(p => 
            p.name.includes("Ensol") || 
            p.name.includes("EMS") || 
            p.name.includes("Energy") ||
            p.name.includes("Energy Management")
        );
        if (ensolPipeline) {
            console.log(`   ✅ Matched Ensol pipeline: "${ensolPipeline.name}"`);
            const stage = ensolPipeline.stages.find(stage => 
                stage.name.toLowerCase().includes(stageName.toLowerCase())
            );
            return {
                pipelineId: ensolPipeline.id,
                pipelineStageId: stage?.id || ensolPipeline.stages[0]?.id
            };
        }
    }
    
    // Normal matching
    const pipeline = pipelines.find(p => 
        p.name.toLowerCase().includes(name.toLowerCase())
    );
    
    if (pipeline) {
        const stage = pipeline.stages.find(stage => 
            stage.name.toLowerCase().includes(stageName.toLowerCase())
        );
        return {
            pipelineId: pipeline.id,
            pipelineStageId: stage?.id || pipeline.stages[0]?.id
        };
    } else {
        console.warn(`   ⚠️ Pipeline "${name}" not found, using default`);
        return {
            pipelineId: pipelines[0].id,
            pipelineStageId: pipelines[0].stages[0]?.id
        };
    }
}

async function handleContactUpdate(contactId, details = {}) {
    let notes = await createNotes(contactId, details.notes);
    let tasks = await createTasks(contactId, details.tasks);
    let tags = await addTags(contactId, details.tags);
    return { notes, tasks, tags }
}

async function upsertOpportunity(details, locationId = LOCATION_ID) {
    if (isMissing(details, ["name", "contactId"])) throw new Error("Missing details");
    
    const response = await rest_api_call("opportunities/upsert", "POST", {
        locationId,
        "isRemoveAllFollowers": true,
        "followersActionType": "add",
        "status": "open",
        ...details
    }, {json: true});
    
    if (response && response.id) return response;
    else if (response && response.opportunity) return response.opportunity;
    else return response;
}

// ============================================
// MAIN SCRIPT START
// ============================================

await checkforformula404();

const LOCATION_ID = getLocationId() || "GlW7ylz5mVl3EKunegJb";

const userMap = {
    "Arthur Freidman": "XRPak86Wr17msiUl7gYK",
    "Edward Gordon": "KhGn20NFTLOzOUIMeFbc",
    "Michael Friedman": "H4vH7nvQOLD797JLbxi4",
    "Dev Presman": "5SgQ9jGm20gLRIlFk2pT",
    "Dima Rakitski": "WOXS5lAjAYH7IUiqA2sL",
    "Igor Presman": "8J8q126jwl79eSaleXFu",
    "Stefan Presman": "ilzc0iHFWjYg9EBaRhiu",
    "Demo Demo": "vviTvqvoXGY9hZIs0UME",
    "demo 2 demo 2": "NyBqAMRIx8LTOeOJ6eQg"
};

console.log("%c🚀 MERGED MIGRATION STARTING...", "color: white; background: blue; font-size: 16px;");

console.log("📂 CSV File select karein...");
const file = await browserFile();

const json = await convertCsvToJson(file);
let sData = serializeJson(json);
const validData = filterJsonBasedOnContact(sData);
const missingData = getMissingContact(sData);

const pipelines = await getPipelines(LOCATION_ID);

console.log(`📊 Total records with email: ${validData.length}`);
console.log(`⚠️ Records without email: ${missingData.length}`);

// ============================================
// MAIN PROCESSING FUNCTION
// ============================================
async function processMergedRecord(record) {
    try {
        let email = record.contacts[0]?.email;
        
        if (!email) {
            console.warn(`⚠️ No email found`);
            return { skipped: true };
        }

        let finalStatus = "open";
        const isWon = String(record.isClosedWon || "").toLowerCase() === 'true';
        const isLost = String(record.isClosedLost || "").toLowerCase() === 'true';
        
        if (isWon) finalStatus = "won";
        else if (isLost) finalStatus = "lost";

        const ownerName = record.dealOwner || "";
        const userId = userMap[ownerName] || null;

        console.log(`📧 Processing: ${email}`);

        // STEP 1: CONTACT CHECK/CREATE
        let contact = await getContactByEmail(email);
        
        if (!contact) {
            console.log(`   ➕ Creating contact...`);
            const contactName = record.contacts[0]?.name || email.split('@')[0];
            
            contact = await createContact({
                email: email,
                name: contactName
            });
            console.log(`   ✅ Contact created: ${contact.id}`);
        } else {
            console.log(`   ✅ Contact exists: ${contact.id}`);
        }

        // STEP 2: PIPELINE DETAILS - 🔥 FIXED FUNCTION USE HOGA
        let pipelineDetails = { pipelineId: null, pipelineStageId: null };
        try {
            pipelineDetails = getPipelineDetails(pipelines, record.pipeline || "", record.dealStage || "");
            console.log(`   📊 Pipeline: ${record.pipeline || 'Default'} | Stage: ${record.dealStage || 'Default'}`);
        } catch (err) {
            console.warn(`   ⚠️ Pipeline issue: ${err.message}`);
        }

        // STEP 3: OPPORTUNITY CREATE
        let opportunity = null;
        if (pipelineDetails.pipelineId) {
            try {
                opportunity = await upsertOpportunity({
                    "name": record.dealName || "No Name",
                    "contactId": contact.id,
                    monetaryValue: +(record.amount || 0),
                    pipelineId: pipelineDetails.pipelineId,
                    pipelineStageId: pipelineDetails.pipelineStageId
                }, LOCATION_ID);
                
                if (opportunity && opportunity.id) {
                    console.log(`   💼 Opportunity created: ${opportunity.id}`);
                } else {
                    const searchRes = await rest_api_call('opportunities/search', 'POST', 
                        JSON.stringify({
                            locationId: LOCATION_ID,
                            query: email,
                            limit: 5,
                            page: 1
                        }), 
                        { json: true, headers: { Version: "2021-07-28" } }
                    );
                    opportunity = searchRes.opportunities?.[0];
                    if (opportunity) {
                        console.log(`   ✅ Opportunity found: ${opportunity.id}`);
                    }
                }
            } catch (err) {
                console.warn(`   ⚠️ Opportunity create failed: ${err.message}`);
            }
        }

        // STEP 4: SEARCH EXISTING OPPORTUNITY
        let existingOpp = null;
        try {
            const oppSearchRes = await rest_api_call('opportunities/search', 'POST', 
                JSON.stringify({
                    locationId: LOCATION_ID,
                    query: email,
                    limit: 5,
                    page: 1
                }), 
                { json: true, headers: { Version: "2021-07-28" } }
            );
            existingOpp = oppSearchRes.opportunities?.[0];
        } catch (err) {}

        // STEP 5: STATUS + OWNER UPDATE
        const oppToUpdate = existingOpp || opportunity;
        
        if (oppToUpdate) {
            try {
                let updateData = {
                    pipelineId: oppToUpdate.pipelineId || pipelineDetails.pipelineId,
                    pipelineStageId: oppToUpdate.pipelineStageId || pipelineDetails.pipelineStageId,
                    status: finalStatus
                };
                
                if (userId) updateData.assignedTo = userId;

                await rest_api_call(`opportunities/${oppToUpdate.id}`, 'PUT', 
                    JSON.stringify(updateData), {
                    json: true,
                    headers: { Version: "2021-07-28" }
                });
                
                console.log(`   ✅ Status: ${finalStatus}${userId ? ' | Owner: ' + ownerName : ''}`);
            } catch (err) {}
        }

        // STEP 6: COMPANY NAME UPDATE
        if (record.companyName) {
            try {
                await rest_api_call(`contacts/${contact.id}`, 'PUT', 
                    JSON.stringify({ companyName: record.companyName }), {
                    json: true,
                    headers: { Version: "2021-07-28" }
                });
                console.log(`   🏢 Company: ${record.companyName}`);
            } catch (err) {}
        }

        // STEP 7: TASKS, NOTES, TAGS
        if (record.notes?.length || record.tasks?.length || record.tags?.length) {
            await handleContactUpdate(contact.id, record);
            console.log(`   📝 Tasks/Notes/Tags added`);
        }

        console.log(`%c ✅ COMPLETE: ${email}`, "color: #00ff00;");
        console.log(`   ────────────────────────`);

        return { success: true, email, contact };

    } catch (err) {
        console.error(`%c ❌ ERROR: ${err.message}`, "color: red;");
        console.log(`   ────────────────────────`);
        return { success: false, error: err.message };
    }
}

// ============================================
// BATCH PROCESSING
// ============================================
console.log(`\n🚀 Processing ${validData.length} records...\n`);

for (let i = 0; i < validData.length; i += 35) {
    const batch = validData.slice(i, i + 35);
    console.log(`\n📦 BATCH ${Math.floor(i/35) + 1}/${Math.ceil(validData.length/35)} (${i+1}-${Math.min(i+35, validData.length)})`);
    console.log(`   ────────────────────────`);
    
    for (const record of batch) {
        await processMergedRecord(record);
    }
    
    console.log(`\n📊 BATCH ${Math.floor(i/35) + 1} COMPLETE`);
    
    if (i + 35 < validData.length) {
        console.log("⏳ Waiting 15 seconds...\n");
        await new Promise(r => setTimeout(r, 15000));
    }
}

console.log("\n%c 🎉🎉🎉 MIGRATION COMPLETED! 🎉🎉🎉", 
    "color: yellow; font-size: 20px; font-weight: bold; background: green; padding: 5px;");